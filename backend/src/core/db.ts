import pg from "pg";
import { config } from "./config.js";

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  max: config.db.maxConnections,
  connectionTimeoutMillis: config.db.connectionTimeoutMs,
  query_timeout: config.db.queryTimeoutMs,
  idleTimeoutMillis: 30_000,
});

pool.on("error", (error) => {
  console.error("[db] Unexpected error on an idle client:", error);
});

export function pgErrorCode(error: unknown): string | undefined {
  return (error as { code?: string } | null)?.code;
}

export const PG_EXCLUSION_VIOLATION = "23P01";
export const PG_FOREIGN_KEY_VIOLATION = "23503";

const CONNECTION_ERROR_CODES = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "ENOTFOUND",
  "ETIMEDOUT",
  "57P01",
  "57P03",
  "08000",
  "08001",
  "08006",
]);

export function isConnectionError(error: unknown): boolean {
  const code = pgErrorCode(error);
  const message = (error as { message?: string } | null)?.message ?? "";
  return (
    (code !== undefined && CONNECTION_ERROR_CODES.has(code)) ||
    /timeout exceeded when trying to connect|Connection terminated|Query read timeout/i.test(message)
  );
}

export async function withTransaction<T>(work: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  let broken = false;
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {
      broken = true;
    });
    throw error;
  } finally {
    client.release(broken);
  }
}
