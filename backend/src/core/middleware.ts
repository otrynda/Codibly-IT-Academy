import type { Request, RequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import { HttpError } from "./errors.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function readClientId(req: Request): string | undefined {
  const clientId = req.header("X-Client-Id");
  if (clientId === undefined || clientId === "") {
    return undefined;
  }
  if (!UUID_RE.test(clientId)) {
    throw new HttpError(400, "INVALID_CLIENT_ID", "X-Client-Id must be a UUID");
  }
  return clientId.toLowerCase();
}

export function requireClientId(req: Request): string {
  const clientId = readClientId(req);
  if (!clientId) {
    throw new HttpError(400, "MISSING_CLIENT_ID", "Missing X-Client-Id header");
  }
  return clientId;
}

export const requestLogger: RequestHandler = (req, res, next) => {
  const startedAt = performance.now();
  res.on("finish", () => {
    const ms = Math.round(performance.now() - startedAt);
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms ip=${req.ip}`);
  });
  next();
};

export const apiRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 120,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many requests, try again in a minute", code: "RATE_LIMITED" },
});

export const writeRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many requests, try again in a minute", code: "RATE_LIMITED" },
});
