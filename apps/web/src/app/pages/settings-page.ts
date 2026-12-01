import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  CONTROL_ACTIONS,
  DEFAULT_SETTINGS,
  SETTING_LIMITS,
  type AudioSettings,
  type ControlAction,
  type HandlingSettings,
} from '@blubbio/shared';
import { css } from 'styled-system/css';
import { AudioService } from '../audio/audio.service';
import { AuthStore } from '../auth/auth.store';
import { MenuSound } from '../audio/menu-sound';
import { KeyBindingField } from '../forms/key-binding-field';
import { SliderField } from '../forms/slider-field';
import { ProfileSettings } from '../settings/profile-settings';
import { SettingsStore } from '../settings/settings.store';
import { type Tab, Tabs } from '../ui/tabs';

const CONTROLS: Readonly<Record<ControlAction, { label: string; hint: string }>> = {
  aimLeft: { label: 'Aim left', hint: 'Turns the cannon left while held.' },
  aimRight: { label: 'Aim right', hint: 'Turns the cannon right while held.' },
  preciseAim: { label: 'Precise aim', hint: 'Turns at the precise speed while held.' },
  center: { label: 'Aim straight up', hint: 'Sets the angle to 90°.' },
  mirror: { label: 'Mirror aim', hint: 'Flips the angle to the other side.' },
  shoot: { label: 'Shoot', hint: 'Fires the current bubble.' },
  hold: { label: 'Hold', hint: 'Swaps the current bubble with the held one.' },
  restart: { label: 'Restart', hint: 'Starts a solo game over.' },
  back: { label: 'Back', hint: 'Leaves the game or goes back a menu.' },
};

/** Saved with the account, or in this browser for guests. Profiles are for registered players. */
@Component({
  selector: 'app-settings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MenuSound, Tabs, KeyBindingField, SliderField, ProfileSettings],
  template: `
    <main [class]="styles.main">
      <h1 [class]="styles.title">Configuration</h1>
      <app-tabs label="Settings" [tabs]="tabs()" [(selected)]="tab" />

      @let settings = store.settings();
      <section role="tabpanel" [attr.aria-labelledby]="'tab-' + tab()">
        @switch (tab()) {
          @case ('controls') {
            <p [class]="styles.note">
              Click a slot, then press a key. Right-click a slot to clear it.
            </p>
            @for (action of actions; track action) {
              <app-key-binding-field
                [label]="controls[action].label"
                [hint]="controls[action].hint"
                [keys]="settings.controls[action]"
                [defaultKeys]="defaults.controls[action]"
                (keysChange)="store.bindKeys(action, $event)"
              />
            }
          }
          @case ('handling') {
            <app-slider-field
              label="Aim speed"
              hint="How fast the cannon turns."
              unit=" °/s"
              [min]="limits.aimSpeed.min"
              [max]="limits.aimSpeed.max"
              [defaultValue]="defaults.handling.aimSpeed"
              [value]="settings.handling.aimSpeed"
              (valueChange)="setHandling('aimSpeed', $event)"
            />
            <app-slider-field
              label="Precise aim speed"
              hint="How fast it turns while you hold precise aim."
              unit=" °/s"
              [min]="limits.preciseAimSpeed.min"
              [max]="limits.preciseAimSpeed.max"
              [defaultValue]="defaults.handling.preciseAimSpeed"
              [value]="settings.handling.preciseAimSpeed"
              (valueChange)="setHandling('preciseAimSpeed', $event)"
            />
          }
          @case ('audio') {
            <app-slider-field
              label="Music"
              unit=" %"
              [min]="limits.volume.min"
              [max]="limits.volume.max"
              [defaultValue]="defaults.audio.music"
              [value]="settings.audio.music"
              (valueChange)="setVolume('music', $event)"
            />
            <app-slider-field
              label="Sound effects"
              unit=" %"
              [min]="limits.volume.min"
              [max]="limits.volume.max"
              [defaultValue]="defaults.audio.sfx"
              [value]="settings.audio.sfx"
              (valueChange)="setVolume('sfx', $event)"
              (committed)="audio.play('clear')"
            />
          }
          @case ('profile') {
            <app-profile-settings />
          }
        }
      </section>

      <a routerLink="/" appMenuSound="back" [class]="styles.link">Back</a>
    </main>
  `,
})
export class SettingsPage {
  protected readonly store = inject(SettingsStore);
  protected readonly audio = inject(AudioService);

  private readonly auth = inject(AuthStore);

  /** Guests have no profile. */
  protected readonly tabs = computed((): Tab[] => [
    { id: 'controls', label: 'Controls' },
    { id: 'handling', label: 'Handling' },
    { id: 'audio', label: 'Audio' },
    ...(this.auth.isGuest() ? [] : [{ id: 'profile', label: 'Profile' }]),
  ]);
  protected readonly tab = signal('controls');
  protected readonly actions = CONTROL_ACTIONS;
  protected readonly controls = CONTROLS;
  protected readonly defaults = DEFAULT_SETTINGS;
  protected readonly limits = SETTING_LIMITS;

  protected readonly styles = {
    main: css({
      display: 'flex',
      flexDir: 'column',
      gap: 'section',
      w: 'full',
      maxW: 'settings',
      minH: 'screen',
      p: 'section',
    }),
    title: css({ textStyle: 'heading.hero', color: 'mode.config' }),
    note: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    link: css({
      textStyle: 'body.label',
      textDecoration: 'underline',
      _hover: { color: 'accent.default' },
    }),
  };

  protected setHandling(key: keyof HandlingSettings, value: number): void {
    this.store.update({ handling: { ...this.store.settings().handling, [key]: value } });
  }

  protected setVolume(key: keyof AudioSettings, value: number): void {
    this.store.update({ audio: { ...this.store.settings().audio, [key]: value } });
  }
}
