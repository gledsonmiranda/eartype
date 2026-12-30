/** The database status without a database: `query` is injected. */

import { describe, expect, it } from 'vitest';
import { DatabaseStatusError, getDatabaseStatus } from '@/lib/database/status';

describe('getDatabaseStatus', () => {
  it('maps the row onto the status', async () => {
    const status = await getDatabaseStatus(async () => [
      { version: '18.1', max_connections: 100, opened_connections: 1 },
    ]);

    expect(status).toEqual({ version: '18.1', maxConnections: 100, openedConnections: 1 });
  });

  it('turns a failed query into a typed error that keeps the cause', async () => {
    const cause = new Error('connect ECONNREFUSED 127.0.0.1:5432');
    const error = await getDatabaseStatus(() => Promise.reject(cause)).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(DatabaseStatusError);
    expect(error).toMatchObject({ code: 'database-unavailable', cause });
    expect((error as Error).message).not.toContain('ECONNREFUSED');
  });

  it('rejects a result it cannot read', async () => {
    await expect(getDatabaseStatus(async () => [])).rejects.toThrow(DatabaseStatusError);
    await expect(getDatabaseStatus(async () => [{ version: 18 }])).rejects.toThrow(DatabaseStatusError);
  });
});
