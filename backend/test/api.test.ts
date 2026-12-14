import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

vi.mock("../src/energy/energyService.js", () => ({
  getEnergyMix: vi.fn(),
  getBestWindow: vi.fn(),
}));

const { query, connect, clientQuery, release } = vi.hoisted(() => ({
  query: vi.fn(),
  connect: vi.fn(),
  clientQuery: vi.fn(),
  release: vi.fn(),
}));

vi.mock("pg", () => {
  class Pool {
    query = query;
    connect = connect;
    on() {}
  }
  return { default: { Pool } };
});

import { app } from "../src/app.js";
import { DAY_MS, HOUR_MS } from "../src/core/constants.js";
import { getBestWindow, getEnergyMix } from "../src/energy/energyService.js";

const CLIENT = "3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e";

function pgError(code: string) {
  return Object.assign(new Error(`postgres error ${code}`), { code });
}

function mockTransaction({ active = 0, insert }: { active?: number; insert: () => Promise<unknown> }) {
  clientQuery.mockImplementation(async (sql: string) => {
    if (sql.includes("count(*)")) return { rows: [{ count: active }] };
    if (sql.trim().startsWith("INSERT")) return insert();
    return { rows: [] };
  });
}

function futureStart(offsetMs = DAY_MS): string {
  return new Date(Math.ceil((Date.now() + offsetMs) / HOUR_MS) * HOUR_MS).toISOString();
}

function postReservation(body: object, clientId: string | null = CLIENT) {
  const req = request(app).post("/api/reservations");
  return clientId ? req.set("X-Client-Id", clientId).send(body) : req.send(body);
}

beforeEach(() => {
  query.mockReset();
  clientQuery.mockReset();
  release.mockReset();
  connect.mockReset();
  connect.mockResolvedValue({ query: clientQuery, release });
  vi.mocked(getBestWindow).mockReset();
  vi.mocked(getEnergyMix).mockReset();
});

describe("app", () => {
  it("answers the health check without touching the database", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(query).not.toHaveBeenCalled();
  });

  it("reports the database status on /api/health/db", async () => {
    query.mockRejectedValueOnce(new Error("connection refused"));
    const res = await request(app).get("/api/health/db");
    expect(res.status).toBe(503);
  });

  it("returns JSON 404 for unknown routes", async () => {
    const res = await request(app).get("/api/nope");
    expect(res.status).toBe(404);
    expect(res.body.code).toBe("NOT_FOUND");
  });

  it("returns JSON 400 for a malformed body", async () => {
    const res = await request(app)
      .post("/api/reservations")
      .set("X-Client-Id", CLIENT)
      .set("Content-Type", "application/json")
      .send("{not json");
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("INVALID_JSON");
  });

  it("returns JSON 500 without internal details when a query fails", async () => {
    query.mockRejectedValueOnce(new Error("password authentication failed"));
    const res = await request(app).get("/api/chargers");
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Internal server error", code: "INTERNAL" });
  });

  it("returns 503 when the database does not answer in time", async () => {
    query.mockRejectedValueOnce(new Error("Query read timeout"));
    const res = await request(app).get("/api/chargers");
    expect(res.status).toBe(503);
    expect(res.body.code).toBe("DATABASE_UNAVAILABLE");
  });

  it("allows CORS only for configured origins", async () => {
    query.mockResolvedValue({ rows: [] });
    const allowed = await request(app).get("/api/chargers").set("Origin", "http://localhost:5173");
    expect(allowed.headers["access-control-allow-origin"]).toBe("http://localhost:5173");
    const blocked = await request(app).get("/api/chargers").set("Origin", "https://evil.example");
    expect(blocked.headers["access-control-allow-origin"]).toBeUndefined();
  });
});

