export const WINDOWS_APP =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) blubb.io/1.40.2 Chrome/156.0.0.0 Electron/45.8.2 Safari/537.36';
export const LINUX_APP =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) blubb.io/1.40.2 Chrome/156.0.0.0 Electron/45.8.2 Safari/537.36';
export const OLD_MAC_APP =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) blubb.io/1.38.0 Electron/45.8.2';

export function visitWith(userAgent: string): () => void {
  Object.defineProperty(navigator, 'userAgent', { value: userAgent, configurable: true });
  return (): void => void Reflect.deleteProperty(navigator, 'userAgent');
}
