import type { ErrorRequestHandler, RequestHandler } from "express";
import type { ApiErrorBody, ErrorCode } from "../../../shared/api-types.js";
import { config } from "./config.js";
import { isConnectionError } from "./db.js";

export type { ErrorCode } from "../../../shared/api-types.js";

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

function sendError(res: Parameters<RequestHandler>[1], status: number, body: ApiErrorBody): void {
  res.status(status).json(body);
}

export const notFoundHandler: RequestHandler = (req, res) => {
  sendError(res, 404, { error: `Route ${req.method} ${req.path} not found`, code: "NOT_FOUND" });
};

export const errorHandler: ErrorRequestHandler = (error, req, res, _next) => {
  if (error instanceof HttpError) {
    sendError(res, error.status, { error: error.message, code: error.code });
    return;
  }
  if ((error as { type?: string }).type === "entity.parse.failed") {
    sendError(res, 400, { error: "Request body is not valid JSON", code: "INVALID_JSON" });
    return;
  }
  if (!config.isTest) {
    console.error(`[error] ${req.method} ${req.originalUrl}`, error);
  }
  if (isConnectionError(error)) {
    sendError(res, 503, { error: "Database is temporarily unavailable", code: "DATABASE_UNAVAILABLE" });
    return;
  }
  sendError(res, 500, { error: "Internal server error", code: "INTERNAL" });
};
