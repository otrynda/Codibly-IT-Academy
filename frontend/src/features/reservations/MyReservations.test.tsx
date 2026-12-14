// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import MyReservations from "./MyReservations";

afterEach(cleanup);

const reservations = [
  { id: 2, chargerId: 5, startsAt: "2026-12-16T10:00:00Z", endsAt: "2026-12-16T12:00:00Z" },
  { id: 1, chargerId: 3, startsAt: "2026-12-15T08:00:00Z", endsAt: "2026-12-15T09:00:00Z" },
];
const chargerName = (id: number) => `CH-${id}`;

describe("MyReservations", () => {
  it("shows an empty state", () => {
    render(<MyReservations reservations={[]} chargerName={chargerName} onCancel={vi.fn()} />);
    expect(screen.getByText("No reservations yet.")).toBeTruthy();
  });

  it("lists reservations from the earliest", () => {
    render(<MyReservations reservations={reservations} chargerName={chargerName} onCancel={vi.fn()} />);
    const items = screen.getAllByRole("listitem").map((li) => li.textContent);
    expect(items[0]).toContain("CH-3");
    expect(items[1]).toContain("CH-5");
  });

  it("disables the button while a cancellation is in progress", async () => {
    let finish!: () => void;
    const onCancel = vi.fn(() => new Promise<void>((resolve) => (finish = resolve)));
    render(<MyReservations reservations={reservations} chargerName={chargerName} onCancel={onCancel} />);

    const [first] = screen.getAllByRole<HTMLButtonElement>("button", { name: "Cancel" });
    fireEvent.click(first);
    expect(onCancel).toHaveBeenCalledWith(1);
    expect(first.disabled).toBe(true);

    await act(async () => finish());
    expect(first.disabled).toBe(false);
  });
});
