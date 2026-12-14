import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("../../src/energy/carbonIntensityClient.js", () => ({ fetchGeneration: vi.fn() }));

import { fetchGeneration } from "../../src/energy/carbonIntensityClient.js";
import { getBestWindow, getEnergyMix } from "../../src/energy/energyService.js";
import type { GenerationInterval } from "../../src/energy/types.js";

const HALF_HOUR = 30 * 60 * 1000;

function halfHours(start: string, count: number, clean = 50): GenerationInterval[] {
  const startMs = Date.parse(start);
  return Array.from({ length: count }, (_, i) => ({
    from: new Date(startMs + i * HALF_HOUR).toISOString(),
    to: new Date(startMs + (i + 1) * HALF_HOUR).toISOString(),
    generationmix: [
      { fuel: "wind", perc: clean },
      { fuel: "gas", perc: 100 - clean },
    ],
  }));
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.mocked(fetchGeneration).mockReset();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("getEnergyMix", () => {
  it("uses UK calendar days in winter (UK time = UTC)", async () => {
    vi.setSystemTime(new Date("2026-12-15T10:00:00Z"));
    vi.mocked(fetchGeneration).mockResolvedValue([]);

    const days = await getEnergyMix();

    expect(fetchGeneration).toHaveBeenCalledWith("2026-12-15T00:00Z", "2026-12-18T00:00Z");
    expect(days.map((d) => d.date)).toEqual(["2026-12-15", "2026-12-16", "2026-12-17"]);
  });

  it("starts the day at 23:00 UTC in summer (BST)", async () => {
    vi.setSystemTime(new Date("2026-07-01T10:00:00Z"));
    vi.mocked(fetchGeneration).mockResolvedValue(halfHours("2026-06-30T23:00:00Z", 48 * 3, 40));

    const days = await getEnergyMix();

    expect(fetchGeneration).toHaveBeenCalledWith("2026-06-30T23:00Z", "2026-07-03T23:00Z");
    expect(days.map((d) => d.date)).toEqual(["2026-07-01", "2026-07-02", "2026-07-03"]);
    expect(days.every((d) => d.cleanEnergyPercent === 40)).toBe(true);
  });

  it("gives the day the clocks go forward only 23 hours of data", async () => {
    vi.setSystemTime(new Date("2026-03-29T10:00:00Z"));
    const data = halfHours("2026-03-29T00:00:00Z", 46, 80).concat(halfHours("2026-03-29T23:00:00Z", 48, 20));
    vi.mocked(fetchGeneration).mockResolvedValue(data);

    const [today, tomorrow] = await getEnergyMix();

    expect(today.cleanEnergyPercent).toBe(80);
    expect(tomorrow.cleanEnergyPercent).toBe(20);
  });

  it("returns null for a day without data", async () => {
    vi.setSystemTime(new Date("2026-12-15T10:00:00Z"));
    vi.mocked(fetchGeneration).mockResolvedValue(halfHours("2026-12-15T00:00:00Z", 48));

    const days = await getEnergyMix();

    expect(days[0].cleanEnergyPercent).toBe(50);
    expect(days[1].cleanEnergyPercent).toBeNull();
    expect(days[1].mix).toEqual([]);
  });
});

describe("getBestWindow", () => {
  it("searches 48 hours from the next half hour", async () => {
    vi.setSystemTime(new Date("2026-12-15T10:10:00Z"));
    vi.mocked(fetchGeneration).mockResolvedValue(halfHours("2026-12-15T10:30:00Z", 96));

    const window = await getBestWindow(2);

    expect(fetchGeneration).toHaveBeenCalledWith("2026-12-15T10:30Z", "2026-12-17T10:30Z");
    expect(window?.start).toBe("2026-12-15T10:30:00.000Z");
  });
});
