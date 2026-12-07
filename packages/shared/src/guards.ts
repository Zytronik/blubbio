export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isWholeIn(value: unknown, limits: { min: number; max: number }): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= limits.min &&
    value <= limits.max
  );
}

export function isOneOf<T extends string | number>(
  options: readonly T[],
  value: unknown,
): value is T {
  return (options as readonly unknown[]).includes(value);
}

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string };

export function parserFrom<T extends object>(
  error: (value: unknown) => string | null,
  shape: { readonly [K in keyof T]-?: unknown },
): (value: unknown) => Parsed<T> {
  const keys = Object.keys(shape);
  return (value: unknown): Parsed<T> => {
    const found = error(value);
    if (found !== null) return { ok: false, error: found };
    const record = isRecord(value) ? value : {};
    const kept = Object.fromEntries(
      keys.filter((key) => key in record).map((key) => [key, record[key]]),
    );
    return { ok: true, value: kept as T };
  };
}
