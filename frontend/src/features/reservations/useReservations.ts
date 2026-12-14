import { useCallback, useEffect, useState } from "react";
import { getBusySlots, getMyReservations, type BusySlot, type Reservation } from "../../api";

type ReservationData = { busy: BusySlot[]; mine: Reservation[] };

const EMPTY: ReservationData = { busy: [], mine: [] };

async function fetchReservations(signal?: AbortSignal): Promise<ReservationData> {
  const [busy, mine] = await Promise.all([getBusySlots(signal), getMyReservations(signal)]);
  return { busy, mine };
}

export function useReservations() {
  const [data, setData] = useState<ReservationData | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);

  const reload = useCallback(async () => {
    setData(await fetchReservations());
    setLoadError(null);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchReservations(controller.signal)
      .then(setData)
      .catch((e) => {
        if (!controller.signal.aborted) setLoadError(e);
      });
    return () => controller.abort();
  }, []);

  const { busy, mine } = data ?? EMPTY;
  return { busy, mine, loading: data === null && loadError === null, loadError, reload };
}
