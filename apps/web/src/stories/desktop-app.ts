export const OLD_MAC_APP =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) blubb.io/1.38.0 Electron/45.8.2';

export function visitWith(userAgent: string): () => void {
  Object.defineProperty(navigator, 'userAgent', { value: userAgent, configurable: true });
  return (): void => void Reflect.deleteProperty(navigator, 'userAgent');
}
