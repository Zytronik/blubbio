import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { RoomSummary } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { lobbyModeName } from '../../../../core/game/mode-names';
import { PlayerMoon } from '../../../../features/player-moon/player-moon';

const moon = css.raw({ display: 'grid', placeItems: 'center' });
const list = css.raw({ display: 'flex', flexDir: 'column', stageGap: 9, stagePt: 10 });
const small = css.raw({ textStyle: 'galaxy.detail', layerStyle: 'muted', whiteSpace: 'nowrap' });

@Component({
  selector: 'app-room-details',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PlayerMoon],
  host: { '[class]': 'styles.root' },
  template: `
    <span [class]="styles.name">{{ room().name }}</span>
    <span [class]="styles.about">{{ about() }}</span>
    <span [class]="crowded() ? styles.crowd : styles.players">
      @for (player of players(); track $index) {
        <span [class]="styles.player">
          <span [class]="styles.moonPlace">
            <span [class]="player.playing ? styles.plays : styles.watches">
              <app-player-moon [rank]="player.rank" />
            </span>
          </span>
          <span [class]="styles.who">
            <span [class]="styles.username">{{ player.username }}</span>
            @if (player.note) {
              <span [class]="crowded() ? styles.crowdNote : styles.note">{{ player.note }}</span>
            }
          </span>
        </span>
      }
    </span>
  `,
})
export class RoomDetails {
  readonly room = input.required<RoomSummary>();

  protected readonly about = computed(() => {
    const { mode, players, maxPlayers, status } = this.room();
    return [
      lobbyModeName(mode),
      `${players.length} of ${maxPlayers} players`,
      ...(status === 'playing' ? ['playing now'] : players.length >= maxPlayers ? ['full'] : []),
    ].join(' · ');
  });
  protected readonly crowded = computed(() => this.room().players.length > 4);
  protected readonly players = computed(() =>
    this.room().players.map((player) => ({
      ...player,
      note: [...(player.rank ? [] : ['unranked']), ...(player.host ? ['host'] : [])].join(' · '),
    })),
  );

  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', stageGap: 8, minW: '0' }),
    name: css({ textStyle: 'galaxy.section', overflowWrap: 'anywhere' }),
    about: css({ textStyle: 'galaxy.label', layerStyle: 'muted' }),
    players: css(list),
    crowd: css(list, { _short: { display: 'grid', gridTemplateColumns: '1fr 1fr' } }),
    player: css({ display: 'flex', alignItems: 'center', gap: '8', minW: '0' }),
    moonPlace: css(moon, { w: 'iconLg', h: 'iconLg', flexShrink: '0' }),
    plays: css({ w: 'iconLg', h: 'iconLg' }),
    watches: css({ w: 'icon', h: 'icon' }),
    who: css({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      columnGap: '8',
      minW: '0',
    }),
    username: css({ textStyle: 'galaxy.row', truncate: true, maxW: 'full' }),
    note: css(small),
    crowdNote: css(small, { _short: { srOnly: true } }),
  };
}
