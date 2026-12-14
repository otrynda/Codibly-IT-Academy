// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

vi.mock("../../api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../api")>();
  return {
    ...actual,
    getBusySlots: vi.fn(),
    getMyReservations: vi.fn(),
    createReservation: vi.fn(),
    deleteReservation: vi.fn(),
  };
});

import {
  ApiError,
  createReservation,
  deleteReservation,
  getBusySlots,
  getMyReservations,
  type Charger,
} from "../../api";
import { HOUR_MS } from "../../lib/constants";
import { toUkInput } from "../../lib/ukTime";
import Reservations, { type WindowRequest } from "./Reservations";

const chargers: Charger[] = [
  { id: 1, name: "LDN-01", location: "London, King's Cross", powerKw: 50, lat: 51.53, lng: -0.12 },
  { id: 2, name: "MAN-01", location: "Manchester, Piccadilly", powerKw: 22, lat: 53.47, lng: -2.23 },
];

function renderReservations(windowRequest: WindowRequest | null = null, chargersLoading = false) {
  const props = {
    chargers: chargersLoading ? [] : chargers,
    chargersLoading,
    chargersError: null,
    best: null,
    selectedId: 1,
    onSelect: vi.fn(),
  };
  const view = render(<Reservations {...props} windowRequest={windowRequest} />);
  return {
    ...view,
    rerenderWith: (request: WindowRequest) => view.rerender(<Reservations {...props} windowRequest={request} />),
  };
}

const calendarName = /Weekly availability/;

async function loaded() {
  await screen.findByRole("group", { name: calendarName });
}

function firstFreeCell(): HTMLButtonElement {
  return screen.getAllByRole<HTMLButtonElement>("button", { name: /· Free$/ })[0];
}

const reserveButton = () => screen.getByRole("button", { name: "Reserve" });

beforeEach(() => {
  localStorage.clear();
  vi.mocked(getBusySlots).mockReset().mockResolvedValue([]);
  vi.mocked(getMyReservations).mockReset().mockResolvedValue([]);
  vi.mocked(createReservation).mockReset();
  vi.mocked(deleteReservation).mockReset();
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(cleanup);

describe("Reservations", () => {
  it("shows skeletons until busy slots and my reservations are loaded", async () => {
    let finish!: () => void;
    vi.mocked(getBusySlots).mockReturnValue(new Promise((resolve) => (finish = () => resolve([]))));
    renderReservations();

    expect(screen.getByRole("status").textContent).toContain("Loading availability…");
    expect(screen.queryByRole("group", { name: calendarName })).toBeNull();
    expect(screen.queryByText("No reservations yet.")).toBeNull();

    finish();
    await loaded();
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByText("No reservations yet.")).toBeTruthy();
  });

  it("shows the selected charger as a skeleton while the chargers are loading", async () => {
    const view = renderReservations(null, true);
    await loaded();
    expect(screen.queryByRole("link", { name: "Show on map" })).toBeNull();
    expect(view.container.querySelector(".ch-current .skeleton")).not.toBeNull();
  });

  it("books the hour clicked in the calendar and shows it in my reservations", async () => {
    renderReservations();
    await loaded();

    fireEvent.click(firstFreeCell());
    const startInput = screen.getByLabelText<HTMLInputElement>("Start");
    expect(startInput.value).not.toBe("");

    const created = { id: 10, chargerId: 1, startsAt: "", endsAt: "" };
    vi.mocked(createReservation).mockImplementation(async (_id, startsAt, hours) => {
      created.startsAt = startsAt;
      created.endsAt = new Date(Date.parse(startsAt) + hours * HOUR_MS).toISOString();
      return created;
    });
    vi.mocked(getMyReservations).mockResolvedValue([created]);

    fireEvent.click(reserveButton());

    expect(await screen.findByText("Reservation created!")).toBeTruthy();
    const [chargerId, startsAt, duration] = vi.mocked(createReservation).mock.calls[0];
    expect(chargerId).toBe(1);
    expect(duration).toBe(2);
    expect(Date.parse(startsAt) % HOUR_MS).toBe(0);
    expect(Date.parse(startsAt)).toBeGreaterThan(Date.now());
    expect(startInput.value).toBe("");
    expect(screen.getByRole("listitem").textContent).toContain("LDN-01");
  });

  it("asks to pick an hour first instead of sending an empty reservation", async () => {
    renderReservations();
    await loaded();

    fireEvent.click(reserveButton());

    expect(screen.getByRole("alert").textContent).toBe("Pick a start hour in the calendar first.");
    expect(createReservation).not.toHaveBeenCalled();
  });

  it("explains a conflict and refreshes the calendar", async () => {
    renderReservations();
    await loaded();
    vi.mocked(createReservation).mockRejectedValue(new ApiError(409, "This slot is already taken", "SLOT_TAKEN"));

    fireEvent.click(firstFreeCell());
    fireEvent.click(reserveButton());

    expect(await screen.findByText(/already booked at that time/)).toBeTruthy();
    await waitFor(() => expect(getBusySlots).toHaveBeenCalledTimes(2));
  });

  it("says the reservation was created even if the refresh afterwards fails", async () => {
    renderReservations();
    await loaded();
    vi.mocked(createReservation).mockResolvedValue({ id: 1, chargerId: 1, startsAt: "", endsAt: "" });
    vi.mocked(getBusySlots).mockRejectedValue(new TypeError("Failed to fetch"));

    fireEvent.click(firstFreeCell());
    fireEvent.click(reserveButton());

    expect(await screen.findByText(/Reservation created, but the calendar could not be refreshed/)).toBeTruthy();
  });

  it("cancels my reservation", async () => {
    const start = new Date(Math.ceil((Date.now() + 24 * HOUR_MS) / HOUR_MS) * HOUR_MS);
    const mine = {
      id: 7,
      chargerId: 2,
      startsAt: start.toISOString(),
      endsAt: new Date(+start + HOUR_MS).toISOString(),
    };
    vi.mocked(getMyReservations).mockResolvedValueOnce([mine]).mockResolvedValue([]);
    vi.mocked(deleteReservation).mockResolvedValue(undefined);
    renderReservations();

    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));

    expect(await screen.findByText("Reservation cancelled.")).toBeTruthy();
    expect(deleteReservation).toHaveBeenCalledWith(7);
    expect(await screen.findByText("No reservations yet.")).toBeTruthy();
  });

  it("fills the form with the cleanest window", async () => {
    const view = renderReservations();
    await loaded();
    const start = new Date(Math.ceil((Date.now() + 5 * HOUR_MS) / HOUR_MS) * HOUR_MS + HOUR_MS / 2);
    const window = {
      start: start.toISOString(),
      end: new Date(+start + 3 * HOUR_MS).toISOString(),
      cleanEnergyPercent: 80,
    };

    view.rerenderWith({ window, id: 1 });

    expect(screen.getByLabelText<HTMLInputElement>("Start").value).toBe(toUkInput(+start));
    expect(screen.getByLabelText<HTMLSelectElement>("Duration").value).toBe("3");
  });
});
