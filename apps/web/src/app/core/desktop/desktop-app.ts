import { InjectionToken } from '@angular/core';

export type DesktopSystem = 'mac' | 'windows' | 'linux';

type Visitor = Pick<Navigator, 'userAgent' | 'maxTouchPoints'>;

export function desktopSystem({ userAgent, maxTouchPoints }: Visitor): DesktopSystem | null {
  if (/Electron|Android|iPhone|iPad/.test(userAgent)) return null;
  if (userAgent.includes('Windows')) return 'windows';
  const isTabletAskingForDesktopSites = maxTouchPoints > 1;
  if (isTabletAskingForDesktopSites) return null;
  if (userAgent.includes('Linux')) return 'linux';
  return userAgent.includes('Macintosh') ? 'mac' : null;
}

export function isDesktopApp(): boolean {
  return navigator.userAgent.includes('Electron');
}

export function isWindowsDesktopApp(): boolean {
  return /Windows.*Electron/.test(navigator.userAgent);
}

export const DESKTOP_SYSTEM = new InjectionToken<DesktopSystem | null>('DESKTOP_SYSTEM', {
  providedIn: 'root',
  factory: (): DesktopSystem | null => desktopSystem(navigator),
});
