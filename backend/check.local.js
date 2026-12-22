// Temporary Phase 4 check. The API must be running. Run: node check.local.js
const BASE = 'http://localhost:4000/api';
const marker = `zzcheck${Date.now()}`;
const created = [];
const tokens = {};
let failures = 0;

async function call(method, path, who, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(who && { Authorization: `Bearer ${tokens[who]}` }),
    },
    body: body && JSON.stringify(body),
  });
  const data = res.status === 204 ? {} : await res.json();
  // Remember everything that gets created, even by a request that should have failed.
  if (method === 'POST' && data.transaction) created.push(data.transaction.id);
  return { status: res.status, data };
}

// Stops the current check with a reason if something is wrong.
function need(condition, reason) {
  if (!condition) throw new Error(reason);
}

function needStatus(res, status, what) {
  need(res.status === status, `${what}: expected ${status}, got ${res.status} ${res.data.error ?? ''}`);
}

async function check(name, test) {
  try {
    console.log(`PASS  ${name} - ${await test()}`);
  } catch (err) {
    failures++;
    console.log(`FAIL  ${name} - ${err.message}`);
  }
}

async function login(who, email, password) {
  const res = await call('POST', '/auth/login', null, { email, password });
  needStatus(res, 200, `login ${email}`);
  tokens[who] = res.data.token;
}

async function add(who, fields) {
  const res = await call('POST', '/transactions', who, fields);
  needStatus(res, 201, 'creating test data');
  return res.data.transaction;
}

async function run() {
  await login('admin', 'admin@demo.com', 'Admin@123');
  await login('user', 'user@demo.com', 'User@1234');
  await login('readonly', 'readonly@demo.com', 'Read@1234');

  const list = await call('GET', '/categories', 'user');
  needStatus(list, 200, 'categories');
  const categoryId = (name) => list.data.categories.find((c) => c.name === name).id;
  const food = categoryId('Food');
  const transport = categoryId('Transport');
  const salary = categoryId('Salary');

  const expense = (fields) => ({
    type: 'expense', category_id: food, amount: 100, date: '2001-01-10',
    description: `${marker} lunch`, ...fields,
  });

  const lunch = await add('user', expense());
  const taxi = await add('user', expense({
    category_id: transport, date: '2001-02-10', description: `${marker} taxi`,
  }));
  const pay = await add('user', {
    type: 'income', category_id: salary, amount: 500, date: '2001-03-10',
    description: `${marker} pay`,
  });

  await check('1. read-only gets 403 on add, edit and delete', async () => {
    needStatus(await call('POST', '/transactions', 'readonly', expense()), 403, 'add');
    needStatus(await call('PUT', `/transactions/${lunch.id}`, 'readonly', expense({ amount: 1 })), 403, 'edit');
    needStatus(await call('DELETE', `/transactions/${lunch.id}`, 'readonly'), 403, 'delete');
    const after = await call('GET', `/transactions/${lunch.id}`, 'user');
    needStatus(after, 200, 'reading it afterwards');
    need(after.data.transaction.amount === 100, 'the amount was changed');
    return 'all three refused and the record is unchanged';
  });

  await check("2. user cannot open another user's transaction", async () => {
    const other = await add('admin', expense({ description: `${marker} admin only` }));
    needStatus(await call('GET', `/transactions/${other.id}`, 'admin'), 200, 'owner reading it');
    needStatus(await call('GET', `/transactions/${other.id}`, 'user'), 404, 'user reading it');
    return 'user got 404 for the admin transaction';
  });

  await check('3. search, filters and pagination', async () => {
    const expectIds = async (label, query, ids, total = ids.length) => {
      const res = await call('GET', `/transactions?search=${marker}${query}`, 'user');
      needStatus(res, 200, label);
      const got = res.data.transactions.map((t) => t.id);
      need(got.join() === ids.join(), `${label}: expected ids [${ids}], got [${got}]`);
      need(res.data.total === total, `${label}: expected total ${total}, got ${res.data.total}`);
    };
    // Newest date comes first.
    await expectIds('search', '', [pay.id, taxi.id, lunch.id]);
    await expectIds('search word', '%20taxi', [taxi.id]);
    await expectIds('type', '&type=income', [pay.id]);
    await expectIds('category', `&category_id=${food}`, [lunch.id]);
    await expectIds('date range', '&from=2001-02-01&to=2001-02-28', [taxi.id]);
    await expectIds('page 1', '&limit=2&page=1', [pay.id, taxi.id], 3);
    await expectIds('page 2', '&limit=2&page=2', [lunch.id], 3);
    await expectIds('page past the end', '&limit=2&page=3', [], 3);
    return 'search, type, category, dates and pages all matched';
  });

  await check("4. searching ' OR 1=1 -- does not return everything", async () => {
    const all = await call('GET', '/transactions', 'user');
    needStatus(all, 200, 'full list');
    const res = await call('GET', `/transactions?search=${encodeURIComponent("' OR 1=1 --")}`, 'user');
    needStatus(res, 200, 'injection search');
    need(all.data.total > 0, 'there is nothing to compare against');
    need(res.data.total === 0, `returned ${res.data.total} of ${all.data.total}`);
    return `returned 0 of ${all.data.total}`;
  });

  await check('5. USD saves as USD and unknown currency is rejected', async () => {
    const usd = await add('user', expense({ currency: 'USD', description: `${marker} usd` }));
    const saved = await call('GET', `/transactions/${usd.id}`, 'user');
    needStatus(saved, 200, 'reading it back');
    need(saved.data.transaction.currency === 'USD', `saved as ${saved.data.transaction.currency}`);
    needStatus(await call('POST', '/transactions', 'user', expense({ currency: 'JPY' })), 400, 'adding JPY');
    return 'USD saved, JPY got 400';
  });
}

try {
  await run();
} catch (err) {
  failures++;
  console.log(`FAIL  setup - ${err.cause?.code === 'ECONNREFUSED' ? 'the API is not running on port 4000' : err.message}`);
} finally {
  let left = 0;
  for (const id of created) {
    const res = await call('DELETE', `/transactions/${id}`, 'admin');
    if (res.status !== 204) left++;
  }
  console.log(left ? `Cleanup: ${left} test records could not be deleted (search "${marker}")`
    : `Cleanup: ${created.length} test records deleted`);
  process.exitCode = failures || left ? 1 : 0;
}
