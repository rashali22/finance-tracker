import Redis from 'ioredis';
import { config } from '../config/env.js';

// Redis is only a cache. If it is missing or down, every function here does
// nothing and the app reads from the database instead.
const redis = config.redisUrl
  ? new Redis(config.redisUrl, {
    enableOfflineQueue: false, // fail at once instead of waiting for a reconnect
    maxRetriesPerRequest: 1,
    commandTimeout: 1000,
  })
  : null;

// Without this listener, connection errors would fill the log.
let warned = false;
redis?.on('error', (err) => {
  if (!warned) console.error('Redis unavailable:', err.message || err.code);
  warned = true;
});
redis?.on('ready', () => {
  warned = false;
});

async function safely(action) {
  if (redis?.status !== 'ready') return null;
  try {
    return await action();
  } catch (err) {
    console.error('Redis error:', err.message);
    return null;
  }
}

export const CATEGORIES_KEY = 'categories';
export const analyticsKey = (userId) => (userId === null ? 'analytics:v2:all' : `analytics:v2:user:${userId}`);

// Returns the cached value, or calls load() and caches what it returns.
export async function cached(res, key, seconds, load) {
  const hit = await safely(() => redis.get(key));
  if (hit) {
    res.set('X-Cache', 'HIT');
    return JSON.parse(hit);
  }

  const data = await load();
  await safely(() => redis.set(key, JSON.stringify(data), 'EX', seconds));
  res.set('X-Cache', 'MISS');
  return data;
}

// Call after a user's transactions change. The admin total includes them too.
export async function clearAnalytics(userId) {
  await safely(() => redis.del(analyticsKey(userId), analyticsKey(null)));
}

export async function clearCategories() {
  await safely(() => redis.del(CATEGORIES_KEY));
}

// For scripts such as migrate and seed: wait for the connection, then close it.
export async function waitForCache() {
  if (!redis || redis.status === 'ready') return;
  await new Promise((resolve) => {
    const timer = setTimeout(resolve, 5000);
    redis.once('ready', () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

export function closeCache() {
  redis?.disconnect();
}
