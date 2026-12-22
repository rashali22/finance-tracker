// Made-up transactions for the demo accounts, covering the last 24 months.
const MARK = '(sample)'; // ends every sample description, so reruns can tell

const EXPENSES = [
  // category, description, smallest and largest amount in INR, times a month
  ['Food', 'Groceries', 800, 3500, 3],
  ['Food', 'Eating out', 300, 1800, 2],
  ['Transport', 'Fuel and cabs', 200, 2500, 2],
  ['Bills', 'Electricity and internet', 1500, 4500, 1],
  ['Entertainment', 'Movies and streaming', 200, 1500, 1],
  ['Shopping', 'Clothes and household', 500, 6000, 1],
  ['Health', 'Pharmacy', 200, 3000, 1],
  ['Other', 'Gifts and misc', 100, 2000, 1],
];

// Rough size of one rupee amount in each currency. Only for realistic numbers,
// the app itself never converts.
const SCALE = { INR: 1, USD: 1 / 80, EUR: 1 / 90, GBP: 1 / 100 };
const FOREIGN = ['USD', 'EUR', 'GBP'];

const between = (min, max) => min + Math.random() * (max - min);
const pickCurrency = (foreignShare) => (
  Math.random() < foreignShare ? FOREIGN[Math.floor(Math.random() * FOREIGN.length)] : 'INR'
);

function sampleTransactions() {
  const rows = [];
  const today = new Date();
  const add = (date, category, description, inr, currency) => {
    if (date > today) return;
    rows.push({
      date: date.toLocaleDateString('en-CA'), // YYYY-MM-DD in local time
      category,
      description: `${description} ${MARK}`,
      amount: (inr * SCALE[currency]).toFixed(2),
      currency,
    });
  };

  for (let back = 23; back >= 0; back -= 1) {
    const day = (n) => new Date(today.getFullYear(), today.getMonth() - back, n);
    const anyDay = () => day(1 + Math.floor(Math.random() * 28));

    add(day(1), 'Salary', 'Monthly salary', between(60000, 80000), 'INR');
    if (back % 2 === 0) add(anyDay(), 'Freelance', 'Freelance project', between(8000, 30000), pickCurrency(0.5));
    if (back % 3 === 0) add(anyDay(), 'Investments', 'Dividend', between(2000, 9000), pickCurrency(0.2));

    for (const [category, description, min, max, times] of EXPENSES) {
      for (let i = 0; i < times; i += 1) {
        add(anyDay(), category, description, between(min, max), pickCurrency(0.15));
      }
    }
  }
  return rows;
}

// One statement, so either every row is added or none. Does nothing if the
// user already has sample rows.
export async function addSampleTransactions(pool, userId) {
  const result = await pool.query(
    `INSERT INTO transactions (user_id, category_id, type, amount, currency, description, date)
     SELECT $1, c.id, c.type, r.amount, r.currency, r.description, r.date
     FROM json_to_recordset($2::json)
          AS r(category text, amount numeric, currency text, description text, date date)
     JOIN categories c ON c.name = r.category
     WHERE NOT EXISTS (
       SELECT 1 FROM transactions WHERE user_id = $1 AND description LIKE $3
     )`,
    [userId, JSON.stringify(sampleTransactions()), `%${MARK}`]
  );
  return result.rowCount;
}
