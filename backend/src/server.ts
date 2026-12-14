import "dotenv/config";
import { app } from "./app.js";
import { config } from "./core/config.js";
import { pool } from "./core/db.js";

if (!config.databaseUrl) {
  console.error("DATABASE_URL is not set. Copy backend/.env.example to backend/.env and fill it in.");
  process.exit(1);
}

const server = app.listen(config.port, () => {
  console.log(`Server is running on port ${config.port}`);
});

function shutdown(signal: string): void {
  console.log(`${signal} received, shutting down`);
  server.close(() => {
    pool.end().finally(() => process.exit(0));
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
