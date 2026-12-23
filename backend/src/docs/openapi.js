// The API description shown at /api/docs. Update it when a route changes.
import { CURRENCIES, TYPES } from '../utils/validate.js';

const ROLES = ['admin', 'user', 'read-only'];
const ANY_ROLE = 'admin, user, read-only';

const ERRORS = {
  400: 'Invalid input or malformed JSON',
  401: 'Missing, invalid or expired token',
  403: 'Your role is not allowed to do this',
  404: 'Not found',
  409: 'Email is already registered',
  413: 'Request body is larger than 10 KB',
  429: 'Rate limit reached',
  500: 'Something went wrong on the server',
};

const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const string = (extra) => ({ type: 'string', ...extra });
const integer = (extra) => ({ type: 'integer', ...extra });
const number = { type: 'number' };
const list = (items) => ({ type: 'array', items });
// Every listed property is required unless a shorter list is given.
const object = (properties, required = Object.keys(properties)) => ({ type: 'object', properties, required });
const json = (schema) => ({ 'application/json': { schema } });

const type = string({ enum: TYPES });
const currency = string({ enum: CURRENCIES });
const date = string({ format: 'date', example: '2026-01-31' });
const email = string({ format: 'email', maxLength: 254, example: 'user@demo.com' });
const password = string({ minLength: 8, description: 'At most 72 bytes', example: 'User@1234' });

const query = (name, schema, description) => ({ name, in: 'query', schema, description });
const idParam = { name: 'id', in: 'path', required: true, schema: integer({ minimum: 1 }) };
const cacheHeader = { 'X-Cache': { schema: string({ enum: ['HIT', 'MISS'] }), description: 'Whether the reply came from the cache' } };

// Builds one endpoint. roles is null for public endpoints.
function endpoint({
  tag, summary, roles = null, limit = 'None', notes = '', params, body,
  status = 200, reply, headers, errors = [],
}) {
  const responses = {
    [status]: { description: 'Success', ...(reply && { content: json(reply) }), ...(headers && { headers }) },
  };
  for (const code of errors) {
    responses[code] = { description: ERRORS[code], content: json(ref('Error')) };
  }
  return {
    tags: [tag],
    summary,
    description: `**Roles:** ${roles ?? 'public, no token needed'}\n\n**Rate limit:** ${limit}\n\n${notes}`,
    security: roles ? [{ bearerAuth: [] }] : [],
    ...(params && { parameters: params }),
    ...(body && { requestBody: { required: true, content: json(body) } }),
    responses,
  };
}

const AUTH_LIMIT = '5 requests per 15 minutes per IP, counted separately for register and login';
const ADMIN_LIMIT = '100 requests per hour per IP, shared by the user endpoints';
const CATEGORY_LIMIT = '100 requests per hour per user';
const TRANSACTION_LIMIT = '100 requests per hour per user, shared by the transaction endpoints';
const ANALYTICS_LIMIT = '50 requests per hour per user';
const OWN_DATA = 'Admins reach all transactions. Other roles reach only their own, and get 404 for anyone else\'s.';

const transactionReply = object({ transaction: ref('Transaction') });
const authReply = object({ token: string(), user: ref('User') });

