import { readFile } from 'node:fs/promises';
import { pool } from './pool.js';

try {
  const sql = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  // Sent as one query, so it all succeeds or nothing changes.
  await pool.query(sql);
  console.log('Migration complete.');
} catch (err) {
  console.error('Migration failed:', err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
