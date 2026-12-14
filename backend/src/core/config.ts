const DEFAULT_CORS_ORIGINS = ["http://localhost:5173", "https://codibly-it-academy.netlify.app"];

function parseList(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseNumber(value: string | undefined, fallback: number): number {
  const number = Number(value);
  return value !== undefined && value !== "" && Number.isFinite(number) && number >= 0 ? number : fallback;
}

export function parseTrustProxy(value: string | undefined): boolean | number | string[] {
  const text = value?.trim();
  if (!text) return 1;
  if (text === "true") return true;
  if (text === "false") return false;
  if (/^\d+$/.test(text)) return Number(text);
  return parseList(text);
}

const corsOrigins = parseList(process.env.CORS_ORIGIN);

export const config = {
  port: parseNumber(process.env.PORT, 3000),
  databaseUrl: process.env.DATABASE_URL,
  corsOrigins: corsOrigins.length > 0 ? corsOrigins : DEFAULT_CORS_ORIGINS,
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
  isTest: process.env.NODE_ENV === "test",
  db: {
    maxConnections: parseNumber(process.env.DB_POOL_MAX, 10),
    connectionTimeoutMs: parseNumber(process.env.DB_CONNECTION_TIMEOUT_MS, 10_000),
    queryTimeoutMs: parseNumber(process.env.DB_QUERY_TIMEOUT_MS, 10_000),
  },
};
