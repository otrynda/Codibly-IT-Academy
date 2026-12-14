export function readChoice<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  const value = localStorage.getItem(key);
  return allowed.includes(value as T) ? (value as T) : fallback;
}

export function readNumber(key: string, allowed: readonly number[], fallback: number): number {
  const value = Number(localStorage.getItem(key));
  return allowed.includes(value) ? value : fallback;
}

export function readPositiveInt(key: string, fallback: number): number {
  const value = Number(localStorage.getItem(key));
  return Number.isInteger(value) && value > 0 ? value : fallback;
}

export function readJson<T>(key: string, isValid: (value: unknown) => value is T): T | null {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
    return isValid(value) ? value : null;
  } catch {
    return null;
  }
}
