import bcrypt from 'bcrypt';
import { clearAnalytics, clearCategories, closeCache, waitForCache } from '../cache/cache.js';
import { pool } from './pool.js';
import { addSampleTransactions } from './sampleData.js';

const WITH_SAMPLES = ['user@demo.com', 'readonly@demo.com'];

// Demo logins only. These passwords are public, so do not use them for real data.
const DEMO_USERS = [
  { name: 'Demo Admin', email: 'admin@demo.com', password: 'Admin@123', role: 'admin' },
  { name: 'Demo User', email: 'user@demo.com', password: 'User@1234', role: 'user' },
  { name: 'Demo Read Only', email: 'readonly@demo.com', password: 'Read@1234', role: 'read-only' },
];

const ids = {};

try {
  for (const user of DEMO_USERS) {
    const hash = await bcrypt.hash(user.password, 12);
    // Running again resets the demo accounts instead of failing.
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (email)
       DO UPDATE SET name = $1, password_hash = $3, role = $4
       RETURNING id`,
      [user.name, user.email, hash, user.role]
    );
    ids[user.email] = result.rows[0].id;
  }
  console.log('Demo accounts ready.');

  for (const email of WITH_SAMPLES) {
    const added = await addSampleTransactions(pool, ids[email]);
    console.log(added ? `Added ${added} sample transactions for ${email}.` : `Sample data for ${email} is already there.`);
  }

  // Cached lists and totals may be out of date now.
  await waitForCache();
  await clearCategories();
  for (const id of Object.values(ids)) await clearAnalytics(id);
  console.log('Cache cleared.');
} catch (err) {
  console.error('Seeding failed:', err.message);
  process.exitCode = 1;
} finally {
  closeCache();
  await pool.end();
}
