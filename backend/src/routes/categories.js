import { Router } from 'express';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { userLimiter } from '../middleware/rateLimit.js';

const router = Router();

router.use(requireAuth, userLimiter());

router.get('/', async (req, res) => {
  const result = await pool.query('SELECT id, name, type FROM categories ORDER BY id');
  res.json({ categories: result.rows });
});

export default router;
