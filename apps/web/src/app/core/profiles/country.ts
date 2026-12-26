const NAMES = new Intl.DisplayNames('en', { type: 'region' });

export function countryName(code: string): string {
  return NAMES.of(code) ?? code;
}

export function countryFlag(code: string): string {
  return `/images/flags/${code.toLowerCase()}.svg`;
}
