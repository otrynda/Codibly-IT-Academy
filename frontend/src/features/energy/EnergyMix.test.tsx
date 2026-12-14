// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { DayMix } from "../../api";
import EnergyMix from "./EnergyMix";

afterEach(cleanup);

const days: DayMix[] = [
  {
    date: "2026-12-14",
    cleanEnergyPercent: 62.5,
    mix: [
      { fuel: "wind", perc: 62.5 },
      { fuel: "gas", perc: 37.5 },
    ],
  },
  {
    date: "2026-12-15",
    cleanEnergyPercent: 71.2,
    mix: [
      { fuel: "wind", perc: 71.2 },
      { fuel: "gas", perc: 28.8 },
    ],
  },
  {
    date: "2026-12-16",
    cleanEnergyPercent: 58,
    mix: [
      { fuel: "wind", perc: 58 },
      { fuel: "gas", perc: 42 },
    ],
  },
];

describe("EnergyMix", () => {
  it("shows skeletons with the wake-up hint while loading", () => {
    const { container } = render(<EnergyMix days={null} loading error={null} />);
    expect(screen.getByRole("heading", { name: "UK energy mix" })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toContain("the server may need ~50 s to wake up");
    expect(container.querySelectorAll(".pie-skeleton")).toHaveLength(3);

    fireEvent.click(screen.getByRole("button", { name: "Bars" }));
    expect(container.querySelectorAll(".pie-skeleton")).toHaveLength(0);
    expect(container.querySelectorAll(".bar-row .skeleton-block")).toHaveLength(3);
  });

  it("shows the mix and marks the cleanest day", () => {
    const { container } = render(<EnergyMix days={days} loading={false} error={null} />);
    expect(screen.queryByRole("status")).toBeNull();
    expect(container.querySelectorAll(".skeleton")).toHaveLength(0);
    expect(container.querySelector(".pie-hole strong")?.textContent).toBe("62.5%");
    expect(container.querySelector(".best-day h3")?.textContent).toContain("Tomorrow");
  });

  it("shows an error instead of skeletons", () => {
    const { container } = render(<EnergyMix days={null} loading={false} error={new TypeError("Failed to fetch")} />);
    expect(screen.getByRole("alert").textContent).toContain("Could not load energy mix");
    expect(container.querySelectorAll(".skeleton")).toHaveLength(0);
  });
});
