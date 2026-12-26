import { DestroyRef, Injectable, computed, inject, signal, type Signal } from '@angular/core';
import { isTextField } from '../navigation/back-key';

export type PlayBlocker = 'small screen' | 'no keyboard';

const TABLET_OR_LARGER = '(min-device-width: 600px) and (min-device-height: 600px)';
const TOUCH_FIRST = '(pointer: coarse)';
const MOUSE_OR_TRACKPAD = '(any-hover: hover)';
const PHONE_OR_TABLET_BROWSER = /Android|iPhone|iPod/;

function mediaMatches(query: string): Signal<boolean> {
  const media = matchMedia(query);
  const matches = signal(media.matches);
  const update = (): void => matches.set(media.matches);
  media.addEventListener('change', update);
  inject(DestroyRef).onDestroy(() => media.removeEventListener('change', update));
  return matches.asReadonly();
}

function realKeyPressed(): Signal<boolean> {
  const pressed = signal(false);
  const listening = new AbortController();
  document.addEventListener(
    'keydown',
    ({ code, target }) => {
      const isOnScreenKeyboard = code === '' || isTextField(target);
      if (isOnScreenKeyboard) return;
      pressed.set(true);
      listening.abort();
    },
    { capture: true, signal: listening.signal },
  );
  inject(DestroyRef).onDestroy(() => listening.abort());
  return pressed.asReadonly();
}

@Injectable({ providedIn: 'root' })
export class PlayDevice {
  private readonly largeEnough = mediaMatches(TABLET_OR_LARGER);
  private readonly touchFirst = mediaMatches(TOUCH_FIRST);
  private readonly hasPointer = mediaMatches(MOUSE_OR_TRACKPAD);
  private readonly hasPressedKey = realKeyPressed();

  readonly blocker = computed<PlayBlocker | null>(() => {
    if (!this.largeEnough() && this.isHandheld()) return 'small screen';
    return this.hasPointer() || this.hasPressedKey() ? null : 'no keyboard';
  });
  readonly canPlay = computed(() => this.blocker() === null);

  private isHandheld(): boolean {
    return this.touchFirst() || PHONE_OR_TABLET_BROWSER.test(navigator.userAgent);
  }
}
