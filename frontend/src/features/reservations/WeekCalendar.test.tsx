// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import WeekCalendar, { WeekCalendarSkeleton } from "./WeekCalendar";

afterEach(cleanup);

const now = Date.parse("2026-12-15T10:20:00Z");
const busy = [{ start: Date.parse("2026-12-15T12:00:00Z"), end: Date.parse("2026-12-15T14:00:00Z"), isMine: false }];

function cell(name: RegExp) {
  return screen.getByRole("button", { name });
}

function renderCalendar(onPick = vi.fn()) {
  render(<WeekCalendar busy={busy} now={now} selection={null} best={null} onPick={onPick} />);
  return onPick;
}

describe("WeekCalendar", () => {
  it("shows 7 days × 24 hours", () => {
    renderCalendar();
    expect(screen.getAllByRole("button")).toHaveLength(7 * 24);
  });

  it("picks a free hour on click", () => {
    const onPick = renderCalendar();
    fireEvent.click(cell(/15 Dec.*11:00 · Free/));
    expect(onPick).toHaveBeenCalledWith(Date.parse("2026-12-15T11:00:00Z"));
  });

  it("ignores clicks on taken and past hours", () => {
    const onPick = renderCalendar();
    fireEvent.click(cell(/15 Dec.*12:00 · Taken/));
    fireEvent.click(cell(/15 Dec.*10:00 · Past/));
    expect(onPick).not.toHaveBeenCalled();
    expect(cell(/15 Dec.*12:00/).getAttribute("aria-disabled")).toBe("true");
  });

  it("keeps one cell in the Tab order and moves focus with the arrow keys", () => {
    renderCalendar();
    const start = cell(/15 Dec.*10:00/);
    expect(start.tabIndex).toBe(0);
    expect(screen.getAllByRole("button").filter((b) => b.tabIndex === 0)).toHaveLength(1);

    start.focus();
    fireEvent.keyDown(start, { key: "ArrowDown" });
    expect(document.activeElement).toBe(cell(/15 Dec.*11:00/));

    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    expect(document.activeElement).toBe(cell(/16 Dec.*11:00/));
  });
});

describe("WeekCalendarSkeleton", () => {
  it("has the same 7 × 24 grid, hidden from screen readers and without buttons", () => {
    const { container } = render(<WeekCalendarSkeleton />);
    expect(container.querySelectorAll(".wk-cell-skeleton")).toHaveLength(7 * 24);
    expect(container.firstElementChild?.getAttribute("aria-hidden")).toBe("true");
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
