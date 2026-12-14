// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { Loading, Skeleton } from "./Skeleton";

afterEach(cleanup);

describe("Skeleton", () => {
  it("is hidden from screen readers and takes its size from props", () => {
    const { container } = render(<Skeleton shape="circle" width={40} height="2em" className="extra" />);
    const el = container.firstElementChild as HTMLElement;
    expect(el.getAttribute("aria-hidden")).toBe("true");
    expect(el.className).toBe("skeleton skeleton-circle extra");
    expect(el.style.width).toBe("40px");
    expect(el.style.height).toBe("2em");
  });

  it("is a line of text by default", () => {
    const { container } = render(<Skeleton />);
    expect(container.firstElementChild?.className).toBe("skeleton skeleton-line");
  });
});

describe("Loading", () => {
  it("announces its label only to screen readers", () => {
    render(
      <Loading label="Loading chargers…">
        <Skeleton />
      </Loading>,
    );
    const status = screen.getByRole("status");
    expect(status.textContent).toBe("Loading chargers…");
    expect(status.querySelector("p")?.className).toBe("sr-only");
  });

  it("can also show the label on screen", () => {
    render(
      <Loading label="Loading…" showLabel>
        <Skeleton />
      </Loading>,
    );
    expect(screen.getByRole("status").querySelector("p")?.className).toBe("loading");
  });
});
