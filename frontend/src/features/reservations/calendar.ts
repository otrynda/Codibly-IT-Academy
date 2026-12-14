import { HOUR_MS } from "../../lib/constants";

export type TimeRange = { start: number; end: number };
export type BusyRange = TimeRange & { isMine: boolean };
export type CellState = "free" | "taken" | "mine" | "past";

export function overlaps(a: TimeRange, b: TimeRange): boolean {
  return a.start < b.end && b.start < a.end;
}

export function cellState(cellStart: number, busy: BusyRange[], now: number): CellState {
  const cell = { start: cellStart, end: cellStart + HOUR_MS };
  const slot = busy.find((s) => overlaps(cell, s));
  if (slot) return slot.isMine ? "mine" : "taken";
  if (cellStart < now) return "past";
  return "free";
}
