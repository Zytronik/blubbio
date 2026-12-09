import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  CONTROL_ACTIONS,
  DEFAULT_BUBBLE_COLORS,
  DEFAULT_SETTINGS,
  SETTING_LIMITS,
  type AudioSettings,
  type BubbleColors,
  type ControlAction,
} from '@blubbio/shared';
import type { HandlingSettings } from '@blubbio/game';
import { Router } from '@angular/router';
import { css } from 'styled-system/css';
import { AudioService } from '../../core/audio/audio.service';
import { AuthStore } from '../../core/auth/auth.store';
import { KeyBindingField } from './features/key-binding-field/key-binding-field';
import { SliderField } from '../../features/slider-field/slider-field';
import { Screen } from '../../ui/screen/screen';
import { CheckboxField } from '../../ui/checkbox-field/checkbox-field';
import { ProfileSettings } from './features/profile-settings/profile-settings';
import { BubbleColorPicker } from './ui/bubble-color-picker/bubble-color-picker';
import { SettingsStore } from '../../core/settings/settings.store';
import { type Tab, Tabs } from '../../ui/tabs/tabs';
import { FormButton } from '../../ui/form-button/form-button';
import { ToastStore } from '../../core/toasts/toast.store';

const CONTROLS: Readonly<Record<ControlAction, { label: string; hint: string }>> = {
  aimLeft: { label: 'Aim left', hint: 'Turns the cannon left while held.' },
  aimRight: { label: 'Aim right', hint: 'Turns the cannon right while held.' },
  aimToggle: { label: 'Aim toggle', hint: 'Turns at the toggle speed while held.' },
  center: { label: 'Aim straight up', hint: 'Sets the angle to 90°.' },
  mirror: { label: 'Mirror aim', hint: 'Flips the angle to the other side.' },
  shoot: { label: 'Shoot', hint: 'Fires the current bubble.' },
  hold: { label: 'Hold', hint: 'Swaps the current bubble with the held one.' },
  rainbow: {
    label: 'Rainbow',
    hint: 'With a full meter, turns the current bubble into a rainbow.',
  },
  restart: { label: 'Restart', hint: 'Starts a solo game over.' },
  back: { label: 'Back', hint: 'Leaves the game or goes back a menu.' },
};

@Component({
  selector: 'app-settings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    Screen,
    Tabs,
    KeyBindingField,
    SliderField,
    CheckboxField,
    ProfileSettings,
    FormButton,
    BubbleColorPicker,
  ],
  template: `
    <app-screen title="Configuration" mode="config" back="/">
      <app-tabs label="Settings" [tabs]="tabs" [(selected)]="tab" />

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
          @case ('bubbles') {
            @let own = settings.bubbles;
            <app-checkbox-field
              label="Own colors"
              hint="Seven colors evenly around the color wheel, as different from each other as they can be. Off: the classic colors."
              [checked]="own !== null"
              (checkedChange)="store.update({ bubbles: $event ? defaultBubbles : null })"
            />
            <app-bubble-color-picker
              [colors]="own ?? defaultBubbles"
              [disabled]="own === null"
              (colorsChange)="store.update({ bubbles: $event })"
            />
            <app-slider-field
              label="Hue"
              hint="Turns the heptagon: where on the wheel the first color sits."
              unit="°"
              [min]="limits.hue.min"
              [max]="limits.hue.max"
              [defaultValue]="defaultBubbles.hue"
              [value]="(own ?? defaultBubbles).hue"
              [disabled]="own === null"
              (valueChange)="setBubbles('hue', $event)"
            />
            <app-slider-field
              label="Colorfulness"
              hint="From grey in the middle of the wheel to the brightest colors at its edge."
              unit=" %"
              [min]="limits.colorfulness.min"
              [max]="limits.colorfulness.max"
              [defaultValue]="defaultBubbles.colorfulness"
              [value]="(own ?? defaultBubbles).colorfulness"
              [disabled]="own === null"
              (valueChange)="setBubbles('colorfulness', $event)"
            />
          }
          @case ('profile') {
            @if (auth.isGuest()) {
              <p [class]="styles.note">
                Guests have no profile. Register to keep your settings and times and to get a
                profile picture.
              </p>
            } @else {
              <app-profile-settings />
              <app-checkbox-field
                label="Friends coming online"
                hint="A notification when one of your friends comes online, unless you're playing."
                [checked]="settings.notifications.friendsOnline"
                (checkedChange)="store.update({ notifications: { friendsOnline: $event } })"
              />
            }
            <div>
              <button type="button" appButton tone="secondary" (click)="logout()">
                {{ auth.isGuest() ? 'Leave' : 'Log out' }}
              </button>
            </div>
          }
        }
      </section>
    </app-screen>
  `,
})
export class SettingsPage {
  protected readonly store = inject(SettingsStore);
  protected readonly audio = inject(AudioService);

  protected readonly auth = inject(AuthStore);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastStore);

  protected readonly tabs: Tab[] = [
    { id: 'controls', label: 'Controls' },
    { id: 'handling', label: 'Handling' },
    { id: 'audio', label: 'Audio' },
    { id: 'bubbles', label: 'Bubbles' },
    { id: 'profile', label: 'Profile' },
  ];
  protected readonly tab = signal('controls');
  protected readonly actions = CONTROL_ACTIONS;
  protected readonly controls = CONTROLS;
  protected readonly defaults = DEFAULT_SETTINGS;
  protected readonly limits = SETTING_LIMITS;
  protected readonly defaultBubbles = DEFAULT_BUBBLE_COLORS;

  protected readonly styles = {
    note: css({ textStyle: 'body.small', layerStyle: 'muted' }),
  };

  protected setHandling(key: keyof HandlingSettings, value: number): void {
    this.store.update({ handling: { ...this.store.settings().handling, [key]: value } });
  }

  protected async logout(): Promise<void> {
    const wasGuest = this.auth.isGuest();
    await this.auth.logout();
    this.toasts.success(wasGuest ? 'See you next time!' : 'Logged out.');
    await this.router.navigateByUrl('/welcome');
  }

  protected setBubbles(key: keyof BubbleColors, value: number): void {
    const current = this.store.settings().bubbles ?? DEFAULT_BUBBLE_COLORS;
    this.store.update({ bubbles: { ...current, [key]: value } });
  }

  protected setVolume(key: keyof AudioSettings, value: number): void {
    this.store.update({ audio: { ...this.store.settings().audio, [key]: value } });
  }
}