describe("energy endpoints", () => {
  it("rejects hours outside 1-6", async () => {
    for (const hours of ["0", "7", "2.5", "abc"]) {
      const res = await request(app).get(`/api/energy/best-window?hours=${hours}`);
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("INVALID_HOURS");
    }
    expect(getBestWindow).not.toHaveBeenCalled();
  });

  it("returns the window from the service", async () => {
    const window = { start: "2026-12-15T01:00Z", end: "2026-12-15T04:00Z", cleanEnergyPercent: 72.4 };
    vi.mocked(getBestWindow).mockResolvedValue(window);
    const res = await request(app).get("/api/energy/best-window?hours=3");
    expect(res.status).toBe(200);
    expect(res.body).toEqual(window);
    expect(getBestWindow).toHaveBeenCalledWith(3);
  });

  it("returns 404 when there is not enough forecast data", async () => {
    vi.mocked(getBestWindow).mockResolvedValue(null);
    const res = await request(app).get("/api/energy/best-window?hours=3");
    expect(res.status).toBe(404);
    expect(res.body.code).toBe("NOT_ENOUGH_DATA");
  });

  it("returns 502 without leaking the upstream error", async () => {
    vi.mocked(getBestWindow).mockRejectedValue(new Error("upstream down"));
    const res = await request(app).get("/api/energy/best-window?hours=2");
    expect(res.status).toBe(502);
    expect(res.body.code).toBe("UPSTREAM_ERROR");
    expect(res.body.error).not.toContain("upstream down");
  });

  it("returns 502 when the energy mix cannot be loaded", async () => {
    vi.mocked(getEnergyMix).mockRejectedValue(new Error("timeout"));
    const res = await request(app).get("/api/energy/mix");
    expect(res.status).toBe(502);
  });
});

describe("GET /api/busy-slots", () => {
  it("marks the caller's own slots", async () => {
    query.mockResolvedValue({ rows: [] });
    await request(app).get("/api/busy-slots").set("X-Client-Id", CLIENT);
    expect(query.mock.calls[0][1]).toEqual([CLIENT]);
  });

  it("works without a client id", async () => {
    query.mockResolvedValue({ rows: [] });
    const res = await request(app).get("/api/busy-slots");
    expect(res.status).toBe(200);
    expect(query.mock.calls[0][1]).toEqual([null]);
  });
});

describe("GET /api/reservations", () => {
  it("requires the X-Client-Id header", async () => {
    const res = await request(app).get("/api/reservations");
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("MISSING_CLIENT_ID");
  });

  it("rejects a client id that is not a UUID", async () => {
    const res = await request(app).get("/api/reservations").set("X-Client-Id", "x".repeat(5000));
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("INVALID_CLIENT_ID");
    expect(query).not.toHaveBeenCalled();
  });
});

