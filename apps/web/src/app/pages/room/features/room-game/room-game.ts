import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import type { GameSettings } from '@blubbio/game';
import {
  LOBBY_MODES,
  type LobbyMode,
  type RoomGame as Game,
  type SettingEntry,
  type SettingField,
  lobbyGameMode,
  roomGameError,
  sameSettings,
  settingEntry,
  usesSetting,
  withSetting,
} from '@blubbio/shared';
import { css } from 'styled-system/css';
import { SettingEditor } from '../../../../features/setting-editor/setting-editor';
import { type ToggleOption, ToggleGroup } from '../../../../features/toggle-group/toggle-group';
import { FormButton } from '../../../../ui/form-button/form-button';
import { settingGroups } from '../../../../core/game/setting-groups';

const MODES: Readonly<Record<LobbyMode, { label: string; line: string }>> = {
  standard: {
    label: 'Versus',
    line: "Clears send garbage to your opponent. Starts from ranked's settings.",
  },
  sprint: { label: 'Sprint', line: 'The same bubbles, no garbage: the first to the target wins.' },
  highscore: {
    label: 'Highscore',
    line: 'The same bubbles, no garbage: the most points when time runs out wins.',
  },
  survival: {
    label: 'Survival',
    line: 'The same bubbles, no garbage: the last one standing wins.',
  },
};

// What a room plays: the mode, then every setting of it the host may change. A race sends no
// garbage, so its attack table doesn't show.
@Component({
  selector: 'app-room-game',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ToggleGroup, SettingEditor, FormButton],
  host: { '[class]': 'styles.root' },
  template: `
    <h3 id="room-mode" [class]="styles.heading">Game mode</h3>
    <app-toggle-group
      labelledBy="room-mode"
      [options]="modes()"
      (toggled)="modeChanged.emit($event)"
    />
    <p [class]="styles.muted">{{ line() }}</p>
    @if (canManage()) {
      <details [class]="styles.details">
        <summary [class]="styles.summary">Game settings</summary>
        <div [class]="styles.groups">
          @for (group of groups(); track group.name) {
            <section [class]="styles.group" [attr.aria-label]="group.name">
              <h4 [class]="styles.heading">{{ group.name }}</h4>
              @for (field of group.fields; track field.key) {
                <app-setting-editor
                  [field]="field"
                  [entry]="entryOf(draft(), field)"
                  (changed)="set(field, $event)"
                />
              }
            </section>
          }
          @if (error(); as error) {
            <p [class]="styles.error" role="alert">{{ error }}</p>
          }
          <div [class]="styles.actions">
            <button
              type="button"
              appButton
              [disabled]="error() !== null || !changed()"
              (click)="saved.emit({ mode: game().mode, settings: draft() })"
            >
              Use these settings
            </button>
            <button
              type="button"
              appButton
              tone="ghost"
              [disabled]="!changed()"
              (click)="draft.set(game().settings)"
            >
              Undo changes
            </button>
          </div>
        </div>
      </details>
    }
  `,
})
export class RoomGame {
  readonly game = input.required<Game>();
  readonly canManage = input.required<boolean>();
  readonly modeChanged = output<LobbyMode>();
  readonly saved = output<Game>();

  protected readonly draft = linkedSignal<GameSettings>(() => this.game().settings);
  protected readonly modes = computed((): ToggleOption<LobbyMode>[] =>
    LOBBY_MODES.map((mode) => ({
      id: mode,
      label: MODES[mode].label,
      on: mode === this.game().mode,
      disabled: !this.canManage(),
    })),
  );
  protected readonly line = computed(() => MODES[this.game().mode].line);
  protected readonly groups = computed(() => {
    const { mode } = this.game();
    const gameMode = lobbyGameMode(mode);
    return settingGroups(
      (field) =>
        field.scope !== 'fixed' &&
        usesSetting(field, gameMode) &&
        (mode === 'standard' || field.key !== 'attack'),
    );
  });
  protected readonly error = computed(() =>
    roomGameError({ mode: this.game().mode, settings: this.draft() }),
  );
  protected readonly changed = computed(() => !sameSettings(this.draft(), this.game().settings));
  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    heading: css({ textStyle: 'heading.sub' }),
    muted: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    details: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    summary: css({ textStyle: 'body.label', cursor: 'pointer' }),
    groups: css({ display: 'flex', flexDir: 'column', gap: 'section', paddingBlockStart: 'stack' }),
    group: css({ display: 'flex', flexDir: 'column' }),
    error: css({ textStyle: 'body.default', color: 'status.error' }),
    actions: css({ display: 'flex', flexWrap: 'wrap', gap: 'stack' }),
  };

  protected entryOf(settings: GameSettings, field: SettingField): SettingEntry {
    return settingEntry(settings, field);
  }

  protected set(field: SettingField, value: unknown): void {
    this.draft.update((draft) => withSetting(draft, field.key, value));
  }
}