export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'Finance Tracker API',
    version: '1.0.0',
    description: 'Log in with POST /api/auth/login, press **Authorize** and paste the token. '
      + 'Currencies are never converted or added together.',
  },
  tags: ['Health', 'Auth', 'Users', 'Categories', 'Transactions', 'Analytics'].map((name) => ({ name })),
  paths: {
    '/api/health': {
      get: endpoint({ tag: 'Health', summary: 'Check that the API is running', reply: object({ status: string({ example: 'ok' }) }) }),
    },
    '/api/auth/register': {
      post: endpoint({
        tag: 'Auth',
        summary: 'Create an account',
        limit: AUTH_LIMIT,
        notes: 'The new account always has the role `user`. HTML is removed from the name.',
        body: object({ name: string({ maxLength: 100, example: 'Asha' }), email, password }),
        status: 201,
        reply: authReply,
        errors: [400, 409, 413, 429, 500],
      }),
    },
    '/api/auth/login': {
      post: endpoint({
        tag: 'Auth',
        summary: 'Log in and get a token',
        limit: AUTH_LIMIT,
        body: object({ email, password }),
        reply: authReply,
        errors: [400, 401, 413, 429, 500],
      }),
    },
    '/api/auth/me': {
      get: endpoint({ tag: 'Auth', summary: 'The logged in user', roles: ANY_ROLE, reply: object({ user: ref('User') }), errors: [401, 500] }),
    },
    '/api/users': {
      get: endpoint({
        tag: 'Users',
        summary: 'List all users',
        roles: 'admin',
        limit: ADMIN_LIMIT,
        reply: object({ users: list({ allOf: [ref('User'), object({ created_at: string({ format: 'date-time' }) })] }) }),
        errors: [401, 403, 429, 500],
      }),
    },
    '/api/users/{id}/role': {
      patch: endpoint({
        tag: 'Users',
        summary: 'Change a user\'s role',
        roles: 'admin',
        limit: ADMIN_LIMIT,
        notes: 'Admins cannot change their own role (403). Applies at the user\'s next login. A demoted admin loses the user endpoints at once.',
        params: [idParam],
        body: object({ role: string({ enum: ROLES }) }),
        reply: object({ user: ref('User') }),
        errors: [400, 401, 403, 404, 413, 429, 500],
      }),
    },
    '/api/users/{id}': {
      delete: endpoint({
        tag: 'Users',
        summary: 'Delete a user and their transactions',
        roles: 'admin',
        limit: ADMIN_LIMIT,
        notes: 'Admins cannot delete themselves (403).',
        params: [idParam],
        status: 204,
        errors: [400, 401, 403, 404, 429, 500],
      }),
    },
    '/api/categories': {
      get: endpoint({
        tag: 'Categories',
        summary: 'List categories',
        roles: ANY_ROLE,
        limit: CATEGORY_LIMIT,
        notes: 'Cached for 1 hour.',
        reply: object({ categories: list(ref('Category')) }),
        headers: cacheHeader,
        errors: [401, 429, 500],
      }),
    },
    '/api/transactions': {
      get: endpoint({
        tag: 'Transactions',
        summary: 'Search, filter and page through transactions',
        roles: ANY_ROLE,
        limit: TRANSACTION_LIMIT,
        notes: 'Admins see all transactions, other roles only their own. Newest date first.',
        params: [
          query('search', string({ maxLength: 100 }), 'Text in the description, ignoring case'),
          query('type', type),
          query('category_id', integer({ minimum: 1 })),
          query('currency', currency),
          query('from', date, 'Earliest date, included'),
          query('to', date, 'Latest date, included'),
          query('page', integer({ minimum: 1, default: 1 })),
          query('limit', integer({ minimum: 1, maximum: 500, default: 10 })),
        ],
        reply: object({ transactions: list(ref('Transaction')), page: integer(), limit: integer(), total: integer() }),
        errors: [400, 401, 429, 500],
      }),
      post: endpoint({
        tag: 'Transactions',
        summary: 'Add a transaction',
        roles: 'admin, user',
        limit: TRANSACTION_LIMIT,
        notes: 'It belongs to whoever adds it. The category type must match the transaction type.',
        body: ref('NewTransaction'),
        status: 201,
        reply: transactionReply,
        errors: [400, 401, 403, 413, 429, 500],
      }),
    },
    '/api/transactions/{id}': {
      get: endpoint({
        tag: 'Transactions',
        summary: 'Get one transaction',
        roles: ANY_ROLE,
        limit: TRANSACTION_LIMIT,
        notes: OWN_DATA,
        params: [idParam],
        reply: transactionReply,
        errors: [400, 401, 404, 429, 500],
      }),
      put: endpoint({
        tag: 'Transactions',
        summary: 'Replace a transaction',
        roles: 'admin, user',
        limit: TRANSACTION_LIMIT,
        notes: `${OWN_DATA} The owner never changes. Leaving out \`currency\` keeps the current one; leaving out \`description\` clears it.`,
        params: [idParam],
        body: ref('NewTransaction'),
        reply: transactionReply,
        errors: [400, 401, 403, 404, 413, 429, 500],
      }),
      delete: endpoint({
        tag: 'Transactions',
        summary: 'Delete a transaction',
        roles: 'admin, user',
        limit: TRANSACTION_LIMIT,
        notes: OWN_DATA,
        params: [idParam],
        status: 204,
        errors: [400, 401, 403, 404, 429, 500],
      }),
    },
    '/api/analytics': {
      get: endpoint({
        tag: 'Analytics',
        summary: 'Dashboard totals, grouped by currency',
        roles: ANY_ROLE,
        limit: ANALYTICS_LIMIT,
        notes: 'Admins get totals for all data, other roles for their own. Cached for 15 minutes. '
          + '`monthly` is also the income vs expense trend. Periods with no transactions are left out.',
        reply: ref('Analytics'),
        headers: cacheHeader,
        errors: [401, 429, 500],
      }),
    },
  },
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Error: object({ error: string() }),
      User: object({ id: integer(), name: string(), email: string(), role: string({ enum: ROLES }) }),
      Category: object({ id: integer(), name: string(), type }),
      NewTransaction: object({
        type,
        category_id: integer({ minimum: 1, example: 1 }),
        amount: { type: 'number', minimum: 0, exclusiveMinimum: true, maximum: 9999999999.99, description: 'At most 2 decimals', example: 250 },
        currency: string({ enum: CURRENCIES, description: 'INR if left out when adding' }),
        description: string({ maxLength: 255, example: 'Lunch' }),
        date,
      }, ['type', 'category_id', 'amount', 'date']),
      Transaction: object({
        id: integer(), user_id: integer(), category_id: integer(), category: string(),
        type, amount: number, currency, description: string(), date,
      }),
      Analytics: object({
        currencies: {
          type: 'object',
          description: 'One entry for each currency that has data, such as INR or USD',
          additionalProperties: object({
            monthly: list(object({ month: string({ example: '2026-01' }), income: number, expense: number })),
            yearly: list(object({ year: string({ example: '2026' }), income: number, expense: number })),
            categories: list(object({ year: string({ example: '2026' }), category: string(), total: number })),
          }),
        },
      }),
    },
  },
};
