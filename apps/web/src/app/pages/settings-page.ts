import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  CONTROL_ACTIONS,
  DEFAULT_SETTINGS,
  SETTING_LIMITS,
  type AudioSettings,
  type ControlAction,
} from '@blubbio/shared';
import { type HandlingSettings } from '@blubbio/game';
import { css } from 'styled-system/css';
import { AudioService } from '../audio/audio.service';
import { AuthStore } from '../auth/auth.store';
import { KeyBindingField } from '../forms/key-binding-field';
import { SliderField } from '../forms/slider-field';
import { Screen } from '../layout/screen';
import { ProfileSettings } from '../settings/profile-settings';
import { SettingsStore } from '../settings/settings.store';
import { type Tab, Tabs } from '../ui/tabs';

const CONTROLS: Readonly<Record<ControlAction, { label: string; hint: string }>> = {
  aimLeft: { label: 'Aim left', hint: 'Turns the cannon left while held.' },
  aimRight: { label: 'Aim right', hint: 'Turns the cannon right while held.' },
  aimToggle: { label: 'Aim toggle', hint: 'Turns at the toggle speed while held.' },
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
  imports: [Screen, Tabs, KeyBindingField, SliderField, ProfileSettings],
  template: `
    <app-screen title="Configuration" mode="config" back="/">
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
              label="Toggle aim speed"
              hint="How fast it turns while you hold the aim toggle, slower or faster than aim speed."
              unit=" °/s"
              [min]="limits.aimSpeed.min"
              [max]="limits.aimSpeed.max"
              [defaultValue]="defaults.handling.toggleAimSpeed"
              [value]="settings.handling.toggleAimSpeed"
              (valueChange)="setHandling('toggleAimSpeed', $event)"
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
    </app-screen>
  `,
})
export class SettingsPage {
  protected readonly store = inject(SettingsStore);
  protected readonly audio = inject(AudioService);

  private readonly auth = inject(AuthStore);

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
    note: css({ textStyle: 'body.small', layerStyle: 'muted' }),
  };

  protected setHandling(key: keyof HandlingSettings, value: number): void {
    this.store.update({ handling: { ...this.store.settings().handling, [key]: value } });
  }

  protected setVolume(key: keyof AudioSettings, value: number): void {
    this.store.update({ audio: { ...this.store.settings().audio, [key]: value } });
  }
}
