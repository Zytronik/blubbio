export type LinkTarget = 'game' | 'browser' | 'blocked';

export function linkTarget(link: string, gameUrl: string): LinkTarget {
  if (!URL.canParse(link)) return 'blocked';
  const { origin, protocol, pathname } = new URL(link);
  if (origin === new URL(gameUrl).origin) return pathname === '/app-passkey' ? 'browser' : 'game';
  return protocol === 'https:' || protocol === 'mailto:' ? 'browser' : 'blocked';
}
