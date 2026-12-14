import { ENERGY_API_TIMEOUT_MS, ENERGY_CACHE_TTL_MS } from "../core/constants.js";
import type { FuelShare, GenerationInterval } from "./types.js";

const BASE_URL = "https://api.carbonintensity.org.uk";

type CacheEntry = { expiresAt: number; data: Promise<GenerationInterval[]> };
const cache = new Map<string, CacheEntry>();

export function clearGenerationCache(): void {
  cache.clear();
}

function isFuelShare(value: unknown): value is FuelShare {
  const item = value as FuelShare;
  return typeof item?.fuel === "string" && typeof item?.perc === "number";
}

function isGenerationInterval(value: unknown): value is GenerationInterval {
  const item = value as GenerationInterval;
  return (
    typeof item?.from === "string" &&
    typeof item?.to === "string" &&
    Array.isArray(item?.generationmix) &&
    item.generationmix.every(isFuelShare)
  );
}

async function download(from: string, to: string): Promise<GenerationInterval[]> {
  const response = await fetch(`${BASE_URL}/generation/${from}/${to}`, {
    signal: AbortSignal.timeout(ENERGY_API_TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Carbon Intensity API responded with ${response.status} ${response.statusText}`);
  }
  const body = (await response.json()) as { data?: unknown };
  if (!Array.isArray(body?.data) || !body.data.every(isGenerationInterval)) {
    throw new Error("Carbon Intensity API returned data in an unexpected format");
  }
  const fromMs = Date.parse(from);
  return body.data.filter((interval) => Date.parse(interval.from) >= fromMs);
}

export function fetchGeneration(from: string, to: string): Promise<GenerationInterval[]> {
  const now = Date.now();
  for (const [key, entry] of cache) {
    if (entry.expiresAt <= now) {
      cache.delete(key);
    }
  }

  const key = `${from}/${to}`;
  const cached = cache.get(key);
  if (cached) {
    return cached.data;
  }

  const data = download(from, to);
  cache.set(key, { expiresAt: now + ENERGY_CACHE_TTL_MS, data });
  data.catch(() => cache.delete(key));
  return data;
}
