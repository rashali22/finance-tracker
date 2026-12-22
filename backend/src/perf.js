// Times GET /api/analytics with and without the cache. Run: npm run perf
// It starts its own copy of the API, so a running server is not affected.
import { app } from './app.js';
import { clearAnalytics, closeCache, waitForCache } from './cache/cache.js';
import { pool } from './db/pool.js';
import { signToken } from './utils/token.js';

// Analytics allows 50 requests an hour. This uses 1 + 20 + 20 = 41.
const RUNS = 20;
const EMAIL = 'user@demo.com';

let server;

async function request(url, token) {
  const start = performance.now();
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  await res.json();
  const ms = performance.now() - start;
  if (res.status !== 200) throw new Error(`analytics replied ${res.status}`);
  return { ms, cache: res.headers.get('x-cache') };
}

function summary(results) {
  const times = results.map((r) => r.ms);
  const round = (n) => Number(n.toFixed(1));
  return {
    requests: times.length,
    'average ms': round(times.reduce((a, b) => a + b, 0) / times.length),
    'fastest ms': round(Math.min(...times)),
    'slowest ms': round(Math.max(...times)),
  };
}

try {
  const found = await pool.query('SELECT id, role FROM users WHERE email = $1', [EMAIL]);
  const user = found.rows[0];
  if (!user) throw new Error(`${EMAIL} not found. Run "npm run seed" first.`);
  const token = signToken(user);

  await waitForCache();
  server = app.listen(0);
  const url = `http://localhost:${server.address().port}/api/analytics`;

  // The first request opens the database connection, so it is not counted.
  await request(url, token);

  const uncached = [];
  for (let i = 0; i < RUNS; i += 1) {
    await clearAnalytics(user.id);
    uncached.push(await request(url, token));
  }

  const cached = [];
  for (let i = 0; i < RUNS; i += 1) cached.push(await request(url, token));

  if (cached.some((r) => r.cache !== 'HIT')) {
    throw new Error('Redis did not serve cached replies, so there is nothing to compare.');
  }

  const without = summary(uncached);
  const withCache = summary(cached);
  console.table({ 'Without cache': without, 'With cache': withCache });
  console.log(`Cached replies were ${(without['average ms'] / withCache['average ms']).toFixed(1)} times as fast on average.`);
} catch (err) {
  console.error('Performance test failed:', err.message);
  process.exitCode = 1;
} finally {
  server?.closeAllConnections();
  server?.close();
  closeCache();
  await pool.end();
}