describe("POST /api/reservations", () => {
  const sqlOf = () => clientQuery.mock.calls.map(([sql]) => String(sql).trim().split(/\s+/)[0]);

  it("creates a reservation in a transaction locked per client", async () => {
    const startsAt = futureStart();
    const row = { id: 7, chargerId: 1, startsAt, endsAt: "later" };
    mockTransaction({ active: 4, insert: async () => ({ rows: [row] }) });

    const res = await postReservation({ chargerId: 1, startsAt, durationHours: 2 });

    expect(res.status).toBe(201);
    expect(res.body).toEqual(row);
    expect(sqlOf()).toEqual(["BEGIN", "SELECT", "SELECT", "INSERT", "COMMIT"]);
    expect(clientQuery.mock.calls[1]).toEqual([expect.stringContaining("pg_advisory_xact_lock"), [CLIENT]]);
    const [, params] = clientQuery.mock.calls[3];
    expect(params[0]).toBe(1);
    expect(params[1]).toBe(CLIENT);
    expect((params[3] as Date).getTime() - (params[2] as Date).getTime()).toBe(2 * HOUR_MS);
    expect(release).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["missing client id", { chargerId: 1, durationHours: 2 }, null, "MISSING_CLIENT_ID"],
    ["chargerId as a string", { chargerId: "1", durationHours: 2 }, CLIENT, "INVALID_RESERVATION"],
    ["duration longer than 6 hours", { chargerId: 1, durationHours: 7 }, CLIENT, "INVALID_RESERVATION"],
    ["duration of 0 hours", { chargerId: 1, durationHours: 0 }, CLIENT, "INVALID_RESERVATION"],
  ])("rejects %s", async (_name, body, clientId, code) => {
    const res = await postReservation({ ...body, startsAt: futureStart() }, clientId);
    expect(res.status).toBe(400);
    expect(res.body.code).toBe(code);
    expect(connect).not.toHaveBeenCalled();
  });

  it("rejects a reservation in the past", async () => {
    const res = await postReservation({ chargerId: 1, startsAt: "2020-01-01T10:00:00Z", durationHours: 2 });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("START_IN_PAST");
  });

  it("rejects a reservation more than 7 days ahead", async () => {
    const res = await postReservation({ chargerId: 1, startsAt: futureStart(8 * DAY_MS), durationHours: 2 });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("START_TOO_FAR");
  });

  it("rejects a start that is not on a full or half hour", async () => {
    const startsAt = new Date(Date.parse(futureStart()) + 7 * 60 * 1000).toISOString();
    const res = await postReservation({ chargerId: 1, startsAt, durationHours: 2 });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("START_NOT_ALIGNED");
  });

  it("returns 409 and rolls back when the slot overlaps another reservation", async () => {
    mockTransaction({ insert: () => Promise.reject(pgError("23P01")) });
    const res = await postReservation({ chargerId: 1, startsAt: futureStart(), durationHours: 2 });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("SLOT_TAKEN");
    expect(sqlOf().at(-1)).toBe("ROLLBACK");
    expect(release).toHaveBeenCalledTimes(1);
  });

  it("returns 404 for an unknown charger", async () => {
    mockTransaction({ insert: () => Promise.reject(pgError("23503")) });
    const res = await postReservation({ chargerId: 999, startsAt: futureStart(), durationHours: 2 });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe("CHARGER_NOT_FOUND");
  });

  it("returns 409 without inserting when the client reached the reservation limit", async () => {
    mockTransaction({ active: 5, insert: async () => ({ rows: [] }) });
    const res = await postReservation({ chargerId: 1, startsAt: futureStart(), durationHours: 2 });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("RESERVATION_LIMIT");
    expect(sqlOf()).not.toContain("INSERT");
    expect(sqlOf().at(-1)).toBe("ROLLBACK");
  });

  it("returns 503 when the database cannot be reached", async () => {
    connect.mockRejectedValue(new Error("timeout exceeded when trying to connect"));
    const res = await postReservation({ chargerId: 1, startsAt: futureStart(), durationHours: 2 });
    expect(res.status).toBe(503);
    expect(res.body.code).toBe("DATABASE_UNAVAILABLE");
  });
});

describe("DELETE /api/reservations/:id", () => {
  it("rejects an id that is not a positive integer", async () => {
    for (const id of ["abc", "0", "1.5", "-3"]) {
      const res = await request(app).delete(`/api/reservations/${id}`).set("X-Client-Id", CLIENT);
      expect(res.status).toBe(400);
      expect(res.body.code).toBe("INVALID_ID");
    }
    expect(query).not.toHaveBeenCalled();
  });

  it("requires the X-Client-Id header", async () => {
    const res = await request(app).delete("/api/reservations/1");
    expect(res.status).toBe(400);
    expect(res.body.code).toBe("MISSING_CLIENT_ID");
  });

  it("returns 404 for someone else's reservation", async () => {
    query.mockResolvedValue({ rowCount: 0 });
    const res = await request(app).delete("/api/reservations/5").set("X-Client-Id", CLIENT);
    expect(res.status).toBe(404);
    expect(query.mock.calls[0][1]).toEqual([5, CLIENT]);
  });

  it("deletes the caller's reservation", async () => {
    query.mockResolvedValue({ rowCount: 1 });
    const res = await request(app).delete("/api/reservations/5").set("X-Client-Id", CLIENT);
    expect(res.status).toBe(204);
  });
});
