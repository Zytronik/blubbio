import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ROOM_LIMITS, type Room, canStartGame, seatedPlayers } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { AuthStore } from '../../../../core/auth/auth.store';
import { GOES_FIRST } from '../../../../core/galaxy/galaxy-page';
import { GAME_NOT_LOADED, GameLoader } from '../../../../core/game/game-loader';
import { PlayDevice } from '../../../../core/game/play-device';
import { flag, whilePending } from '../../../../core/pending/pending';
import { allowedInRoom } from '../../../../core/rooms/allowed-in-room';
import { GET_READY_FAILED, RoomsStore } from '../../../../core/rooms/rooms.store';
import { askForSystemNotifications } from '../../../../core/toasts/away-alert';
import { ToastStore } from '../../../../core/toasts/toast.store';
import { FormButton } from '../../../../ui/form-button/form-button';
import { PlayBlocked } from '../../../../ui/play-blocked/play-blocked';

@Component({
  selector: 'app-room-actions',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton, PlayBlocked],
  host: { '[class]': 'styles.root' },
  template: `
    @if (device.blocker(); as blocker) {
      <app-play-blocked [blocker]="blocker" [canWatch]="true" [class]="styles.blocked" />
    }
    <div #buttons [class]="styles.buttons">
      @if (mySeat(); as mine) {
        @if (device.canPlay()) {
          <button
            type="button"
            appButton
            [class]="styles.appearing"
            [tone]="mine.ready ? 'secondary' : 'primary'"
            [pending]="gettingReady()"
            (click)="ready(!mine.ready)"
          >
            {{ mine.ready ? 'Not ready' : 'Ready' }}
          </button>
        }
      }
      @if (mySeat() || device.canPlay()) {
        <button
          type="button"
          appButton
          tone="secondary"
          [disabled]="!mySeat() && !seatFree()"
          [pending]="switching()"
          (click)="play(!mySeat())"
        >
          {{ mySeat() ? 'Watch instead' : 'Take a seat' }}
        </button>
      }
      @if (canManage()) {
        <button
          type="button"
          appButton
          [tone]="canStart() ? 'primary' : 'secondary'"
          [disabled]="!canStart()"
          [pending]="starting()"
          (click)="start()"
        >
          Start game
        </button>
      }
    </div>
    <p [class]="styles.waiting">{{ waitingFor() }}</p>
  `,
})
export class RoomActions {
  readonly room = input.required<Room>();
  readonly canManage = input.required<boolean>();

  private readonly auth = inject(AuthStore);
  private readonly loader = inject(GameLoader);
  private readonly rooms = inject(RoomsStore);
  private readonly toasts = inject(ToastStore);
  protected readonly device = inject(PlayDevice);
  readonly buttons = viewChild.required<ElementRef<HTMLElement>>('buttons');

  private readonly seated = computed(() => seatedPlayers(this.room()));
  protected readonly seatFree = computed(() => this.seated().length < ROOM_LIMITS.seats);
  protected readonly mySeat = computed(() =>
    this.seated().find((player) => player.id === this.auth.user()?.id),
  );
  protected readonly canStart = allowedInRoom(canStartGame);
  protected readonly starting = signal(false);
  protected readonly gettingReady = signal(false);
  protected readonly switching = signal(false);
  protected readonly waitingFor = computed(() => {
    if (this.seatFree()) return 'Waiting for a second player.';
    if (!this.seated().every((player) => player.ready)) return 'Starts once both are ready.';
    return this.canManage() ? 'Both are ready.' : 'Waiting for the host to start.';
  });

  protected readonly styles = {
    root: css(GOES_FIRST, {
      display: 'flex',
      flexDir: 'column',
      alignItems: 'center',
      gap: '12',
      textAlign: 'center',
      stageW: { _wide: 810 },
      animationStyle: 'rise',
      after: 540,
    }),
    buttons: css({
      display: { base: 'flex', _empty: 'none' },
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: '16',
    }),
    blocked: css({ paddingBlockEnd: '8' }),
    appearing: css({ animationStyle: 'unfold' }),
    waiting: css({ textStyle: 'galaxy.label', layerStyle: 'muted' }),
  };

  protected async ready(ready: boolean): Promise<void> {
    if (ready) askForSystemNotifications();
    await whilePending(flag(this.gettingReady), async () => {
      if (ready) {
        try {
          await this.loader.load();
        } catch {
          this.toasts.error({ title: GET_READY_FAILED, text: GAME_NOT_LOADED });
          return;
        }
      }
      await this.rooms.ready(ready);
    });
  }

  protected play(playing: boolean): Promise<boolean> {
    return whilePending(flag(this.switching), () => this.rooms.play(playing));
  }

  protected start(): Promise<boolean> {
    return whilePending(flag(this.starting), () => this.rooms.start());
  }
}
