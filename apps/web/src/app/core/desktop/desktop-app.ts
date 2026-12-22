import { InjectionToken } from '@angular/core';

export type DesktopSystem = 'mac' | 'windows' | 'linux';

type Visitor = Pick<Navigator, 'userAgent' | 'maxTouchPoints'>;

export function desktopSystem({ userAgent, maxTouchPoints }: Visitor): DesktopSystem | null {
  if (/Electron|Android|iPhone|iPad/.test(userAgent)) return null;
  if (userAgent.includes('Windows')) return 'windows';
  if (userAgent.includes('Linux')) return 'linux';
  const isIpadAskingForDesktopSites = maxTouchPoints > 1;
  return userAgent.includes('Macintosh') && !isIpadAskingForDesktopSites ? 'mac' : null;
}

export const DESKTOP_SYSTEM = new InjectionToken<DesktopSystem | null>('DESKTOP_SYSTEM', {
  providedIn: 'root',
  factory: (): DesktopSystem | null => desktopSystem(navigator),
});
