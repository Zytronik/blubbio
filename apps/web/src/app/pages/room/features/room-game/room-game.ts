import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import type { GameSettings } from '@blubbio/game';
import { type RoomGame as Game, roomGameError, roomSetting, sameSettings } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { settingGroups } from '../../../../core/game/setting-groups';
import { flag, whilePending } from '../../../../core/pending/pending';
import { RoomsStore } from '../../../../core/rooms/rooms.store';
import { SettingsForm } from '../../../../features/settings-form/settings-form';
import { FormButton } from '../../../../ui/form-button/form-button';

@Component({
  selector: 'app-room-game',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [SettingsForm, FormButton],
  host: { '[class]': 'styles.root' },
  template: `
    <app-settings-form [groups]="groups()" [(settings)]="draft" />
    <div [class]="styles.actions">
      <button
        type="button"
        appButton
        [disabled]="error() !== null || !changed()"
        [pending]="saving()"
        (click)="save()"
      >
        Use these settings
      </button>
      <button
        type="button"
        appButton
        tone="secondary"
        [disabled]="!changed() || saving()"
        (click)="undo()"
      >
        Undo changes
      </button>
      @if (error(); as error) {
        <p [class]="styles.error" role="alert">{{ error }}</p>
      }
    </div>
  `,
})
export class RoomGame {
  readonly game = input.required<Game>();
  readonly closed = output();

  private readonly rooms = inject(RoomsStore);
  protected readonly saving = signal(false);
  private readonly saved = computed(() => this.game().settings, { equal: sameSettings });
  protected readonly draft = linkedSignal<GameSettings>(this.saved);
  protected readonly groups = computed(() => {
    const { mode } = this.game();
    return settingGroups((field) => roomSetting(mode, field));
  });
  protected readonly error = computed(() =>
    roomGameError({ mode: this.game().mode, settings: this.draft() }),
  );
  protected readonly changed = computed(() => !sameSettings(this.draft(), this.saved()));

  protected readonly styles = {
    root: css({ display: 'contents' }),
    actions: css({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: '16',
      pos: 'sticky',
      insetBlockEnd: '-32',
      py: '16',
      bg: 'bg.surface',
    }),
    error: css({ textStyle: 'galaxy.label', color: 'status.error' }),
  };

  protected undo(): void {
    this.draft.set(this.saved());
  }

  protected async save(): Promise<void> {
    const game = { mode: this.game().mode, settings: this.draft() };
    if (await whilePending(flag(this.saving), () => this.rooms.updateGame(game))) {
      this.closed.emit();
    }
  }
}
