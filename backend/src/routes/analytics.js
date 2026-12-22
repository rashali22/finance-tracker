import { Router } from 'express';
import { analyticsKey, cached } from '../cache/cache.js';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { userLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.use(requireAuth, userLimiter(50));

// $1 is the user id, or null for admins, who get everyone's data.
const OWNER = '($1::int IS NULL OR t.user_id = $1)';

const INCOME_AND_EXPENSE = `
  COALESCE(SUM(t.amount) FILTER (WHERE t.type = 'income'), 0)::float8 AS income,
  COALESCE(SUM(t.amount) FILTER (WHERE t.type = 'expense'), 0)::float8 AS expense`;

// Every query groups by currency, so different currencies are never added together.
const MONTHLY = `
  SELECT t.currency, to_char(t.date, 'YYYY-MM') AS month, ${INCOME_AND_EXPENSE}
  FROM transactions t
  WHERE ${OWNER}
  GROUP BY t.currency, month
  ORDER BY month`;

const YEARLY = `
  SELECT t.currency, to_char(t.date, 'YYYY') AS year, ${INCOME_AND_EXPENSE}
  FROM transactions t
  WHERE ${OWNER}
  GROUP BY t.currency, year
  ORDER BY year`;

const CATEGORIES = `
  SELECT t.currency, to_char(t.date, 'YYYY') AS year, c.name AS category,
         SUM(t.amount)::float8 AS total
  FROM transactions t
  JOIN categories c ON c.id = t.category_id
  WHERE t.type = 'expense' AND ${OWNER}
  GROUP BY t.currency, year, c.name
  ORDER BY year, total DESC, category`;

// userId is null for the admin view of all data.
async function loadAnalytics(userId) {
  const owner = [userId];
  const [monthly, yearly, categories] = await Promise.all(
    [MONTHLY, YEARLY, CATEGORIES].map((sql) => pool.query(sql, owner))
  );

  // Put each currency's rows together: { INR: { monthly, yearly, categories } }
  const currencies = {};
  const addRows = (key, rows) => {
    for (const { currency, ...row } of rows) {
      currencies[currency] ??= { monthly: [], yearly: [], categories: [] };
      currencies[currency][key].push(row);
    }
  };
  addRows('monthly', monthly.rows);
  addRows('yearly', yearly.rows);
  addRows('categories', categories.rows);

  return { currencies };
}

router.get('/', async (req, res) => {
  const userId = req.user.role === 'admin' ? null : req.user.id;
  const data = await cached(res, analyticsKey(userId), 15 * 60, () => loadAnalytics(userId));
  res.json(data);
});

export default router;
