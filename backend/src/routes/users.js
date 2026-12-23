import { Router } from 'express';
import { clearAnalytics } from '../cache/cache.js';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { adminLimiter } from '../middleware/rateLimit.js';
import { requireCurrentAdmin, requireRole } from '../middleware/requireRole.js';
import { httpError } from '../utils/validate.js';

const router = Router();
const ROLES = ['admin', 'user', 'read-only'];

router.use(adminLimiter, requireAuth, requireRole('admin'), requireCurrentAdmin);

// Reads the :id of another user. Admins cannot act on themselves.
function otherUserId(req) {
  const id = Number(req.params.id);
  if (!/^\d{1,9}$/.test(req.params.id) || id < 1) {
    throw httpError(400, 'Invalid user id');
  }
  if (id === req.user.id) {
    throw httpError(403, 'You cannot change or delete yourself');
  }
  return id;
}

router.get('/', async (req, res) => {
  const result = await pool.query(
    'SELECT id, name, email, role, created_at FROM users ORDER BY id'
  );
  res.json({ users: result.rows });
});

router.patch('/:id/role', async (req, res) => {
  const id = otherUserId(req);
  const role = req.body?.role;
  if (!ROLES.includes(role)) {
    throw httpError(400, `Role must be one of: ${ROLES.join(', ')}`);
  }

  const result = await pool.query(
    'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, name, email, role',
    [role, id]
  );
  if (!result.rows[0]) throw httpError(404, 'User not found');
  res.json({ user: result.rows[0] });
});

router.delete('/:id', async (req, res) => {
  const id = otherUserId(req);
  const result = await pool.query('DELETE FROM users WHERE id = $1', [id]);
  if (!result.rowCount) throw httpError(404, 'User not found');
  await clearAnalytics(id);
  res.status(204).end();
});

export default router;
