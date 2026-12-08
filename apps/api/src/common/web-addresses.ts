export function webUrl(): string {
  return (process.env['WEB_URL'] || 'https://blubb.io').replace(/\/$/, '');
}

export function corsOrigins(): string[] {
  return (process.env['CORS_ORIGINS'] ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin !== '');
}
