/**
 * The Postgres connection pool. It lives outside `lib/` because it opens real
 * connections; `lib/database/` receives `query` as an argument instead.
 */

import { Pool } from 'pg';
import type { Query } from '@/lib/database/status';

// `next dev` re-evaluates modules on every edit. Keeping the pool on
// `globalThis` stops each reload from leaking another set of connections.
const globalForDatabase = globalThis as typeof globalThis & { databasePool?: Pool };

function getPool(): Pool {
  if (globalForDatabase.databasePool) return globalForDatabase.databasePool;

  const connectionString = process.env.DATABASE_URL;
  // Without this, pg would silently fall back to its own default host and user.
  if (!connectionString) throw new Error('DATABASE_URL is not set');

  const pool = new Pool({ connectionString, connectionTimeoutMillis: 5000 });
  // An idle connection that drops (database restarted) emits `error`, which
  // would crash the process if nobody listened. The pool replaces it by itself.
  pool.on('error', (error) => console.error('idle database connection lost:', error.message));

  globalForDatabase.databasePool = pool;
  return pool;
}

/** Async so that a missing DATABASE_URL rejects like any other failure. */
export const query: Query = async (sql) => (await getPool().query(sql)).rows;
