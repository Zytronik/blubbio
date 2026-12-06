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
  SOLO_MODES,
  type GameMode,
  type ModeSettings,
  type SettingEntry,
  type SettingField,
  type Variant,
  defaultVariant,
  gameSettingsError,
  isOneOf,
  isVariantOf,
  sameSettings,
  settingEntry,
  usesSetting,
  withGlobalSettings,
  withSetting,
} from '@blubbio/shared';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { FormButton } from '../../ui/form-button/form-button';
import { Screen } from '../../ui/screen/screen';
import { type Tab, Tabs } from '../../ui/tabs/tabs';
import { AdminApiService } from '../../core/admin/admin-api.service';
import { errorMessage } from '../../core/api/error-message';
import { GAME_MODE_NAMES, boardName, variantTabs } from '../../core/game/mode-names';
import { type SettingGroupFields, settingGroups } from '../../core/game/setting-groups';
import { ToastStore } from '../../core/toasts/toast.store';
import { SettingEditor } from '../../features/setting-editor/setting-editor';

// By `key(mode, variant)`, and GLOBAL
type Drafts = Readonly<Record<string, GameSettings>>;

const GLOBAL = 'global';
// Ranked's settings hold the global ones the page starts from: every variant has the same.
const GLOBAL_SOURCE = { mode: 'versus', variant: 'ranked' } as const;

const TABS: Tab[] = [
  { id: GLOBAL, label: 'Global' },
  { id: 'versus', label: 'Ranked' },
  ...SOLO_MODES.map((mode) => ({ id: mode, label: GAME_MODE_NAMES[mode] })),
];

const SOLO_SEASONS = new Intl.ListFormat('en').format(
  SOLO_MODES.map((mode) => GAME_MODE_NAMES[mode]),
);

function key(mode: GameMode, variant: Variant): string {
  return `${mode}:${variant}`;
}

// The global settings, or what a mode plays with of its own; lobby-only and fixed ones never
// show and keep their defaults.
function groupsOf(mode: GameMode | null): SettingGroupFields[] {
  return settingGroups((field) =>
    mode === null ? field.scope === 'global' : field.scope === 'mode' && usesSetting(field, mode),
  );
}

const DATE = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' });

function savedLine({ since, savedBy }: ModeSettings): string {
  const when = DATE.format(new Date(since));
  return savedBy === null ? `In use since ${when}.` : `Saved ${when} by ${savedBy}.`;
}

function draftsOf(saved: readonly ModeSettings[]): Drafts {
  const source = saved.find(({ mode, variant }) => key(mode, variant) === sourceKey());
  return Object.fromEntries([
    ...saved.map(({ mode, variant, settings }) => [key(mode, variant), settings]),
    ...(source ? [[GLOBAL, source.settings]] : []),
  ]);
}

function sourceKey(): string {
  return key(GLOBAL_SOURCE.mode, GLOBAL_SOURCE.variant);
}

// The first setting a variant couldn't play with these global settings
function globalError(global: GameSettings, saved: readonly ModeSettings[]): string | null {
  for (const { mode, variant, settings } of saved) {
    const error = gameSettingsError(withGlobalSettings(settings, global), mode);
    if (error !== null) return `${boardName(mode, variant)}: ${error}`;
  }
  return null;
}

