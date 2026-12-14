import { describe, it, expect } from "vitest";
import {
  cleanShare,
  averageCleanShare,
  intervalsForDay,
  averageMix,
  findBestWindow,
} from "../../src/energy/energyCalculations.js";
import type { GenerationInterval } from "../../src/energy/types.js";

function interval(from: string, clean: number): GenerationInterval {
  const to = new Date(new Date(from).getTime() + 30 * 60 * 1000).toISOString();
  return {
    from,
    to,
    generationmix: [
      { fuel: "wind", perc: clean },
      { fuel: "gas", perc: 100 - clean },
    ],
  };
}

function series(start: string, cleanValues: number[]): GenerationInterval[] {
  const startMs = new Date(start).getTime();
  return cleanValues.map((clean, i) => interval(new Date(startMs + i * 30 * 60 * 1000).toISOString(), clean));
}

describe("cleanShare", () => {
  it("adds only clean fuels", () => {
    const item: GenerationInterval = {
      from: "2026-12-15T00:00Z",
      to: "2026-12-15T00:30Z",
      generationmix: [
        { fuel: "biomass", perc: 5 },
        { fuel: "nuclear", perc: 15 },
        { fuel: "hydro", perc: 2 },
        { fuel: "wind", perc: 30 },
        { fuel: "solar", perc: 3 },
        { fuel: "gas", perc: 35 },
        { fuel: "coal", perc: 5 },
        { fuel: "imports", perc: 5 },
      ],
    };
    expect(cleanShare(item)).toBe(55);
  });
});

describe("averageCleanShare", () => {
  it("returns the mean of all intervals", () => {
    expect(averageCleanShare(series("2026-12-15T00:00Z", [20, 40, 60]))).toBe(40);
  });

  it("returns 0 for no data", () => {
    expect(averageCleanShare([])).toBe(0);
  });
});

describe("intervalsForDay", () => {
  it("keeps only intervals that start inside the day", () => {
    const data = series("2026-12-14T23:00Z", [10, 10, 10, 10]);
    const day = intervalsForDay(data, Date.parse("2026-12-15T00:00Z"), Date.parse("2026-12-16T00:00Z"));
    expect(day.map((i) => i.from)).toEqual(["2026-12-15T00:00:00.000Z", "2026-12-15T00:30:00.000Z"]);
  });
});

describe("averageMix", () => {
  it("averages each fuel, rounds to one decimal and sorts descending", () => {
    const mix = averageMix(series("2026-12-15T00:00Z", [10, 33.33]));
    expect(mix).toEqual([
      { fuel: "gas", perc: 78.3 },
      { fuel: "wind", perc: 21.7 },
    ]);
  });

  it("returns an empty list for no data", () => {
    expect(averageMix([])).toEqual([]);
  });
});

describe("findBestWindow", () => {
  it("finds the cleanest continuous window", () => {
    const data = series("2026-12-15T00:00Z", [10, 20, 80, 90, 30, 10]);
    expect(findBestWindow(data, 1)).toEqual({
      start: "2026-12-15T01:00:00.000Z",
      end: "2026-12-15T02:00:00.000Z",
      cleanEnergyPercent: 85,
    });
  });

  it("covers the whole requested length", () => {
    const data = series("2026-12-15T00:00Z", [50, 50, 50, 50, 90, 90, 90, 90]);
    const best = findBestWindow(data, 2);
    expect(best?.start).toBe("2026-12-15T02:00:00.000Z");
    expect(best?.end).toBe("2026-12-15T04:00:00.000Z");
    expect(best?.cleanEnergyPercent).toBe(90);
  });

  it("returns the earliest window when there is a tie", () => {
    const data = series("2026-12-15T00:00Z", [70, 70, 10, 70, 70]);
    expect(findBestWindow(data, 1)?.start).toBe("2026-12-15T00:00:00.000Z");
  });

  it("returns null when there is not enough data", () => {
    expect(findBestWindow(series("2026-12-15T00:00Z", [50]), 1)).toBeNull();
  });

  it("skips windows that span a gap in the data", () => {
    const beforeGap = series("2026-12-15T00:00Z", [10, 95]);
    const afterGap = series("2026-12-15T03:00Z", [95, 30, 20]);
    expect(findBestWindow([...beforeGap, ...afterGap], 1)).toEqual({
      start: "2026-12-15T03:00:00.000Z",
      end: "2026-12-15T04:00:00.000Z",
      cleanEnergyPercent: 62.5,
    });
  });

  it("returns null when no continuous window is long enough", () => {
    const data = [...series("2026-12-15T00:00Z", [50]), ...series("2026-12-15T02:00Z", [50])];
    expect(findBestWindow(data, 1)).toBeNull();
  });
});
