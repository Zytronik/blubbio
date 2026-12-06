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

// The back key (Escape unless rebound) goes back a page, as a Back link does.
@Injectable({ providedIn: 'root' })
export class BackKey {
  private readonly router = inject(Router);
  private readonly settings = inject(SettingsStore);
  private readonly audio = inject(AudioService);

  // Whether it was the back key. It goes to `target` unless it was typed into a field, a dialog
  // is open or another listener (a menu, a key being bound) takes it.
  handle(event: KeyboardEvent, target: string | UrlTree): boolean {
    if (!this.settings.settings().controls.back.includes(event.code)) return false;
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return true;
    const typing = event.key.length === 1 && isTextField(event.target);
    if (typing || document.querySelector('[aria-modal="true"]') !== null) return true;
    afterOtherListeners(() => {
      if (event.defaultPrevented) return;
      this.audio.play('menuBack');
      void this.router.navigateByUrl(target);
    });
    return true;
  }
}
