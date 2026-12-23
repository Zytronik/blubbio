import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { PageTitle } from '../navigation/page-title';
import type { PerformanceTime } from '../time/performance-time';
import { wait } from '../time/timers';
import type { ToastText } from './toast.store';

const ICON = '/icon-128.png';
export const SEEN_CHANNEL = 'blubbio-seen-alerts';
const OTHER_TAB_ANSWERS_MS = 300;
const SAME_ALERT_MS = 2000;

interface Alert {
  message: ToastText;
  line: string;
  link: string | null;
  onSeen: () => void;
  notification: Notification | null;
}

function isAway(): boolean {
  return document.hidden || !document.hasFocus();
}

export function alertLine({ title, text }: ToastText): string {
  return `${title} · ${text}`;
}

function systemNotification({ message, line }: Alert): Notification | null {
  if (!('Notification' in window) || Notification.permission !== 'granted') return null;
  try {
    return new Notification(message.title, {
      body: message.text,
      icon: ICON,
      tag: line,
    });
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
  private seenElsewhere: { line: string; at: PerformanceTime } | null = null;
  private alerts: Alert[] = [];

  constructor() {
    const back = (): void => {
      if (!isAway()) this.seeAll();
    };
    window.addEventListener('focus', back);
    document.addEventListener('visibilitychange', back);
    this.otherTabs.addEventListener('message', ({ data }: MessageEvent<string>) => {
      this.seenElsewhere = { line: data, at: performance.now() };
      this.close(this.alerts.filter(({ line }) => line === data));
    });
  }

  show(message: ToastText, link: string | null, onSeen: () => void): void {
    const line = alertLine(message);
    if (!isAway()) {
      this.otherTabs.postMessage(line);
      onSeen();
      return;
    }
    if (this.justSeenElsewhere(line)) {
      onSeen();
      return;
    }
    const alert: Alert = { message, line, link, onSeen, notification: null };
    this.alerts.push(alert);
    this.title.setAlert(line);
    void wait(OTHER_TAB_ANSWERS_MS).then(() => {
      if (this.alerts.includes(alert)) this.notify(alert);
    });
  }

  private notify(alert: Alert): void {
    alert.notification = systemNotification(alert);
    alert.notification?.addEventListener('click', () => {
      window.focus();
      this.seeAll();
      if (alert.link !== null) void this.router.navigateByUrl(alert.link);
    });
  }

  private justSeenElsewhere(line: string): boolean {
    const seen = this.seenElsewhere;
    return seen?.line === line && performance.now() - seen.at < SAME_ALERT_MS;
  }

  private seeAll(): void {
    for (const { line } of this.alerts) this.otherTabs.postMessage(line);
    this.close(this.alerts);
  }

  private close(seen: readonly Alert[]): void {
    this.alerts = this.alerts.filter((alert) => !seen.includes(alert));
    this.title.setAlert(this.alerts.at(-1)?.line ?? null);
    for (const { notification, onSeen } of seen) {
      notification?.close();
      onSeen();
    }
  }
}
