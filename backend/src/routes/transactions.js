import { Router } from 'express';
import { clearAnalytics } from '../cache/cache.js';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { userLimiter } from '../middleware/rateLimit.js';
import { requireRole } from '../middleware/requireRole.js';
import {
  CURRENCIES, TYPES, amountField, dateField, httpError, idField, oneOf, textField,
} from '../utils/validate.js';

const router = Router();
const canWrite = requireRole('admin', 'user');

router.use(requireAuth, userLimiter());

// amount becomes a JSON number, and date stays plain text with no time zone shift.
const SELECT = `
  SELECT t.id, t.user_id, t.category_id, c.name AS category, t.type,
         t.amount::float8 AS amount, t.currency, t.description,
         to_char(t.date, 'YYYY-MM-DD') AS date
  FROM transactions t
  JOIN categories c ON c.id = t.category_id`;

// Admins reach every transaction. Everyone else only their own.
function ownerId(req) {
  return req.user.role === 'admin' ? null : req.user.id;
}

async function findTransaction(id, owner) {
  const result = await pool.query(
    `${SELECT} WHERE t.id = $1 AND ($2::int IS NULL OR t.user_id = $2)`,
    [id, owner]
  );
  if (!result.rows[0]) throw httpError(404, 'Transaction not found');
  return result.rows[0];
}

// Validates the body of POST and PUT.
async function readBody(body = {}) {
  const data = {
    type: oneOf(body.type, 'Type', TYPES),
    categoryId: idField(body.category_id, 'category_id'),
    amount: amountField(body.amount),
    currency: body.currency === undefined ? null : oneOf(body.currency, 'Currency', CURRENCIES),
    description: body.description ? textField(body.description, 'Description', 255) : '',
    date: dateField(body.date, 'Date'),
  };

  const result = await pool.query('SELECT type FROM categories WHERE id = $1', [data.categoryId]);
  if (!result.rows[0]) throw httpError(400, 'Category not found');
  if (result.rows[0].type !== data.type) {
    throw httpError(400, 'Category type does not match transaction type');
  }
  return data;
}

// Turns the query string into a WHERE clause. Values only go in as $1, $2, ...
function buildFilters(req) {
  const { search, type, category_id, currency, from, to } = req.query;
  const clauses = [];
  const values = [];
  const add = (clause, value) => {
    values.push(value);
    clauses.push(clause.replace('?', `$${values.length}`));
  };

  if (ownerId(req) !== null) add('t.user_id = ?', ownerId(req));
  if (search) {
    // Escape % and _ so they are searched as ordinary characters.
    const text = textField(search, 'Search', 100).replace(/[\\%_]/g, '\\$&');
    add('t.description ILIKE ?', `%${text}%`);
  }
  if (type) add('t.type = ?', oneOf(type, 'Type', TYPES));
  if (category_id) add('t.category_id = ?', idField(category_id, 'category_id'));
  if (currency) add('t.currency = ?', oneOf(currency, 'Currency', CURRENCIES));
  if (from) add('t.date >= ?', dateField(from, 'from'));
  if (to) add('t.date <= ?', dateField(to, 'to'));

  return { where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', values };
}

router.get('/', async (req, res) => {
  const page = idField(req.query.page || 1, 'page');
  const limit = idField(req.query.limit || 10, 'limit');
  if (limit > 500) throw httpError(400, 'limit cannot be more than 500');

  const { where, values } = buildFilters(req);
  const count = await pool.query(`SELECT count(*)::int AS total FROM transactions t ${where}`, values);
  const rows = await pool.query(
    `${SELECT} ${where}
     ORDER BY t.date DESC, t.id DESC
     LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
    [...values, limit, (page - 1) * limit]
  );

  res.json({ transactions: rows.rows, page, limit, total: count.rows[0].total });
});

router.get('/:id', async (req, res) => {
  const id = idField(req.params.id, 'Transaction id');
  res.json({ transaction: await findTransaction(id, ownerId(req)) });
});

router.post('/', canWrite, async (req, res) => {
  const data = await readBody(req.body);
  const result = await pool.query(
    `INSERT INTO transactions (user_id, category_id, type, amount, currency, description, date)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [req.user.id, data.categoryId, data.type, data.amount, data.currency ?? 'INR',
      data.description, data.date]
  );
  await clearAnalytics(req.user.id);
  res.status(201).json({ transaction: await findTransaction(result.rows[0].id, ownerId(req)) });
});

router.put('/:id', canWrite, async (req, res) => {
  const id = idField(req.params.id, 'Transaction id');
  const data = await readBody(req.body);
  // A missing currency keeps the current one. The owner never changes.
  const result = await pool.query(
    `UPDATE transactions
     SET category_id = $1, type = $2, amount = $3, currency = COALESCE($4, currency),
         description = $5, date = $6
     WHERE id = $7 AND ($8::int IS NULL OR user_id = $8)
     RETURNING user_id`,
    [data.categoryId, data.type, data.amount, data.currency, data.description, data.date,
      id, ownerId(req)]
  );
  if (!result.rowCount) throw httpError(404, 'Transaction not found');
  await clearAnalytics(result.rows[0].user_id);
  res.json({ transaction: await findTransaction(id, ownerId(req)) });
});

router.delete('/:id', canWrite, async (req, res) => {
  const id = idField(req.params.id, 'Transaction id');
  const result = await pool.query(
    `DELETE FROM transactions WHERE id = $1 AND ($2::int IS NULL OR user_id = $2)
     RETURNING user_id`,
    [id, ownerId(req)]
  );
  if (!result.rowCount) throw httpError(404, 'Transaction not found');
  await clearAnalytics(result.rows[0].user_id);
  res.status(204).end();
});

export default router;
