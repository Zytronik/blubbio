import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  resource,
} from '@angular/core';
import { css } from 'styled-system/css';
import type { MultiPlace } from '../../../../core/galaxy/galaxy';
import { RankedStore } from '../../../../core/ranked/ranked.store';
import { RoomsStore } from '../../../../core/rooms/rooms.store';
import { type Stat, StatBox } from '../../../../ui/stat-box/stat-box';
import { TryAgain } from '../../../../ui/try-again/try-again';

const LABELS: Readonly<Record<MultiPlace, readonly [string, string]>> = {
  ranked: ['In queue', 'In matches'],
  rooms: ['Open rooms', 'In rooms'],
};

const players = (count: number): Stat => ({
  value: `${count}`,
  note: count === 1 ? 'player' : 'players',
});

@Component({
  selector: 'app-live-counts',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [StatBox, TryAgain],
  host: {
    'aria-live': 'off',
    '[class]': 'styles.root',
    '[attr.aria-busy]': 'asking.isLoading() || null',
  },
  template: `
    @let stats = counts();
    @if (stats === null && failed()) {
      <p role="alert" [class]="styles.failed">
        The player counts didn't load ·
        <app-try-again [pending]="asking.isLoading()" (retry)="asking.reload()" />
      </p>
    } @else {
      <app-stat-box tone="filled" [label]="labels()[0]" [stat]="stats && stats[0]" />
      <app-stat-box [label]="labels()[1]" [stat]="stats && stats[1]" />
      @if (stats === null) {
        <span [class]="styles.loading" role="status" aria-label="Loading the player counts"></span>
      }
    }
  `,
})
export class LiveCounts {
  readonly place = input.required<MultiPlace>();

  private readonly ranked = inject(RankedStore);
  private readonly rooms = inject(RoomsStore);

  protected readonly asking = resource({
    loader: () => Promise.all([this.ranked.watch(), this.rooms.watch()]),
  });
  protected readonly failed = computed(() => this.asking.value()?.includes(false));
  protected readonly labels = computed(() => LABELS[this.place()]);
  protected readonly counts = computed<readonly [Stat, Stat] | null>(() => {
    if (this.place() === 'ranked') {
      const status = this.ranked.status();
      return status && [players(status.queued), players(status.playing)];
    }
    const rooms = this.rooms.listing();
    if (rooms === null) return null;
    const playing = rooms.filter(({ status }) => status === 'playing').length;
    return [
      { value: `${rooms.length}`, note: `${playing} playing` },
      players(rooms.reduce((sum, room) => sum + room.players.length, 0)),
    ];
  });

  protected readonly styles = {
    root: css({ display: 'flex', gap: '12', w: 'full', minH: 'records' }),
    loading: css({ srOnly: true }),
    failed: css({ alignSelf: 'center', textStyle: 'galaxy.label' }),
  };

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.ranked.unwatch();
      this.rooms.unwatch();
    });
  }
}
