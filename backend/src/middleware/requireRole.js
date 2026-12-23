import { pool } from '../db/pool.js';
import { httpError } from '../utils/validate.js';

// Use after requireAuth. The role comes from the token, not the database.
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw httpError(403, 'You do not have access to this');
    }
    next();
  };
}

// Also asks the database, so an admin who was demoted or deleted loses admin
// actions at once, even while their old token is still valid.
export async function requireCurrentAdmin(req, res, next) {
  const result = await pool.query('SELECT role FROM users WHERE id = $1', [req.user.id]);
  if (result.rows[0]?.role !== 'admin') {
    throw httpError(403, 'You do not have access to this');
  }
  next();
}
