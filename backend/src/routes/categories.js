import { Router } from 'express';
import { CATEGORIES_KEY, cached } from '../cache/cache.js';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { userLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.use(requireAuth, userLimiter());

router.get('/', async (req, res) => {
  const categories = await cached(res, CATEGORIES_KEY, 60 * 60, async () => {
    const result = await pool.query('SELECT id, name, type FROM categories ORDER BY id');
    return result.rows;
  });
  res.json({ categories });
});

export default router;
