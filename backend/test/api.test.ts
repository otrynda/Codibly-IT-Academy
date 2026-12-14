import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

vi.mock("../src/energy/energyService.js", () => ({
  getEnergyMix: vi.fn(),
  getBestWindow: vi.fn(),
}));

import { app } from "../src/app.js";
import { getBestWindow } from "../src/energy/energyService.js";

describe("GET /api/energy/best-window", () => {
  beforeEach(() => {
    vi.mocked(getBestWindow).mockReset();
  });

  it("rejects hours outside 1-6", async () => {
    for (const hours of ["0", "7", "2.5", "abc"]) {
      const res = await request(app).get(`/api/energy/best-window?hours=${hours}`);
      expect(res.status).toBe(400);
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

  it("returns 502 when the energy API fails", async () => {
    vi.mocked(getBestWindow).mockRejectedValue(new Error("upstream down"));
    const res = await request(app).get("/api/energy/best-window?hours=2");
    expect(res.status).toBe(502);
  });
});

describe("reservations validation", () => {
  it("requires the X-Client-Id header", async () => {
    const res = await request(app).get("/api/reservations");
    expect(res.status).toBe(400);
  });

  it("rejects a reservation in the past", async () => {
    const res = await request(app)
      .post("/api/reservations")
      .set("X-Client-Id", "test")
      .send({ chargerId: 1, startsAt: "2020-01-01T10:00:00Z", durationHours: 2 });
    expect(res.status).toBe(400);
  });

  it("rejects a duration longer than 6 hours", async () => {
    const res = await request(app)
      .post("/api/reservations")
      .set("X-Client-Id", "test")
      .send({ chargerId: 1, startsAt: "2030-01-01T10:00:00Z", durationHours: 7 });
    expect(res.status).toBe(400);
  });
});
