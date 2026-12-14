import { useEffect, useState } from "react";

export function useStoredState<T>(key: string, read: () => T) {
  const [value, setValue] = useState(read);
  useEffect(() => {
    localStorage.setItem(key, String(value));
  }, [key, value]);
  return [value, setValue] as const;
}
