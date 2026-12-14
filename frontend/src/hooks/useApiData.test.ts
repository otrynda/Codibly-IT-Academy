// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useApiData } from "./useApiData";

describe("useApiData", () => {
  it("is loading until the data arrives", async () => {
    const load = vi.fn().mockResolvedValue(["LDN-01"]);
    const { result } = renderHook(() => useApiData(load));
    expect(result.current).toEqual({ data: null, error: null, loading: true });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current).toEqual({ data: ["LDN-01"], error: null, loading: false });
  });

  it("returns the error when the request fails", async () => {
    const error = new TypeError("Failed to fetch");
    const load = vi.fn().mockRejectedValue(error);
    const { result } = renderHook(() => useApiData(load));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current).toEqual({ data: null, error, loading: false });
  });

  it("aborts the request when the component unmounts", () => {
    const signals: AbortSignal[] = [];
    const load = vi.fn((signal: AbortSignal) => {
      signals.push(signal);
      return new Promise<never>(() => {});
    });
    const { unmount } = renderHook(() => useApiData(load));
    unmount();
    expect(signals.at(-1)?.aborted).toBe(true);
  });
});
