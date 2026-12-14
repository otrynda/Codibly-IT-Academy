import { getChargers, type Charger } from "../api";
import { useApiData } from "./useApiData";

const NO_CHARGERS: Charger[] = [];

export function useChargers() {
  const { data, error, loading } = useApiData(getChargers);
  return { chargers: data ?? NO_CHARGERS, error, loading };
}
