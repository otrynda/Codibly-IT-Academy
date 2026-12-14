import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { clearGenerationCache, fetchGeneration } from "../../src/energy/carbonIntensityClient.js";

const FROM = "2026-12-15T00:00Z";
const TO = "2026-12-15T02:00Z";

function interval(from: string, to: string) {
  return { from, to, generationmix: [{ fuel: "wind", perc: 60 }] };
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  clearGenerationCache();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("fetchGeneration", () => {
  it("drops the interval that started before the requested range", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({
        data: [interval("2026-12-14T23:30Z", "2026-12-15T00:00Z"), interval("2026-12-15T00:00Z", "2026-12-15T00:30Z")],
      }),
    );

    const data = await fetchGeneration(FROM, TO);

    expect(data.map((i) => i.from)).toEqual(["2026-12-15T00:00Z"]);
    expect(fetchMock).toHaveBeenCalledWith(
      `https://api.carbonintensity.org.uk/generation/${FROM}/${TO}`,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it("serves repeated requests from the cache", async () => {
    fetchMock.mockImplementation(async () => jsonResponse({ data: [] }));

    await fetchGeneration(FROM, TO);
    await fetchGeneration(FROM, TO);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("throws on an HTTP error and does not cache the failure", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({}, 500));
    await expect(fetchGeneration(FROM, TO)).rejects.toThrow("500");

    fetchMock.mockResolvedValueOnce(jsonResponse({ data: [] }));
    await expect(fetchGeneration(FROM, TO)).resolves.toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("throws when the response has an unexpected shape", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ data: [{ from: "x" }] }));
    await expect(fetchGeneration(FROM, TO)).rejects.toThrow("unexpected format");
  });
});
