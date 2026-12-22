import bcrypt from 'bcrypt';
import { clearCategories, closeCache, waitForCache } from '../cache/cache.js';
import { pool } from './pool.js';

// Demo logins only. These passwords are public, so do not use them for real data.
const DEMO_USERS = [
  { name: 'Demo Admin', email: 'admin@demo.com', password: 'Admin@123', role: 'admin' },
  { name: 'Demo User', email: 'user@demo.com', password: 'User@1234', role: 'user' },
  { name: 'Demo Read Only', email: 'readonly@demo.com', password: 'Read@1234', role: 'read-only' },
];

try {
  for (const user of DEMO_USERS) {
    const hash = await bcrypt.hash(user.password, 12);
    // Running again resets the demo accounts instead of failing.
    await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email)
       DO UPDATE SET name = $1, password_hash = $3, role = $4`,
      [user.name, user.email, hash, user.role]
    );
  }
  await waitForCache();
  await clearCategories();
  console.log('Demo accounts ready.');
} catch (err) {
  console.error('Seeding failed:', err.message);
  process.exitCode = 1;
} finally {
  closeCache();
  await pool.end();
}
