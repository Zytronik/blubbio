import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { PageTitle } from '../navigation/page-title';

const ICON = '/icon-128.png';
const TAG = 'blubbio';

function isAway(): boolean {
  return document.hidden || !document.hasFocus();
}

function systemNotification(text: string): Notification | null {
  if (!('Notification' in window) || Notification.permission !== 'granted') return null;
  try {
    return new Notification('blubb.io', { body: text, icon: ICON, tag: TAG });
  } catch {
    return null;
  }
}

export function askForSystemNotifications(): void {
  if (!('Notification' in window) || Notification.permission !== 'default') return;
  Notification.requestPermission().catch(() => undefined);
}

@Injectable({ providedIn: 'root' })
export class AwayAlert {
  private readonly router = inject(Router);
  private readonly title = inject(PageTitle);
  private notification: Notification | null = null;

  constructor() {
    const back = (): void => {
      if (!isAway()) this.clear();
    };
    window.addEventListener('focus', back);
    document.addEventListener('visibilitychange', back);
  }

  show(text: string, link: string | null): void {
    if (!isAway()) return;
    this.title.setAlert(text);
    this.notification = systemNotification(text);
    this.notification?.addEventListener('click', () => {
      window.focus();
      this.clear();
      if (link !== null) void this.router.navigateByUrl(link);
    });
  }

  private clear(): void {
    this.title.setAlert(null);
    this.notification?.close();
    this.notification = null;
  }
}
