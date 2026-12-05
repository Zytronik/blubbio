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
  MODE_VARIANTS,
  SETTING_FIELDS,
  SETTING_GROUPS,
  SOLO_MODES,
  type GameMode,
  type ModeSettings,
  type SettingField,
  type Variant,
  defaultVariant,
  gameSettingsError,
  isOneOf,
  isVariantOf,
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
import { GAME_MODE_NAMES, VARIANT_NAMES } from '../../core/game/mode-names';
import { ToastStore } from '../../core/toasts/toast.store';
import { SettingEditor } from './setting-editor/setting-editor';

// By `key(mode, variant)`
type Drafts = Readonly<Record<string, GameSettings>>;

const TABS: Tab[] = GAME_MODES.map((mode) => ({ id: mode, label: GAME_MODE_NAMES[mode] }));

function key(mode: GameMode, variant: Variant): string {
  return `${mode}:${variant}`;
}

function variantTabs(mode: GameMode): Tab[] {
  return MODE_VARIANTS[mode].map((id) => ({ id, label: VARIANT_NAMES[id] }));
}

// "Highscore rising", or the mode alone when it has one variant
function nameOf(mode: GameMode, variant: Variant): string {
  const name = GAME_MODE_NAMES[mode];
  return MODE_VARIANTS[mode].length > 1 ? `${name} ${VARIANT_NAMES[variant].toLowerCase()}` : name;
}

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

function draftsOf(saved: readonly ModeSettings[]): Drafts {
  return Object.fromEntries(
    saved.map(({ mode, variant, settings }) => [key(mode, variant), settings]),
  );
}

// Every setting each mode and variant plays with. A solo save that changes them starts a new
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
                    [value]="valueOf(draft, field)"
                    (changed)="set(field, $event)"
                  />
                }
              </section>
            }
          </div>
        }
        <div [class]="styles.footer">
          @if (error(); as error) {
            <p [class]="styles.error" role="alert">{{ error }}</p>
          } @else if (isSolo() && changed()) {
            <p [class]="styles.muted">Saving starts a new {{ name() }} leaderboard.</p>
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
  protected readonly tab = signal<string>('sprint');
  protected readonly mode = computed(
    (): GameMode => GAME_MODES.find((mode) => mode === this.tab()) ?? 'sprint',
  );
  protected readonly variantTabs = computed(() => variantTabs(this.mode()));
  // Each mode opens on its first variant.
  protected readonly variantTab = linkedSignal<string>(() => defaultVariant(this.mode()));
  protected readonly variant = computed((): Variant => {
    const chosen = this.variantTab();
    return isVariantOf(this.mode(), chosen) ? chosen : defaultVariant(this.mode());
  });
  protected readonly panelOf = computed(() =>
    this.variantTabs().length > 1 ? this.variant() : this.mode(),
  );
  protected readonly name = computed(() => nameOf(this.mode(), this.variant()).toLowerCase());
  protected readonly isSolo = computed(() => isOneOf(SOLO_MODES, this.mode()));
  protected readonly current = computed(
    () =>
      this.saved
        .value()
        ?.find(({ mode, variant }) => mode === this.mode() && variant === this.variant()) ?? null,
  );
  protected readonly draft = computed(
    () => this.drafts()?.[key(this.mode(), this.variant())] ?? null,
  );
  protected readonly saving = signal(false);
  protected readonly error = computed(() => {
    const draft = this.draft();
    return draft ? gameSettingsError(draft, this.mode()) : null;
  });
  protected readonly changed = computed(() => {
    const draft = this.draft();
    const current = this.current();
    return draft !== null && current !== null && !sameSettings(draft, current.settings);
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
    const draft = this.draft();
    if (draft) this.replaceDraft(this.mode(), this.variant(), withSetting(draft, field.key, value));
  }

  protected reset(): void {
    const current = this.current();
    if (current) this.replaceDraft(current.mode, current.variant, current.settings);
  }

  protected async save(): Promise<void> {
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
      this.toasts.success(`${nameOf(mode, variant)} settings saved. New games play with them.`);
    } catch (error: unknown) {
      this.toasts.error(`The settings weren't saved. ${errorMessage(error)}`);
    } finally {
      this.saving.set(false);
    }
  }

  private replaceDraft(mode: GameMode, variant: Variant, settings: GameSettings): void {
    this.drafts.update((drafts) => (drafts ? { ...drafts, [key(mode, variant)]: settings } : null));
  }
}
