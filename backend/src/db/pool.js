import pg from 'pg';
import { config } from '../config/env.js';

export const pool = new pg.Pool({ connectionString: config.databaseUrl });

// Without this, a dropped idle connection would crash the server.
pool.on('error', (err) => {
  console.error('Database connection error:', err.message);
});
