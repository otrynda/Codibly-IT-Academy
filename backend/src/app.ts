import cors from "cors";
import express from "express";
import { chargerRouter } from "./chargers/chargerRoutes.js";
import { config } from "./core/config.js";
import { pool } from "./core/db.js";
import { energyRouter } from "./energy/energyRoutes.js";
import { errorHandler, notFoundHandler } from "./core/errors.js";
import { apiRateLimit, requestLogger } from "./core/middleware.js";
import { reservationRouter } from "./reservations/reservationRoutes.js";

export const app = express();

app.set("trust proxy", config.trustProxy);
app.disable("x-powered-by");

if (!config.isTest) {
  app.use(requestLogger);
}
app.use(cors({ origin: config.corsOrigins }));
app.use(express.json({ limit: "10kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/health/db", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", db: "ok" });
  } catch {
    res.status(503).json({ status: "error", db: "unavailable" });
  }
});

app.use("/api", apiRateLimit);
app.use("/api", energyRouter);
app.use("/api", chargerRouter);
app.use("/api", reservationRouter);

app.use(notFoundHandler);
app.use(errorHandler);
