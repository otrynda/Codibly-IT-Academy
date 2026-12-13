import type { GenerationInterval } from "./types.js";

const BASE_URL = "https://api.carbonintensity.org.uk";

export async function fetchGeneration(from: string, to: string): Promise<GenerationInterval[]> {
    const url = `${BASE_URL}/generation/${from}/${to}`;
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Failed to fetch generation data: ${response.status} ${response.statusText}`);
    }
    const body = await response.json() as { data: GenerationInterval[] };
    return body.data.filter((interval) => new Date(interval.from).getTime() >= new Date(from).getTime()); 
}