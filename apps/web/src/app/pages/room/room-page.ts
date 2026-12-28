import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  type OnInit,
} from '@angular/core';
import { Router } from '@angular/router';
import { type Room, canManageRoom } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { GALAXY_PAGE_STYLES, LEAVING } from '../../core/galaxy/galaxy-page';
import { RoomFlight } from '../../core/galaxy/room-flight';
import { GameLoader } from '../../core/game/game-loader';
import { allowedInRoom } from '../../core/rooms/allowed-in-room';
import { awayOpponent } from '../../core/rooms/away-opponent';
import { MatchService } from '../../core/rooms/match.service';
import { holdMidway } from '../../core/motion/hold-midway';
import { RoomsStore } from '../../core/rooms/rooms.store';
import { seriesScore } from '../../core/rooms/series-score';
import { VersusView } from '../../features/versus-view/versus-view';
import { ReconnectNotice } from '../../ui/reconnect-notice/reconnect-notice';
import { RoomLobby } from './features/room-lobby/room-lobby';

const ROOMS = '/multi/rooms';

@Component({
  selector: 'app-room-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReconnectNotice, RoomLobby, VersusView],
  host: { '[animate.leave]': 'leaving()' },
  template: `
    @let room = shownRoom();
    @let session = matches.session();
    @if (room && session) {
      <app-versus-view
        [session]="session"
        [end]="matches.end()"
        [usernames]="matches.usernames()"
        [canEnd]="canManage()"
        [score]="score()"
        [mode]="room.game.mode"
        [rounds]="matches.rounds()"
        (left)="toTheRooms()"
        (ended)="rooms.end()"
        (closed)="matches.close()"
      />
      @if (away(); as gone) {
        <app-reconnect-notice [away]="gone" />
      }
    } @else if (room?.status === 'playing') {
      <span [class]="loading" role="status" aria-label="Joining the game"></span>
    } @else {
      <app-room-lobby [roomId]="roomId()" [room]="room" [canManage]="canManage()" />
    }
  `,
})
export class RoomPage implements OnInit {
  readonly roomId = input.required<string>();

  protected readonly rooms = inject(RoomsStore);
  protected readonly matches = inject(MatchService);
  private readonly router = inject(Router);

  protected readonly shownRoom = linkedSignal<Room | null, Room | null>({
    source: this.rooms.room,
    computation: (room, last) => room ?? last?.value ?? null,
  });
  protected readonly canManage = allowedInRoom(canManageRoom);
  protected readonly score = computed(() => seriesScore(this.rooms.room()));
  protected readonly away = awayOpponent(this.rooms.room);
  private readonly joined = signal(false);
  private readonly flight = inject(RoomFlight);

  protected readonly loading = spinner();
  private readonly styles = {
    ...GALAXY_PAGE_STYLES,
    flyingBack: cx(
      'flying-back',
      css(LEAVING, { animation: 'fadeOut {durations.fast} linear {durations.pick} both' }),
    ),
  };

  constructor() {
    inject(GameLoader)
      .load()
      .catch(() => undefined);
    effect(() => {
      if (this.rooms.room() === null && this.joined()) this.toTheRooms();
    });
    const page = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    inject(DestroyRef).onDestroy(() => {
      if (this.router.url === ROOMS) holdMidway(page);
      this.flight.leave();
      if (this.rooms.room()?.id === this.roomId().toUpperCase()) this.rooms.leave();
    });
  }

  ngOnInit(): void {
    this.flight.enter(this.roomId().toUpperCase());
    void this.enter();
  }

  protected leaving(): string {
    return this.router.url === ROOMS ? this.styles.flyingBack : this.styles.fadingOut;
  }

  private async enter(): Promise<void> {
    if (await this.rooms.join(this.roomId())) this.joined.set(true);
    else this.toTheRooms();
  }

  protected toTheRooms(): void {
    void this.router.navigateByUrl(ROOMS);
  }
}
