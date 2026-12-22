// Temporary Phase 5A check. The API must be running. Run: node check.local.js
const BASE = 'http://localhost:4000/api';
const ACCOUNTS = {
  admin: ['admin@demo.com', 'Admin@123'],
  user: ['user@demo.com', 'User@1234'],
  'read-only': ['readonly@demo.com', 'Read@1234'],
};
// Added by the "user" account.
const AMOUNTS = {
  INR: { income: 500, expense: 100.25 },
  USD: { income: 40, expense: 20.5 },
};
const MONTH = '1998-01';
const YEAR = '1998';

const tokens = {};
const created = [];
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
  return { status: res.status, data };
}

async function expectStatus(status, method, path, who, body) {
  const res = await call(method, path, who, body);
  if (res.status !== status) {
    throw new Error(`${method} ${path}: expected ${status}, got ${res.status} ${res.data.error ?? ''}`);
  }
  return res.data;
}

const analytics = async (who) => (await expectStatus(200, 'GET', '/analytics', who)).currencies;

const round = (n) => Math.round(n * 100) / 100;

// The numbers the test data should change, for one currency. Missing means 0.
function totals(currencies, currency) {
  const data = currencies[currency];
  const month = data?.monthly.find((r) => r.month === MONTH);
  const year = data?.yearly.find((r) => r.year === YEAR);
  const food = data?.categories.find((r) => r.category === 'Food');
  return {
    'monthly income': month?.income ?? 0,
    'monthly expense': month?.expense ?? 0,
    'yearly income': year?.income ?? 0,
    'yearly expense': year?.expense ?? 0,
    'category Food': food?.total ?? 0,
  };
}

const added = ({ income, expense }) => ({
  'monthly income': income,
  'monthly expense': expense,
  'yearly income': income,
  'yearly expense': expense,
  'category Food': expense,
});

// Prints expected and actual for every number and returns how many differ.
function compare(before, after) {
  let wrong = 0;
  for (const [currency, amounts] of Object.entries(AMOUNTS)) {
    const start = totals(before, currency);
    const end = totals(after, currency);
    for (const [label, amount] of Object.entries(added(amounts))) {
      const expected = round(start[label] + amount);
      const actual = round(end[label]);
      if (expected !== actual) wrong++;
      console.log(`      ${currency} ${label.padEnd(16)} before ${start[label]}, added ${amount}, expected ${expected}, actual ${actual}`);
    }
  }
  return wrong;
}

function report(ok, name, reason) {
  if (!ok) failures++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name} - ${reason}\n`);
}

async function run() {
  for (const [who, [email, password]] of Object.entries(ACCOUNTS)) {
    tokens[who] = (await expectStatus(200, 'POST', '/auth/login', null, { email, password })).token;
  }

  const { categories } = await expectStatus(200, 'GET', '/categories', 'user');
  const id = (name) => categories.find((c) => c.name === name).id;

  const before = {};
  for (const who of Object.keys(ACCOUNTS)) before[who] = await analytics(who);

  for (const [currency, { income, expense }] of Object.entries(AMOUNTS)) {
    for (const [type, category, amount] of [['income', 'Salary', income], ['expense', 'Food', expense]]) {
      const data = await expectStatus(201, 'POST', '/transactions', 'user', {
        type, category_id: id(category), amount, currency,
        date: `${MONTH}-15`, description: 'phase 5A check',
      });
      created.push(data.transaction.id);
    }
  }

  const after = {};
  for (const who of Object.keys(ACCOUNTS)) after[who] = await analytics(who);

  console.log('1. Totals increase by exactly the amounts added (seen by user)');
  let wrong = compare(before.user, after.user);
  report(wrong === 0, '1. exact increase', wrong ? `${wrong} numbers differ` : 'monthly, yearly and category all match');

  console.log('2. INR and USD stay separate');
  wrong = 0;
  for (const currency of ['INR', 'USD']) {
    const start = totals(before.user, currency);
    const end = totals(after.user, currency);
    for (const label of ['yearly income', 'yearly expense']) {
      const type = label.split(' ')[1];
      const own = AMOUNTS[currency][type];
      const mixed = round(AMOUNTS.INR[type] + AMOUNTS.USD[type]);
      const actual = round(end[label] - start[label]);
      if (actual !== own) wrong++;
      console.log(`      ${currency} ${type.padEnd(8)} increase: expected ${own} (${mixed} if mixed), actual ${actual}`);
    }
  }
  for (const currency of ['EUR', 'GBP']) {
    const same = JSON.stringify(before.user[currency]) === JSON.stringify(after.user[currency]);
    if (!same) wrong++;
    console.log(`      ${currency} expected no change, actual ${same ? 'no change' : 'changed'}`);
  }
  report(wrong === 0, '2. separate currencies', wrong ? `${wrong} numbers differ` : 'each currency only got its own amounts');

  console.log('3. All three roles can call analytics');
  // Reaching this point means all three calls returned 200.
  console.log('      admin, user, read-only: expected status 200, actual 200');
  console.log('      admin sees all data, so it should go up by the same amounts:');
  wrong = compare(before.admin, after.admin);
  const unchanged = JSON.stringify(before['read-only']) === JSON.stringify(after['read-only']);
  console.log(`      read-only sees only its own data: expected no change, actual ${unchanged ? 'no change' : 'changed'}`);
  report(wrong === 0 && unchanged, '3. all roles', wrong || !unchanged
    ? 'all got 200, but the data each role sees is wrong'
    : 'all got 200 with the right data');
}

try {
  await run();
} catch (err) {
  failures++;
  console.log(`FAIL  setup - ${err.cause?.code === 'ECONNREFUSED' ? 'the API is not running on port 4000' : err.message}`);
} finally {
  let left = 0;
  for (const transactionId of created) {
    const res = await call('DELETE', `/transactions/${transactionId}`, 'user');
    if (res.status !== 204) left++;
  }
  console.log(left ? `Cleanup: ${left} test records could not be deleted (description "phase 5A check")`
    : `Cleanup: ${created.length} test records deleted`);
  process.exitCode = failures || left ? 1 : 0;
}
