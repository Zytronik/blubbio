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
  type Variant,
  defaultVariant,
  gameSettingsError,
  isOneOf,
  isVariantOf,
  sameSettings,
  usesSetting,
  withGlobalEverywhere,
  withGlobalSettings,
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
import { SettingsForm } from '../../features/settings-form/settings-form';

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

// What a tab edits: the settings every variant shares, or what one variant plays with of its
// own. Lobby-only and fixed settings never show and keep their defaults.
interface Panel {
  kind: 'global' | 'variant';
  // Its tab, and its draft's key
  tab: string;
  draftKey: string;
  name: string;
  groups: SettingGroupFields[];
  seasonWarning: string | null;
  savedText: string;
  // The saved version the draft starts from and is compared with
  source: { mode: GameMode; variant: Variant };
  error: (draft: GameSettings, saved: readonly ModeSettings[]) => string | null;
  // The source's settings once the draft is saved
  saved: (draft: GameSettings, current: GameSettings) => GameSettings;
}

const GLOBAL_PANEL: Panel = {
  kind: 'global',
  tab: GLOBAL,
  draftKey: GLOBAL,
  name: GLOBAL,
  groups: settingGroups((field) => field.scope === 'global'),
  seasonWarning: `Saving a change starts a new season in ${SOLO_SEASONS}: their leaderboards start empty.`,
  savedText: 'Global settings saved. New games play with them.',
  source: GLOBAL_SOURCE,
  error: (draft, saved) => {
    const merged = withGlobalEverywhere(draft, saved);
    if (merged.ok) return null;
    const { mode, variant } = merged.variant;
    return `${boardName(mode, variant)}: ${merged.error}`;
  },
  saved: (draft, current) => withGlobalSettings(current, draft),
};

function variantPanel(mode: GameMode, variant: Variant): Panel {
  return {
    kind: 'variant',
    tab: variantTabs(mode).length > 1 ? variant : mode,
    draftKey: key(mode, variant),
    name:
      mode === GLOBAL_SOURCE.mode ? GLOBAL_SOURCE.variant : boardName(mode, variant).toLowerCase(),
    groups: settingGroups((field) => field.scope === 'mode' && usesSetting(field, mode)),
    seasonWarning: isOneOf(SOLO_MODES, mode)
      ? `Saving a change starts a new ${GAME_MODE_NAMES[mode]} season: its leaderboard starts empty.`
      : null,
    savedText: `${boardName(mode, variant)} settings saved. New games play with them.`,
    source: { mode, variant },
    error: (draft) => gameSettingsError(draft, mode),
    saved: (draft) => draft,
  };
}

const DATE = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short' });

function savedLine({ since, savedBy }: ModeSettings): string {
  const when = DATE.format(new Date(since));
  return savedBy === null ? `In use since ${when}.` : `Saved ${when} by ${savedBy}.`;
}

function draftsOf(saved: readonly ModeSettings[]): Drafts {
  const source = saved.find(
    ({ mode, variant }) => mode === GLOBAL_SOURCE.mode && variant === GLOBAL_SOURCE.variant,
  );
  return Object.fromEntries([
    ...saved.map(({ mode, variant, settings }) => [key(mode, variant), settings]),
    ...(source ? [[GLOBAL, source.settings]] : []),
  ]);
}

// The settings every mode shares, then each mode's and variant's own. A solo save that changes
// them starts a new leaderboard.
@Component({
  selector: 'app-admin-settings-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, Tabs, SettingsForm, FormButton],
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
          <div role="tabpanel" [attr.aria-labelledby]="'tab-' + panel().tab">
            <app-settings-form
              [groups]="panel().groups"
              [settings]="draft"
              (settingsChange)="setDraft($event)"
            />
          </div>
        }
        <div [class]="styles.footer">
          @if (panel().seasonWarning; as warning) {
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
              Save {{ panel().name }}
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
  // Null on the global tab
  private readonly mode = computed(
    (): GameMode | null =>
      [GLOBAL_SOURCE.mode, ...SOLO_MODES].find((mode) => mode === this.tab()) ?? null,
  );
  protected readonly variantTabs = computed(() => {
    const mode = this.mode();
    return mode === null ? [] : variantTabs(mode);
  });
  // Each mode opens on its first variant.
  protected readonly variantTab = linkedSignal<string>(() => {
    const mode = this.mode();
    return mode === null ? '' : defaultVariant(mode);
  });
  protected readonly panel = computed((): Panel => {
    const mode = this.mode();
    if (mode === null) return GLOBAL_PANEL;
    const chosen = this.variantTab();
    return variantPanel(mode, isVariantOf(mode, chosen) ? chosen : defaultVariant(mode));
  });
  protected readonly current = computed(() => {
    const { mode, variant } = this.panel().source;
    return (
      this.saved.value()?.find((saved) => saved.mode === mode && saved.variant === variant) ?? null
    );
  });
  protected readonly draft = computed(() => this.drafts()?.[this.panel().draftKey] ?? null);
  protected readonly saving = signal(false);
  protected readonly error = computed(() => {
    const draft = this.draft();
    return draft && this.panel().error(draft, this.saved.value() ?? []);
  });
  protected readonly changed = computed(() => {
    const draft = this.draft();
    const current = this.current()?.settings;
    if (!draft || !current) return false;
    return !sameSettings(this.panel().saved(draft, current), current);
  });

  protected readonly tabs = TABS;
  protected readonly savedLine = savedLine;
  protected readonly errorText = errorMessage;
  protected readonly loading = spinner();
  protected readonly styles = {
    footer: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    actions: css({ display: 'flex', flexWrap: 'wrap', gap: 'stack' }),
    muted: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    error: css({ textStyle: 'body.default', color: 'status.error' }),
    warning: css({ textStyle: 'body.default', color: 'status.warning' }),
  };

  protected setDraft(settings: GameSettings): void {
    this.replaceDraft(this.panel().draftKey, settings);
  }

  protected reset(): void {
    const current = this.current();
    if (current) this.replaceDraft(this.panel().draftKey, current.settings);
  }

  protected async save(): Promise<void> {
    const panel = this.panel();
    const draft = this.draft();
    if (!draft) return;
    this.saving.set(true);
    try {
      if (panel.kind === 'global') await this.saveGlobal(draft);
      else await this.saveVariant(panel.source, draft);
      this.toasts.success(panel.savedText);
    } catch (error: unknown) {
      this.toasts.error(`The settings weren't saved. ${errorMessage(error)}`);
    } finally {
      this.saving.set(false);
    }
  }

  // Setting the saved list resets the drafts: the others' unsaved changes stay.
  private async saveVariant(
    { mode, variant }: Panel['source'],
    settings: GameSettings,
  ): Promise<void> {
    const version = await this.api.saveGameSettings(mode, variant, { settings });
    const drafts = this.drafts();
    this.saved.update((saved) =>
      saved?.map((current) =>
        current.mode === mode && current.variant === variant ? version : current,
      ),
    );
    if (drafts) this.drafts.set({ ...drafts, [key(mode, variant)]: version.settings });
  }

  // Every variant's draft takes the saved global settings; their own changes stay.
  private async saveGlobal(global: GameSettings): Promise<void> {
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
  }

  private replaceDraft(at: string, settings: GameSettings): void {
    this.drafts.update((drafts) => (drafts ? { ...drafts, [at]: settings } : null));
  }
}
