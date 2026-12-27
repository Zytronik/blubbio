import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  LOBBY_MODES,
  type LobbyMode,
  ROOM_LIMITS,
  type Room,
  type RoomSettings as Settings,
  defaultRoomSettings,
  roomSettingsError,
} from '@blubbio/shared';
import { css } from 'styled-system/css';
import { ruleWithMessage } from '../../../../core/forms/validators';
import { lobbyModeName } from '../../../../core/game/mode-names';
import { keyed, whilePending } from '../../../../core/pending/pending';
import { RoomsStore } from '../../../../core/rooms/rooms.store';
import { type ToggleOption, ToggleGroup } from '../../../../features/toggle-group/toggle-group';
import { CheckboxField } from '../../../../ui/checkbox-field/checkbox-field';
import { FormButton } from '../../../../ui/form-button/form-button';
import { FieldControl, FormField } from '../../../../ui/form-field/form-field';
import { StepperField } from '../../ui/stepper-field/stepper-field';

const GOALS: Readonly<Record<LobbyMode, string>> = {
  standard: 'Clears send garbage to your opponent.',
  sprint: 'The first to clear the target wins.',
  highscore: 'The most points when time runs out wins.',
  survival: 'The last one standing wins.',
};

const spread = css.raw({
  display: 'flex',
  alignItems: 'baseline',
  justifyContent: 'space-between',
  gap: '16',
});

type Changes = { readonly [K in keyof Settings]?: Settings[K] | undefined };

@Component({
  selector: 'app-room-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CheckboxField,
    FieldControl,
    FormButton,
    FormField,
    ReactiveFormsModule,
    StepperField,
    ToggleGroup,
  ],
  host: { '[class]': 'styles.root' },
  template: `
    @let settings = room().settings;
    <h2 id="room-settings" [class]="styles.heading">Settings</h2>
    @if (canManage()) {
      <app-toggle-group
        labelledBy="room-settings"
        [options]="modes()"
        [pending]="changingMode()"
        (toggled)="changeMode($event)"
      />
      <p [class]="styles.goal">{{ goal() }}</p>
      <form [class]="styles.name" (submit)="$event.preventDefault(); saveName()">
        <app-form-field label="Room name" [pending]="onTheirWay().name !== undefined">
          <input
            appFieldControl
            [formControl]="name"
            [maxlength]="limits.name.max"
            autocomplete="off"
            (change)="saveName()"
            (keydown.escape)="dropName()"
          />
        </app-form-field>
      </form>
      <div>
        <app-stepper-field
          label="First to"
          [min]="limits.firstTo.min"
          [max]="limits.firstTo.max"
          [pending]="onTheirWay().firstTo !== undefined"
          [value]="settings.firstTo"
          (stepped)="update('firstTo', $event)"
        />
        <app-stepper-field
          label="Room size"
          [min]="smallestSize()"
          [max]="limits.players.max"
          [pending]="onTheirWay().maxPlayers !== undefined"
          [value]="settings.maxPlayers"
          (stepped)="update('maxPlayers', $event)"
        />
        <app-checkbox-field
          label="Private room"
          hint="Join by code or link only."
          [checked]="settings.isPrivate"
          [pending]="onTheirWay().isPrivate !== undefined"
          (checkedChange)="update('isPrivate', $event)"
        />
      </div>
      <button type="button" appButton tone="secondary" [block]="true" (click)="gameOpened.emit()">
        Game settings
      </button>
    } @else {
      <dl [class]="styles.facts">
        <div [class]="styles.fact">
          <dt>Game</dt>
          <dd [class]="styles.value">{{ modeName() }}</dd>
        </div>
        <div [class]="styles.fact">
          <dt>First to</dt>
          <dd [class]="styles.value">{{ settings.firstTo }}</dd>
        </div>
        <div [class]="styles.fact">
          <dt>Room size</dt>
          <dd [class]="styles.value">{{ settings.maxPlayers }}</dd>
        </div>
        <div [class]="styles.fact">
          <dt>Private room</dt>
          <dd [class]="styles.value">{{ settings.isPrivate ? 'Yes' : 'No' }}</dd>
        </div>
      </dl>
      <p [class]="styles.goal">{{ goal() }} Only the host can change the settings.</p>
    }
  `,
})
export class RoomSettings {
  readonly room = input.required<Room>();
  readonly canManage = input.required<boolean>();
  readonly gameOpened = output();

  private readonly rooms = inject(RoomsStore);
  protected readonly limits = ROOM_LIMITS;
  protected readonly onTheirWay = signal<Changes>({});
  protected readonly changingMode = signal<LobbyMode | null>(null);
  private readonly mode = computed(() => this.room().game.mode);
  protected readonly modeName = computed(() => lobbyModeName(this.mode()));
  protected readonly smallestSize = computed(() =>
    Math.max(ROOM_LIMITS.players.min, this.room().players.length),
  );
  protected readonly goal = computed(() => GOALS[this.mode()]);
  protected readonly modes = computed((): ToggleOption<LobbyMode>[] =>
    LOBBY_MODES.map((id) => ({
      id,
      label: lobbyModeName(id),
      on: id === this.mode(),
      disabled: false,
    })),
  );
  protected readonly name = new FormControl('', {
    nonNullable: true,
    validators: ruleWithMessage<string>((name) =>
      roomSettingsError({ ...defaultRoomSettings(name), name }),
    ),
  });

  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', stageGap: { base: 16, _wide: 12 } }),
    heading: css({ textStyle: 'galaxy.section' }),
    goal: css({ textStyle: 'galaxy.detail', layerStyle: 'muted' }),
    name: css({ display: 'flex', flexDir: 'column' }),
    facts: css({ display: 'flex', flexDir: 'column' }),
    fact: css(spread, {
      py: '12',
      textStyle: 'galaxy.label',
      borderBlockEndWidth: 'thin',
      borderBlockEndStyle: 'solid',
      borderBlockEndColor: 'border.subtle',
    }),
    value: css({ textStyle: 'galaxy.row' }),
  };

  constructor() {
    effect(() => {
      const { name } = this.room().settings;
      if (!this.name.dirty) this.name.setValue(name);
    });
  }

  protected update<K extends keyof Settings>(key: K, value: Settings[K]): Promise<boolean> {
    const mark = (on: boolean): void =>
      this.onTheirWay.update((sent) => {
        if (on) return { ...sent, [key]: value };
        return sent[key] === value ? { ...sent, [key]: undefined } : sent;
      });
    return whilePending(mark, () => this.rooms.updateSettings({ [key]: value }));
  }

  protected changeMode(mode: LobbyMode): Promise<boolean> {
    return whilePending(keyed(this.changingMode, mode), () => this.rooms.changeMode(mode));
  }

  protected async saveName(): Promise<void> {
    const name = this.name.value.trim();
    this.name.markAsTouched();
    if (this.name.invalid || name === this.onTheirWay().name) return;
    if (name === this.room().settings.name || !(await this.update('name', name))) this.dropName();
    else this.name.markAsPristine();
  }

  protected dropName(): void {
    this.name.reset(this.room().settings.name);
  }
}
