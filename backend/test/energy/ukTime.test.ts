import { describe, it, expect } from "vitest";
import { addDays, ukDate, ukMidnight } from "../../src/energy/ukTime.js";

const iso = (ms: number) => new Date(ms).toISOString();

describe("ukTime", () => {
  it("treats winter midnight as UTC midnight", () => {
    expect(iso(ukMidnight("2026-12-15"))).toBe("2026-12-15T00:00:00.000Z");
  });

  it("puts summer midnight at 23:00 UTC the day before", () => {
    expect(iso(ukMidnight("2026-07-01"))).toBe("2026-06-30T23:00:00.000Z");
  });

  it("handles the days the clocks change", () => {
    expect(iso(ukMidnight("2026-03-29"))).toBe("2026-03-29T00:00:00.000Z");
    expect(iso(ukMidnight("2026-03-30"))).toBe("2026-03-29T23:00:00.000Z");
    expect(iso(ukMidnight("2026-10-25"))).toBe("2026-10-24T23:00:00.000Z");
    expect(iso(ukMidnight("2026-10-26"))).toBe("2026-10-26T00:00:00.000Z");
  });

  it("returns the UK date, which can differ from the UTC date", () => {
    expect(ukDate(Date.parse("2026-06-30T23:30:00Z"))).toBe("2026-07-01");
    expect(ukDate(Date.parse("2026-12-31T23:30:00Z"))).toBe("2026-12-31");
  });

  it("adds days across month and year boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-28", 2)).toBe("2026-03-30");
  });
});
