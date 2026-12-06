// The browser's storage can be off (private mode, a policy) or full: then nothing is kept and
// reads find nothing, so callers fall back to their defaults.
type Area = 'local' | 'session';

function storage(area: Area): Storage {
  return area === 'local' ? localStorage : sessionStorage;
}

export function readText(key: string, area: Area = 'local'): string | null {
  try {
    return storage(area).getItem(key);
  } catch {
    return null;
  }
}

export function writeText(key: string, text: string, area: Area = 'local'): void {
  try {
    storage(area).setItem(key, text);
  } catch {
    // Not kept: see above.
  }
}

// Null when nothing is stored or what is can't be read
export function readJson(key: string, area: Area = 'local'): unknown {
  const text = readText(key, area);
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function writeJson(key: string, value: unknown, area: Area = 'local'): void {
  writeText(key, JSON.stringify(value), area);
}

export function removeStored(key: string, area: Area = 'local'): void {
  try {
    storage(area).removeItem(key);
  } catch {
    // Nothing was kept then either.
  }
}
