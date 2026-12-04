import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  resource,
  signal,
} from '@angular/core';
import {
  GAME_MODES,
  SETTING_FIELDS,
  SETTING_GROUPS,
  type AdminGameConfig,
  type GameConfig,
  type GameMode,
  type SettingField,
  gameConfigError,
  resolveMode,
  sameSettings,
  settingValue,
  withSetting,
} from '@blubbio/shared';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { FormButton } from '../../components/form-button/form-button';
import { Screen } from '../../components/screen/screen';
import { type Tab, Tabs } from '../../components/tabs/tabs';
import { AdminApiService } from '../../core/admin/admin-api.service';
import { errorMessage } from '../../core/api/error-message';
import { GAME_MODE_NAMES } from '../../core/game/mode-names';
import { ToastStore } from '../../core/toasts/toast.store';
import { SettingEditor } from './setting-editor/setting-editor';

type Section = 'general' | GameMode;

const TABS: Tab[] = [
  { id: 'general', label: 'General' },
  ...GAME_MODES.map((mode) => ({ id: mode, label: GAME_MODE_NAMES[mode] })),
];

const GROUPS = SETTING_GROUPS.map((group) => ({
  name: group,
  fields: SETTING_FIELDS.filter((field) => field.group === group),
}));

const DATE = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' });

function savedLine({ savedAt, savedBy }: AdminGameConfig): string {
  if (savedAt === null) return '';
  const when = DATE.format(new Date(savedAt));
  return savedBy === null ? `Saved ${when}.` : `Saved ${when} by ${savedBy}.`;
}

// The game settings every mode plays with: general ones, and each mode's own on top. A save that
// changes what sprint plays starts a new sprint leaderboard.
@Component({
  selector: 'app-admin-settings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, Tabs, SettingEditor, FormButton],
  template: `
    <app-screen title="Game settings" back="/admin">
      @if (saved.isLoading() && !draft()) {
        <span [class]="loading" role="status" aria-label="Loading the settings"></span>
      } @else if (saved.error(); as error) {
        <p [class]="styles.muted">{{ errorText(error) }}</p>
      } @else if (draft(); as config) {
        <app-tabs label="Settings for" [tabs]="tabs" [(selected)]="section" />
        <div role="tabpanel" [attr.aria-labelledby]="'tab-' + section()" [class]="styles.groups">
          @if (mode(); as mode) {
            <p [class]="styles.muted">
              Everything follows the general settings unless it has its own value here.
            </p>
          }
          @for (group of groups; track group.name) {
            <section [class]="styles.group" [attr.aria-label]="group.name">
              <h2 [class]="styles.heading">{{ group.name }}</h2>
              @for (field of group.fields; track field.key) {
                @if (mode(); as mode) {
                  <app-setting-editor
                    [field]="field"
                    [value]="shownValue(config, mode, field)"
                    [general]="generalValue(config, field)"
                    [overridable]="true"
                    [overridden]="isOverridden(config, mode, field)"
                    (changed)="setOverride(mode, field, $event)"
                    (overrideChanged)="toggleOverride(mode, field, $event)"
                  />
                } @else {
                  <app-setting-editor
                    [field]="field"
                    [value]="generalValue(config, field)"
                    (changed)="setGeneral(field, $event)"
                  />
                }
              }
            </section>
          }
        </div>
        <div [class]="styles.footer">
          @if (error(); as error) {
            <p [class]="styles.error" role="alert">{{ error }}</p>
          } @else if (startsSeason()) {
            <p [class]="styles.muted">Saving starts a new sprint leaderboard.</p>
          }
          <div [class]="styles.actions">
            <button
              type="button"
              appButton
              [pending]="saving()"
              [disabled]="error() !== null || !changed()"
              (click)="save(config)"
            >
              Save
            </button>
            <button type="button" appButton tone="ghost" [disabled]="!changed()" (click)="reset()">
              Undo changes
            </button>
          </div>
          @if (saved.value(); as current) {
            <p [class]="styles.muted">{{ savedLine(current) }}</p>
          }
        </div>
      }
    </app-screen>
  `,
})
export class AdminSettingsPage {
  private readonly api = inject(AdminApiService);
  private readonly toasts = inject(ToastStore);

  protected readonly saved = resource({ loader: () => this.api.gameConfig() });
  protected readonly draft = linkedSignal<GameConfig | null>(
    () => this.saved.value()?.config ?? null,
  );
  protected readonly section = signal<string>('general');
  protected readonly mode = computed((): GameMode | null => {
    const section = this.section() as Section;
    return section === 'general' ? null : section;
  });
  protected readonly saving = signal(false);
  protected readonly error = computed(() => {
    const draft = this.draft();
    return draft === null ? null : gameConfigError(draft);
  });
  protected readonly changed = computed(() => {
    const draft = this.draft();
    const saved = this.saved.value()?.config;
    return draft !== null && saved !== undefined && JSON.stringify(draft) !== JSON.stringify(saved);
  });
  protected readonly startsSeason = computed(() => {
    const draft = this.draft();
    const sprint = this.saved.value()?.current.find((settings) => settings.mode === 'sprint');
    return draft !== null && sprint !== undefined && this.error() === null
      ? !sameSettings(resolveMode(draft, 'sprint'), sprint.settings)
      : false;
  });

  protected readonly tabs = TABS;
  protected readonly groups = GROUPS;
  protected readonly savedLine = savedLine;
  protected readonly errorText = errorMessage;
  protected readonly loading = spinner();
  protected readonly styles = {
    groups: css({ display: 'flex', flexDir: 'column', gap: 'section' }),
    group: css({ display: 'flex', flexDir: 'column' }),
    heading: css({ textStyle: 'heading.sub' }),
    footer: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    actions: css({ display: 'flex', flexWrap: 'wrap', gap: 'stack' }),
    muted: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    error: css({ textStyle: 'body.default', color: 'status.error' }),
  };

  protected generalValue(config: GameConfig, field: SettingField): unknown {
    return settingValue(config.general, field.key);
  }

  protected isOverridden(config: GameConfig, mode: GameMode, field: SettingField): boolean {
    return config.modes[mode][field.key] !== undefined;
  }

  protected shownValue(config: GameConfig, mode: GameMode, field: SettingField): unknown {
    return settingValue(resolveMode(config, mode), field.key);
  }

  protected setGeneral(field: SettingField, value: unknown): void {
    this.update((config) => ({
      ...config,
      general: withSetting(config.general, field.key, value),
    }));
  }

  protected setOverride(mode: GameMode, field: SettingField, value: unknown): void {
    this.update((config) => ({
      ...config,
      modes: { ...config.modes, [mode]: { ...config.modes[mode], [field.key]: value } },
    }));
  }

  // On: starts from the general value. Off: follows it again (undefined is no override).
  protected toggleOverride(mode: GameMode, field: SettingField, on: boolean): void {
    const config = this.draft();
    if (config === null) return;
    this.setOverride(mode, field, on ? settingValue(config.general, field.key) : undefined);
  }

  protected reset(): void {
    this.draft.set(this.saved.value()?.config ?? null);
  }

  protected async save(config: GameConfig): Promise<void> {
    this.saving.set(true);
    try {
      this.saved.set(await this.api.saveGameConfig(config));
      this.toasts.success('Game settings saved. New games play with them.');
    } catch (error: unknown) {
      this.toasts.error(`The settings weren't saved. ${errorMessage(error)}`);
    } finally {
      this.saving.set(false);
    }
  }

  private update(change: (config: GameConfig) => GameConfig): void {
    this.draft.update((config) => (config === null ? null : change(config)));
  }
}
