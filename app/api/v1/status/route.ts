/**
 * `GET /api/v1/status` — the current time and the database's health.
 *
 * Thin like the other routes: delegate to `lib/database/status` and map the
 * typed error onto a status. The cause is logged here, never sent out.
 */

import { query } from '@/infra/database';
import { DatabaseStatusError, getDatabaseStatus } from '@/lib/database/status';

const HEADERS = { 'Cache-Control': 'no-store' };

export async function GET(): Promise<Response> {
  try {
    const database = await getDatabaseStatus(query);

    return Response.json({ updatedAt: new Date().toISOString(), database }, { headers: HEADERS });
  } catch (error) {
    if (error instanceof DatabaseStatusError) {
      console.error('database status failed:', error.cause ?? error);
      return Response.json(
        { error: { code: error.code, message: error.message } },
        { status: 503, headers: HEADERS },
      );
    }

    throw error;
  }
}