// The settings every mode shares, then each mode's and variant's own. A solo save that changes
// them starts a new leaderboard.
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
        @if (variantTabs().length > 1) {
          <app-tabs label="Variant" [tabs]="variantTabs()" [(selected)]="variantTab" />
        }
        @if (draft(); as draft) {
          <div role="tabpanel" [attr.aria-labelledby]="'tab-' + panelOf()" [class]="styles.groups">
            @for (group of groups(); track group.name) {
              <section [class]="styles.group" [attr.aria-label]="group.name">
                <h2 [class]="styles.heading">{{ group.name }}</h2>
                @for (field of group.fields; track field.key) {
                  <app-setting-editor
                    [field]="field"
                    [entry]="entryOf(draft, field)"
                    (changed)="set(field, $event)"
                  />
                }
              </section>
            }
          </div>
        }
        <div [class]="styles.footer">
          @if (seasonWarning(); as warning) {
            <p [class]="styles.warning">{{ warning }}</p>
          }
          @if (error(); as error) {
            <p [class]="styles.error" role="alert">{{ error }}</p>
          }
          <div [class]="styles.actions">
            <button
              type="button"
              appButton
              [pending]="saving()"
              [disabled]="error() !== null || !changed()"
              (click)="save()"
            >
              Save {{ name() }}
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
  protected readonly tab = signal<string>(GLOBAL);
  protected readonly isGlobal = computed(() => this.tab() === GLOBAL);
  protected readonly mode = computed(
    (): GameMode =>
      [GLOBAL_SOURCE.mode, ...SOLO_MODES].find((mode) => mode === this.tab()) ?? GLOBAL_SOURCE.mode,
  );
  protected readonly variantTabs = computed(() => variantTabs(this.mode()));
  // Each mode opens on its first variant.
  protected readonly variantTab = linkedSignal<string>(() => defaultVariant(this.mode()));
  protected readonly variant = computed((): Variant => {
    const chosen = this.variantTab();
    return isVariantOf(this.mode(), chosen) ? chosen : defaultVariant(this.mode());
  });
  protected readonly panelOf = computed(() => {
    if (this.isGlobal()) return GLOBAL;
    return this.variantTabs().length > 1 ? this.variant() : this.mode();
  });
  protected readonly name = computed(() => {
    if (this.isGlobal()) return GLOBAL;
    if (this.mode() === GLOBAL_SOURCE.mode) return GLOBAL_SOURCE.variant;
    return boardName(this.mode(), this.variant()).toLowerCase();
  });
  protected readonly seasonWarning = computed((): string | null => {
    if (this.isGlobal()) {
      return `Saving a change starts a new season in ${SOLO_SEASONS}: their leaderboards start empty.`;
    }
    if (!isOneOf(SOLO_MODES, this.mode())) return null;
    return `Saving a change starts a new ${GAME_MODE_NAMES[this.mode()]} season: its leaderboard starts empty.`;
  });
  private readonly draftKey = computed(() =>
    this.isGlobal() ? GLOBAL : key(this.mode(), this.variant()),
  );
  protected readonly current = computed(
    () =>
      this.saved
        .value()
        ?.find(({ mode, variant }) => mode === this.mode() && variant === this.variant()) ?? null,
  );
  protected readonly draft = computed(() => this.drafts()?.[this.draftKey()] ?? null);
  protected readonly saving = signal(false);
  protected readonly error = computed(() => {
    const draft = this.draft();
    if (!draft) return null;
    if (this.isGlobal()) return globalError(draft, this.saved.value() ?? []);
    return gameSettingsError(draft, this.mode());
  });
  protected readonly changed = computed(() => {
    const draft = this.draft();
    const current = this.current()?.settings;
    if (!draft || !current) return false;
    return !sameSettings(this.isGlobal() ? withGlobalSettings(current, draft) : draft, current);
  });

  protected readonly tabs = TABS;
  protected readonly groups = computed(() => groupsOf(this.isGlobal() ? null : this.mode()));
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
    warning: css({ textStyle: 'body.default', color: 'status.warning' }),
  };

  protected entryOf(settings: GameSettings, field: SettingField): SettingEntry {
    return settingEntry(settings, field);
  }

  protected set(field: SettingField, value: unknown): void {
    const draft = this.draft();
    if (draft) this.replaceDraft(this.draftKey(), withSetting(draft, field.key, value));
  }

  protected reset(): void {
    const current = this.current();
    if (current) this.replaceDraft(this.draftKey(), current.settings);
  }

  protected async save(): Promise<void> {
    if (this.isGlobal()) {
      await this.saveGlobal();
      return;
    }
    const mode = this.mode();
    const variant = this.variant();
    const settings = this.draft();
    if (!settings) return;
    this.saving.set(true);
    try {
      const version = await this.api.saveGameSettings(mode, variant, { settings });
      // Setting the saved list resets the drafts: the others' unsaved changes stay.
      const drafts = this.drafts();
      this.saved.update((saved) =>
        saved?.map((current) =>
          current.mode === mode && current.variant === variant ? version : current,
        ),
      );
      if (drafts) this.drafts.set({ ...drafts, [key(mode, variant)]: version.settings });
      this.toasts.success(`${boardName(mode, variant)} settings saved. New games play with them.`);
    } catch (error: unknown) {
      this.toasts.error(`The settings weren't saved. ${errorMessage(error)}`);
    } finally {
      this.saving.set(false);
    }
  }

  // Every variant's draft takes the saved global settings; their own changes stay.
  private async saveGlobal(): Promise<void> {
    const global = this.draft();
    if (!global) return;
    this.saving.set(true);
    try {
      const saved = await this.api.saveGlobalSettings({ settings: global });
      const drafts = this.drafts();
      this.saved.set(saved);
      if (drafts) {
        const merged = Object.entries(drafts).map(([at, draft]) => [
          at,
          withGlobalSettings(draft, global),
        ]);
        this.drafts.set(Object.fromEntries(merged));
      }
      this.toasts.success('Global settings saved. New games play with them.');
    } catch (error: unknown) {
      this.toasts.error(`The settings weren't saved. ${errorMessage(error)}`);
    } finally {
      this.saving.set(false);
    }
  }

  private replaceDraft(at: string, settings: GameSettings): void {
    this.drafts.update((drafts) => (drafts ? { ...drafts, [at]: settings } : null));
  }
}
