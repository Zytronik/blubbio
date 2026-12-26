import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  ADMIN_ACTIONS,
  CONTROL_ACTIONS,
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
import { PlayDevice } from '../../core/game/play-device';
import { DiscordStatus, canShowOnDiscord } from '../../core/desktop/discord-status';
import { AuthStore } from '../../core/auth/auth.store';
import { KeyBindingField } from './features/key-binding-field/key-binding-field';
import { SliderField } from '../../features/slider-field/slider-field';
import { Screen } from '../../ui/screen/screen';
import { CheckboxField } from '../../ui/checkbox-field/checkbox-field';
import { PasskeyList } from './features/passkey-list/passkey-list';
import { ProfileSettings } from './features/profile-settings/profile-settings';
import { BubbleColorPicker } from './ui/bubble-color-picker/bubble-color-picker';
import { PracticeBoard } from './features/practice-board/practice-board';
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
  devtools: {
    label: 'Devtools',
    hint: 'Opens the live data of the games you watch, to change them. Only admins see this.',
  },
};

const PLAY_TABS: Tab[] = [
  { id: 'controls', label: 'Controls' },
  { id: 'handling', label: 'Handling' },
];
const TABS: Tab[] = [
  { id: 'audio', label: 'Audio' },
  { id: 'bubbles', label: 'Bubbles' },
  { id: 'profile', label: 'Profile' },
];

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
    PasskeyList,
    FormButton,
    BubbleColorPicker,
    PracticeBoard,
  ],
  template: `
    <app-screen title="Configuration" mode="config" back="/">
      <app-tabs
        label="Settings"
        [tabs]="tabs()"
        [selected]="tab()"
        (selectedChange)="chosen.set($event)"
      />

      @let settings = store.settings();
      <div [class]="styles.layout">
        <section role="tabpanel" [attr.aria-labelledby]="'tab-' + tab()" [class]="styles.panel">
          @switch (tab()) {
            @case ('controls') {
              <p [class]="styles.note">
                Click a slot, then press a key. Right-click a slot to clear it.
              </p>
              @for (action of actions(); track action) {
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
              @let bubbles = settings.bubbles;
              <app-checkbox-field
                label="Own colors"
                hint="Seven colors evenly around the color wheel, as different from each other as they can be. Off: the classic colors."
                [checked]="bubbles.own"
                (checkedChange)="setBubbles('own', $event)"
              />
              <app-bubble-color-picker
                [colors]="bubbles"
                (colorsChange)="store.update({ bubbles: $event })"
              />
              <app-slider-field
                label="Hue"
                hint="Turns the heptagon: where on the wheel the first color sits."
                unit="°"
                [min]="limits.hue.min"
                [max]="limits.hue.max"
                [defaultValue]="defaults.bubbles.hue"
                [value]="bubbles.hue"
                [disabled]="!bubbles.own"
                (valueChange)="setBubbles('hue', $event)"
              />
              <app-slider-field
                label="Colorfulness"
                hint="From grey in the middle of the wheel to the brightest colors at its edge."
                unit=" %"
                [min]="limits.colorfulness.min"
                [max]="limits.colorfulness.max"
                [defaultValue]="defaults.bubbles.colorfulness"
                [value]="bubbles.colorfulness"
                [disabled]="!bubbles.own"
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
                <app-passkey-list />
                <app-checkbox-field
                  label="Friends coming online"
                  hint="A notification when one of your friends comes online, unless you're playing."
                  [checked]="settings.notifications.friendsOnline"
                  (checkedChange)="store.update({ notifications: { friendsOnline: $event } })"
                />
              }
              @if (discord) {
                <app-checkbox-field
                  label="Show on Discord"
                  hint="Your Discord profile says what you're playing, with a link to join your room unless it's private."
                  [checked]="discord.shown()"
                  (checkedChange)="discord.show($event)"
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
        @if (tab() !== 'profile' && device.canPlay()) {
          <app-practice-board [class]="styles.practice" />
        }
      </div>
    </app-screen>
  `,
})
export class SettingsPage {
  protected readonly store = inject(SettingsStore);
  protected readonly audio = inject(AudioService);

  protected readonly auth = inject(AuthStore);
  protected readonly device = inject(PlayDevice);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastStore);

  protected readonly tabs = computed<Tab[]>(() =>
    this.device.canPlay() ? [...PLAY_TABS, ...TABS] : TABS,
  );
  protected readonly chosen = signal(this.device.canPlay() ? 'controls' : 'audio');
  protected readonly tab = computed(
    () => this.tabs().find(({ id }) => id === this.chosen())?.id ?? 'audio',
  );
  protected readonly actions = computed(() =>
    this.auth.isAdmin()
      ? CONTROL_ACTIONS
      : CONTROL_ACTIONS.filter((action) => !ADMIN_ACTIONS.includes(action)),
  );
  protected readonly discord = canShowOnDiscord() ? inject(DiscordStatus) : null;
  protected readonly controls = CONTROLS;
  protected readonly defaults = DEFAULT_SETTINGS;
  protected readonly limits = SETTING_LIMITS;

  protected readonly styles = {
    note: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    layout: css({
      display: 'grid',
      gridTemplateColumns: { base: '1fr', lg: 'minmax(0, 1fr) auto' },
      alignItems: 'start',
      gap: 'section',
    }),
    panel: css({ display: 'flex', flexDir: 'column', gap: 'stack', minW: '0' }),
    practice: css({ pos: { lg: 'sticky' }, insetBlockStart: 'section' }),
  };

  protected setHandling(key: keyof HandlingSettings, value: number): void {
    this.store.update({ handling: { ...this.store.settings().handling, [key]: value } });
  }

  protected async logout(): Promise<void> {
    await this.auth.logout();
    this.toasts.success({ icon: 'check', title: 'Logged out', text: 'See you next time!' });
    await this.router.navigateByUrl('/welcome');
  }

  protected setBubbles<K extends keyof BubbleColors>(key: K, value: BubbleColors[K]): void {
    this.store.update({ bubbles: { ...this.store.settings().bubbles, [key]: value } });
  }

  protected setVolume(key: keyof AudioSettings, value: number): void {
    this.store.update({ audio: { ...this.store.settings().audio, [key]: value } });
  }
}
