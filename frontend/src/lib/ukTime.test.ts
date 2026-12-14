import { describe, it, expect } from "vitest";
import { ukToUtc, toUkInput, fromUkInput, ukHourOfDay } from "./ukTime";

describe("ukTime", () => {
  it("treats winter UK time as UTC", () => {
    expect(new Date(ukToUtc(2026, 12, 15, 10)).toISOString()).toBe("2026-12-15T10:00:00.000Z");
  });

  it("subtracts one hour in summer (BST)", () => {
    expect(new Date(ukToUtc(2026, 7, 1, 10)).toISOString()).toBe("2026-07-01T09:00:00.000Z");
  });

  it("round-trips the datetime-local input value", () => {
    const value = "2026-07-01T18:30";
    expect(toUkInput(fromUkInput(value))).toBe(value);
  });

  it("returns NaN for an invalid input value", () => {
    expect(fromUkInput("not a date")).toBeNaN();
  });

  it("handles the day the clocks go forward", () => {
    const dayStart = ukToUtc(2026, 3, 29);
    expect(new Date(ukHourOfDay(dayStart, 12)).toISOString()).toBe("2026-03-29T11:00:00.000Z");
  });
});
