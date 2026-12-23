import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { PageTitle } from '../navigation/page-title';
import type { PerformanceTime } from '../time/performance-time';
import { wait } from '../time/timers';

const ICON = '/icon-128.png';
export const SEEN_CHANNEL = 'blubbio-seen-alerts';
const OTHER_TAB_ANSWERS_MS = 300;
const SAME_ALERT_MS = 2000;

interface Alert {
  text: string;
  link: string | null;
  onSeen: () => void;
  notification: Notification | null;
}

function isAway(): boolean {
  return document.hidden || !document.hasFocus();
}

function systemNotification(text: string): Notification | null {
  if (!('Notification' in window) || Notification.permission !== 'granted') return null;
  try {
    return new Notification('blubb.io', { body: text, icon: ICON, tag: text });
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
  private readonly otherTabs = new BroadcastChannel(SEEN_CHANNEL);
  private seenElsewhere: { text: string; at: PerformanceTime } | null = null;
  private alerts: Alert[] = [];

  constructor() {
    const back = (): void => {
      if (!isAway()) this.seeAll();
    };
    window.addEventListener('focus', back);
    document.addEventListener('visibilitychange', back);
    this.otherTabs.addEventListener('message', ({ data }: MessageEvent<string>) => {
      this.seenElsewhere = { text: data, at: performance.now() };
      this.close(this.alerts.filter(({ text }) => text === data));
    });
  }

  show(text: string, link: string | null, onSeen: () => void): void {
    if (!isAway()) {
      this.otherTabs.postMessage(text);
      onSeen();
      return;
    }
    if (this.justSeenElsewhere(text)) {
      onSeen();
      return;
    }
    const alert: Alert = { text, link, onSeen, notification: null };
    this.alerts.push(alert);
    this.title.setAlert(text);
    void wait(OTHER_TAB_ANSWERS_MS).then(() => {
      if (this.alerts.includes(alert)) this.notify(alert);
    });
  }

  private notify(alert: Alert): void {
    alert.notification = systemNotification(alert.text);
    alert.notification?.addEventListener('click', () => {
      window.focus();
      this.seeAll();
      if (alert.link !== null) void this.router.navigateByUrl(alert.link);
    });
  }

  private justSeenElsewhere(text: string): boolean {
    const seen = this.seenElsewhere;
    return seen?.text === text && performance.now() - seen.at < SAME_ALERT_MS;
  }

  private seeAll(): void {
    for (const { text } of this.alerts) this.otherTabs.postMessage(text);
    this.close(this.alerts);
  }

  private close(seen: readonly Alert[]): void {
    this.alerts = this.alerts.filter((alert) => !seen.includes(alert));
    this.title.setAlert(this.alerts.at(-1)?.text ?? null);
    for (const { notification, onSeen } of seen) {
      notification?.close();
      onSeen();
    }
  }
}
