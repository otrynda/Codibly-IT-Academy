import { useEffect, useState } from "react";

type ApiData<T> = { data: T | null; error: unknown; loading: boolean };

export function useApiData<T>(load: (signal: AbortSignal) => Promise<T>): ApiData<T> {
  const [state, setState] = useState<ApiData<T>>({ data: null, error: null, loading: true });

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(
      (data) => setState({ data, error: null, loading: false }),
      (error: unknown) => {
        if (!controller.signal.aborted) setState({ data: null, error, loading: false });
      },
    );
    return () => controller.abort();
  }, [load]);

  return state;
}
