import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  resource,
  signal,
} from '@angular/core';
import type { GameSettings } from '@blubbio/game';
import {
  GAME_MODES,
  SETTING_FIELDS,
  SETTING_GROUPS,
  type GameMode,
  type ModeSettings,
  type SettingField,
  gameSettingsError,
  sameSettings,
  settingValue,
  usesSetting,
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

type Drafts = Readonly<Record<GameMode, GameSettings>>;

const TABS: Tab[] = GAME_MODES.map((mode) => ({ id: mode, label: GAME_MODE_NAMES[mode] }));

// What each mode plays with: the other settings keep their values unseen.
function groupsOf(mode: GameMode): { name: string; fields: SettingField[] }[] {
  return SETTING_GROUPS.map((group) => ({
    name: group,
    fields: SETTING_FIELDS.filter((field) => field.group === group && usesSetting(field, mode)),
  })).filter((group) => group.fields.length > 0);
}

const DATE = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' });

function savedLine({ since, savedBy }: ModeSettings): string {
  const when = DATE.format(new Date(since));
  return savedBy === null ? `In use since ${when}.` : `Saved ${when} by ${savedBy}.`;
}

function draftsOf(saved: readonly ModeSettings[]): Drafts | null {
  const sprint = saved.find((version) => version.mode === 'sprint');
  const versus = saved.find((version) => version.mode === 'versus');
  return sprint && versus ? { sprint: sprint.settings, versus: versus.settings } : null;
}

// Every setting each mode plays with. A sprint save that changes them starts a new sprint
// leaderboard.
@Component({
  selector: 'app-admin-settings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, Tabs, SettingEditor, FormButton],
  template: `
    <app-screen title="Game settings" back="/admin">
      @if (saved.isLoading() && !drafts()) {
        <span [class]="loading" role="status" aria-label="Loading the settings"></span>
      } @else if (saved.error(); as error) {
        <p [class]="styles.muted">{{ errorText(error) }}</p>
      } @else if (drafts(); as drafts) {
        <app-tabs label="Settings of" [tabs]="tabs" [(selected)]="tab" />
        <div role="tabpanel" [attr.aria-labelledby]="'tab-' + mode()" [class]="styles.groups">
          @for (group of groups(); track group.name) {
            <section [class]="styles.group" [attr.aria-label]="group.name">
              <h2 [class]="styles.heading">{{ group.name }}</h2>
              @for (field of group.fields; track field.key) {
                <app-setting-editor
                  [field]="field"
                  [value]="valueOf(drafts[mode()], field)"
                  (changed)="set(field, $event)"
                />
              }
            </section>
          }
        </div>
        <div [class]="styles.footer">
          @if (error(); as error) {
            <p [class]="styles.error" role="alert">{{ error }}</p>
          } @else if (mode() === 'sprint' && changed()) {
            <p [class]="styles.muted">Saving starts a new sprint leaderboard.</p>
          }
          <div [class]="styles.actions">
            <button
              type="button"
              appButton
              [pending]="saving()"
              [disabled]="error() !== null || !changed()"
              (click)="save(mode(), drafts[mode()])"
            >
              Save {{ modeName() }}
            </button>
            <button type="button" appButton tone="ghost" [disabled]="!changed()" (click)="reset()">
              Undo changes
            </button>
          </div>
          @if (current(); as current) {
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

  protected readonly saved = resource({ loader: () => this.api.gameSettings() });
  protected readonly drafts = linkedSignal<Drafts | null>(() => {
    const saved = this.saved.value();
    return saved ? draftsOf(saved) : null;
  });
  protected readonly tab = signal<string>('sprint');
  protected readonly mode = computed((): GameMode =>
    this.tab() === 'versus' ? 'versus' : 'sprint',
  );
  protected readonly modeName = computed(() => GAME_MODE_NAMES[this.mode()].toLowerCase());
  protected readonly current = computed(
    () => this.saved.value()?.find((version) => version.mode === this.mode()) ?? null,
  );
  protected readonly saving = signal(false);
  protected readonly error = computed(() => {
    const draft = this.drafts()?.[this.mode()];
    return draft ? gameSettingsError(draft, this.mode()) : null;
  });
  protected readonly changed = computed(() => {
    const draft = this.drafts()?.[this.mode()];
    const current = this.current();
    return draft !== undefined && current !== null && !sameSettings(draft, current.settings);
  });

  protected readonly tabs = TABS;
  protected readonly groups = computed(() => groupsOf(this.mode()));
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

  protected valueOf(settings: GameSettings, field: SettingField): unknown {
    return settingValue(settings, field.key);
  }

  protected set(field: SettingField, value: unknown): void {
    const mode = this.mode();
    this.drafts.update((drafts) =>
      drafts ? { ...drafts, [mode]: withSetting(drafts[mode], field.key, value) } : null,
    );
  }

  protected reset(): void {
    const current = this.current();
    if (current) this.replaceDraft(current.mode, current.settings);
  }

  protected async save(mode: GameMode, settings: GameSettings): Promise<void> {
    this.saving.set(true);
    try {
      const version = await this.api.saveGameSettings(mode, { settings });
      // Setting the saved list resets the drafts: the other mode's unsaved changes stay.
      const drafts = this.drafts();
      this.saved.update((saved) =>
        saved?.map((current) => (current.mode === mode ? version : current)),
      );
      if (drafts) this.drafts.set({ ...drafts, [mode]: version.settings });
      this.toasts.success(`${GAME_MODE_NAMES[mode]} settings saved. New games play with them.`);
    } catch (error: unknown) {
      this.toasts.error(`The settings weren't saved. ${errorMessage(error)}`);
    } finally {
      this.saving.set(false);
    }
  }

  private replaceDraft(mode: GameMode, settings: GameSettings): void {
    this.drafts.update((drafts) => (drafts ? { ...drafts, [mode]: settings } : null));
  }
}
