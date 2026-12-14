import { describe, it, expect } from "vitest";
import { cellState } from "./calendar";

const at = (iso: string) => Date.parse(iso);
const busy = [
  { start: at("2026-12-15T12:00Z"), end: at("2026-12-15T14:00Z"), isMine: false },
  { start: at("2026-12-15T16:30Z"), end: at("2026-12-15T17:30Z"), isMine: true },
];
const now = at("2026-12-15T10:20Z");

describe("cellState", () => {
  it("marks an hour that has already started as past, so it cannot be booked", () => {
    expect(cellState(at("2026-12-15T10:00Z"), busy, now)).toBe("past");
  });

  it("marks a future hour without reservations as free", () => {
    expect(cellState(at("2026-12-15T11:00Z"), busy, now)).toBe("free");
  });

  it("marks hours overlapping someone else's reservation as taken", () => {
    expect(cellState(at("2026-12-15T12:00Z"), busy, now)).toBe("taken");
    expect(cellState(at("2026-12-15T13:00Z"), busy, now)).toBe("taken");
    expect(cellState(at("2026-12-15T14:00Z"), busy, now)).toBe("free");
  });

  it("marks hours partly covered by my half-hour reservation as mine", () => {
    expect(cellState(at("2026-12-15T16:00Z"), busy, now)).toBe("mine");
    expect(cellState(at("2026-12-15T17:00Z"), busy, now)).toBe("mine");
  });
});
