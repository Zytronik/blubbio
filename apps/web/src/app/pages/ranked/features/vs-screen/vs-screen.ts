import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { RankedMatchFound, RankedStanding } from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { Galaxy } from '../../../../core/galaxy/galaxy';
import { GALAXY_PAGE_STYLES, PLANET_COLORS } from '../../../../core/galaxy/galaxy-page';
import { fitted, units } from '../../../../core/galaxy/sky-map';
import { inkOnRank } from '../../../../core/ranked/rank-color';
import { PlayerMoon } from '../../../../features/player-moon/player-moon';
import { PlayerName } from '../../../../features/player-name/player-name';
import { ModeTitle } from '../../../../ui/mode-title/mode-title';
import { RankBadge } from '../../../../ui/rank-badge/rank-badge';
import { VersusSign } from '../../../../ui/versus-sign/versus-sign';

const NAME_SIZE = { largest: 40, wholeLine: 250 };
const SMALL_SHARE = 0.52;

const planet = css.raw({
  pos: 'relative',
  flexShrink: '0',
  stageW: { base: 134, _wide: 320 },
  stageH: { base: 134, _wide: 320 },
  animationStyle: 'flyOut',
  '--from-scale': '0.4',
  after: 150,
});
const words = css.raw({
  pos: 'absolute',
  inset: '0',
  display: 'flex',
  flexDir: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  stageGap: { base: 2, _wide: 8 },
  px: '8',
  textStyle: { base: 'galaxy.detail', _wide: 'galaxy.label' },
  textAlign: 'center',
  animationStyle: 'rise',
  after: 850,
});

@Component({
  selector: 'app-vs-screen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ModeTitle, PlayerMoon, PlayerName, RankBadge, VersusSign],
  host: { 'data-galaxy': '', '[class]': 'styles.page' },
  template: `
    <main [class]="styles.stage">
      <app-mode-title menu="Match found" name="ranked" />
      <div [class]="styles.players">
        @for (player of found().players; track player.id; let first = $first) {
          @if (!first) {
            <app-versus-sign />
          }
          <section
            [class]="first ? styles.fromLeft : styles.fromRight"
            [attr.aria-label]="player.username"
          >
            <div [class]="first ? styles.floating : styles.floatingToo">
              <app-player-moon [rank]="rankShown(player.standing)" [underText]="true" />
            </div>
            <div [class]="wordsOn(player.standing)">
              @let standing = player.standing;
              @if (!standing.unranked) {
                <app-rank-badge
                  onItsColor
                  size="inline"
                  [rank]="standing.rank"
                  [class]="styles.rank"
                />
              }
              <app-player-name
                [username]="player.username"
                [class]="styles.name"
                [style]="nameSize(player.username)"
              />
              @if (!standing.unranked) {
                <span>{{ standing.rating }}</span>
              } @else if (standing.wasRanked) {
                <span>
                  unranked, around <app-rank-badge size="inline" [rank]="standing.rank" />
                </span>
              } @else {
                <span>unranked</span>
              }
              @if (player.standing.globalPlace; as place) {
                <span>#{{ place }} global</span>
              }
              <span>{{ chances()[$index] }}% to win</span>
            </div>
          </section>
        }
      </div>
      <p role="status" [class]="styles.soon">The first round starts in a moment.</p>
    </main>
  `,
})
export class VsScreen {
  readonly found = input.required<RankedMatchFound>();

  protected readonly chances = computed(() => {
    const first = Math.round(this.found().firstWinChance * 100);
    return [first, 100 - first];
  });

  protected readonly styles = {
    page: GALAXY_PAGE_STYLES.page,
    stage: cx(GALAXY_PAGE_STYLES.stage, PLANET_COLORS.ranked),
    players: css({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      stageGap: { base: 8, _wide: 60 },
      stagePt: { base: 250, _wide: 270 },
    }),
    fromLeft: css(planet, { '--from': 'calc(var(--stage) * -700) 0' }),
    fromRight: css(planet, { '--from': 'calc(var(--stage) * 700) 0' }),
    floating: css({
      w: 'full',
      h: 'full',
      animationStyle: 'drift',
      layerStyle: 'floating',
      '--float-to': '0 calc(var(--stage) * -7)',
      '--float-time': '7.5s',
    }),
    floatingToo: css({
      w: 'full',
      h: 'full',
      animationStyle: 'drift',
      layerStyle: 'floating',
      '--float-to': '0 calc(var(--stage) * 6)',
      '--float-time': '6.2s',
    }),
    inInk: css(words, { color: 'sky.ink' }),
    inLight: css(words, { color: 'sky.star' }),
    rank: css({ textStyle: { base: 'galaxy.label', _wide: 'galaxy.section' } }),
    name: css({
      textStyle: 'galaxy.roomName',
      fontSize: { base: '[var(--name-small)]', _wide: '[var(--name)]' },
      maxW: '4/5',
    }),
    soon: css({
      stagePt: { base: 20, _wide: 50 },
      textAlign: 'center',
      textStyle: 'galaxy.intro',
      animationStyle: 'rise',
      after: 1200,
    }),
  };

  constructor() {
    inject(Galaxy).showWhileOpen('room');
  }

  protected rankShown({ unranked, rank }: RankedStanding): RankedStanding['rank'] | null {
    return unranked ? null : rank;
  }

  protected wordsOn({ unranked, rank }: RankedStanding): string {
    return !unranked && inkOnRank(rank) ? this.styles.inInk : this.styles.inLight;
  }

  protected nameSize(username: string): Record<string, string> {
    const size = fitted(username, NAME_SIZE);
    return {
      '--name': units(size),
      '--name-small': `max(0.8125rem, ${units(size * SMALL_SHARE)})`,
    };
  }
}
