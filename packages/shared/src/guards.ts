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

// A parser from the check that says what's wrong with a value: the check vouches for the type,
// so it's declared next to it.
export function parserFrom<T>(
  error: (value: unknown) => string | null,
): (value: unknown) => Parsed<T> {
  return (value: unknown): Parsed<T> => {
    const found = error(value);
    return found === null ? { ok: true, value: value as T } : { ok: false, error: found };
  };
}
