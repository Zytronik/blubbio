import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import type { RoomPlayer } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { keyed, whilePending } from '../../../../core/pending/pending';
import { RoomsStore } from '../../../../core/rooms/rooms.store';
import { FormButton } from '../../../../ui/form-button/form-button';

type Option = 'host' | 'kick';

@Component({
  selector: 'app-player-options',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton],
  host: { '[class]': 'styles.root' },
  template: `
    <p [class]="styles.text">A kicked player can't come back to this room.</p>
    <div [class]="styles.actions">
      @if (!host()) {
        <button
          type="button"
          appButton
          tone="secondary"
          [disabled]="asking() === 'kick'"
          [pending]="asking() === 'host'"
          (click)="choose('host')"
        >
          Make host
        </button>
      }
      <button
        type="button"
        appButton
        [disabled]="asking() === 'host'"
        [pending]="asking() === 'kick'"
        (click)="choose('kick')"
      >
        Kick
      </button>
    </div>
  `,
})
export class PlayerOptions {
  readonly player = input.required<RoomPlayer>();
  readonly host = input(false);
  readonly closed = output();

  private readonly rooms = inject(RoomsStore);
  protected readonly asking = signal<Option | null>(null);

  protected readonly styles = {
    root: css({ display: 'contents' }),
    text: css({ textStyle: 'galaxy.lead' }),
    actions: css({ display: 'flex', flexWrap: 'wrap', gap: '16' }),
  };

  protected async choose(option: Option): Promise<void> {
    const { id } = this.player();
    const done = await whilePending(keyed(this.asking, option), () =>
      option === 'host' ? this.rooms.makeHost(id) : this.rooms.kick(id),
    );
    if (done) this.closed.emit();
  }
}
