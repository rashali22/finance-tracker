import { Router } from 'express';
import bcrypt from 'bcrypt';
import { pool } from '../db/pool.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { signToken } from '../utils/token.js';
import { emailField, httpError, passwordField, textField } from '../utils/validate.js';

const router = Router();
const SALT_ROUNDS = 12;

// Compared against when the email is unknown, so both failures take as long.
const DUMMY_HASH = bcrypt.hashSync('no-such-user', SALT_ROUNDS);

router.post('/register', authLimiter(), async (req, res) => {
  const body = req.body ?? {};
  const name = textField(body.name, 'Name', 100);
  const email = emailField(body.email);
  const password = passwordField(body.password);
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  let user;
  try {
    // The role is left out on purpose: the database sets it to 'user'.
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email, role`,
      [name, email, passwordHash]
    );
    user = result.rows[0];
  } catch (err) {
    if (err.code === '23505') throw httpError(409, 'Email is already registered');
    throw err;
  }

  res.status(201).json({ token: signToken(user), user });
});

router.post('/login', authLimiter(), async (req, res) => {
  const body = req.body ?? {};
  const email = emailField(body.email);
  const password = passwordField(body.password);

  const result = await pool.query(
    'SELECT id, name, email, role, password_hash FROM users WHERE email = $1',
    [email]
  );
  const found = result.rows[0];
  const matches = await bcrypt.compare(password, found?.password_hash ?? DUMMY_HASH);
  if (!found || !matches) throw httpError(401, 'Wrong email or password');

  const { password_hash, ...user } = found;
  res.json({ token: signToken(user), user });
});

router.get('/me', requireAuth, async (req, res) => {
  const result = await pool.query(
    'SELECT id, name, email, role FROM users WHERE id = $1',
    [req.user.id]
  );
  if (!result.rows[0]) throw httpError(401, 'User no longer exists');
  res.json({ user: result.rows[0] });
});

export default router;
