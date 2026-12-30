/**
 * Reads the database's health numbers for `GET /api/v1/status`.
 *
 * `query` is injected, so this module opens no connection and is tested
 * without a database.
 */

export type Query = (sql: string) => Promise<Record<string, unknown>[]>;

export interface DatabaseStatus {
  version: string;
  maxConnections: number;
  /** Connections open to this database, idle ones and our own included. */
  openedConnections: number;
}

export type DatabaseStatusErrorCode = 'database-unavailable';

export class DatabaseStatusError extends Error {
  readonly code: DatabaseStatusErrorCode = 'database-unavailable';

  constructor(options?: ErrorOptions) {
    super('não foi possível consultar o banco de dados', options);
    this.name = 'DatabaseStatusError';
  }
}

const STATUS_SQL = `
  SELECT
    current_setting('server_version') AS version,
    current_setting('max_connections')::int AS max_connections,
    (
      SELECT count(*)::int
      FROM pg_stat_activity
      WHERE datname = current_database() AND backend_type = 'client backend'
    ) AS opened_connections
`;

export async function getDatabaseStatus(query: Query): Promise<DatabaseStatus> {
  let rows: Record<string, unknown>[];
  try {
    rows = await query(STATUS_SQL);
  } catch (cause) {
    throw new DatabaseStatusError({ cause });
  }

  const row = rows[0];
  if (
    typeof row?.version !== 'string' ||
    typeof row.max_connections !== 'number' ||
    typeof row.opened_connections !== 'number'
  ) {
    throw new DatabaseStatusError();
  }

  return {
    version: row.version,
    maxConnections: row.max_connections,
    openedConnections: row.opened_connections,
  };
}
