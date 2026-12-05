// For ILIKE: `%` and `_` in a search are meant literally.
export function containing(search: string): string {
  return `%${search.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}
