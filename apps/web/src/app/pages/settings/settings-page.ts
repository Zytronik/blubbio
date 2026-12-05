import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  CONTROL_ACTIONS,
  DEFAULT_SETTINGS,
  SETTING_LIMITS,
  type AudioSettings,
  type ControlAction,
  type PreviewSettings,
} from '@blubbio/shared';
import type { HandlingSettings } from '@blubbio/game';
import { Router } from '@angular/router';
import { css } from 'styled-system/css';
import { AudioService } from '../../core/audio/audio.service';
import { AuthStore } from '../../core/auth/auth.store';
import { KeyBindingField } from './key-binding-field/key-binding-field';
import { SliderField } from '../../components/slider-field/slider-field';
import { Screen } from '../../components/screen/screen';
import { CheckboxField } from '../../components/checkbox-field/checkbox-field';
import { ProfileSettings } from './profile-settings/profile-settings';
import { SettingsStore } from '../../core/settings/settings.store';
import { type Tab, Tabs } from '../../components/tabs/tabs';
import { FormButton } from '../../components/form-button/form-button';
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
  imports: [Screen, Tabs, KeyBindingField, SliderField, CheckboxField, ProfileSettings, FormButton],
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
            <app-slider-field
              label="Aim line"
              hint="How much of the shot's path the aim guide shows, fading out, on levels that have one."
              unit=" %"
              [min]="limits.aimLine.min"
              [max]="limits.aimLine.max"
              [defaultValue]="defaults.preview.aimLine"
              [value]="settings.preview.aimLine"
              (valueChange)="setPreview({ aimLine: $event })"
            />
            <app-checkbox-field
              label="Landing preview"
              hint="Where the bubble will land, on levels that show it."
              [checked]="settings.preview.landing"
              (checkedChange)="setPreview({ landing: $event })"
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
    { id: 'profile', label: 'Profile' },
  ];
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

  protected setPreview(change: Partial<PreviewSettings>): void {
    this.store.update({ preview: { ...this.store.settings().preview, ...change } });
  }

  protected async logout(): Promise<void> {
    const wasGuest = this.auth.isGuest();
    await this.auth.logout();
    this.toasts.success(wasGuest ? 'See you next time!' : 'Logged out.');
    await this.router.navigateByUrl('/welcome');
  }

  protected setVolume(key: keyof AudioSettings, value: number): void {
    this.store.update({ audio: { ...this.store.settings().audio, [key]: value } });
  }
}
