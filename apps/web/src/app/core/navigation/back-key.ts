import { Injectable, inject } from '@angular/core';
import { Router, type UrlTree } from '@angular/router';
import { AudioService } from '../audio/audio.service';
import { SettingsStore } from '../settings/settings.store';
import { afterOtherListeners } from '../time/timers';

export function isTextField(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLTextAreaElement ||
    (target instanceof HTMLInputElement && !['checkbox', 'radio', 'range'].includes(target.type))
  );
}

export function dialogOpen(): boolean {
  return document.querySelector('[aria-modal="true"]') !== null;
}

export type BackTarget = string | UrlTree | (() => void);

@Injectable({ providedIn: 'root' })
export class BackKey {
  private readonly router = inject(Router);
  private readonly settings = inject(SettingsStore);
  private readonly audio = inject(AudioService);

  handle(event: KeyboardEvent, target: BackTarget): boolean {
    if (!this.settings.settings().controls.back.includes(event.code)) return false;
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return true;
    const typing = event.key.length === 1 && isTextField(event.target);
    if (typing || dialogOpen()) return true;
    afterOtherListeners(() => {
      if (event.defaultPrevented) return;
      this.audio.play('menuBack');
      if (typeof target === 'function') target();
      else void this.router.navigateByUrl(target);
    });
    return true;
  }
}
