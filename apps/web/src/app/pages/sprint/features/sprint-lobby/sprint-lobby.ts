import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { css } from 'styled-system/css';
import { Galaxy } from '../../../../core/galaxy/galaxy';
import { PAPER_CARD } from '../../../../core/galaxy/galaxy-page';
import { PlayDevice } from '../../../../core/game/play-device';
import { WikiSettingsStore } from '../../../../core/wiki/wiki-settings.store';
import { ModeLobby } from '../../../../features/mode-lobby/mode-lobby';
import { TopRuns } from '../../../../features/top-runs/top-runs';
import { YourBest } from '../../../../features/your-best/your-best';
import { PlayBlocked } from '../../../../ui/play-blocked/play-blocked';
import { PlayButton } from '../../../../ui/play-button/play-button';

const scene = css.raw({ display: { _wide: 'contents' }, flexShrink: '0' });

@Component({
  selector: 'app-sprint-lobby',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ModeLobby, PlayBlocked, PlayButton, TopRuns, YourBest],
  template: `
    <app-mode-lobby mode="sprint">
      <div [class]="device.canPlay() ? styles.sceneWithPlay : styles.scene">
        <p [class]="styles.goal">
          <span [class]="styles.target">{{ target() }}</span>
          <span [class]="styles.toClear">bubbles to clear</span>
        </p>
        <app-your-best mode="sprint" label="Your best" [class]="styles.best" />
        @if (device.canPlay()) {
          <app-play-button mode="sprint" look="round" [class]="styles.play" />
        }
      </div>
      @if (device.blocker(); as blocker) {
        <app-play-blocked [blocker]="blocker" [class]="styles.blocked" />
      }
      <div data-paper [class]="styles.card">
        <app-top-runs mode="sprint" heading="Fastest sprints" look="podium" [class]="styles.runs" />
      </div>
    </app-mode-lobby>
  `,
})
export class SprintLobby {
  private readonly wiki = inject(WikiSettingsStore);
  protected readonly device = inject(PlayDevice);
  protected readonly target = computed(() => this.wiki.fill('{sprint.clearTarget}'));

  protected readonly styles = {
    scene: css(scene, { stageH: 580 }),
    sceneWithPlay: css(scene, { stageH: 645 }),
    goal: css({
      display: 'flex',
      alignItems: 'baseline',
      stageGap: { base: 10, _wide: 16 },
      pos: 'absolute',
      stageX: { base: 20, _wide: 70 },
      stageY: { base: 188, _wide: 268 },
      transform: { base: 'rotate(3deg)', _wide: 'rotate(5deg)' },
      transformOrigin: 'top left',
      animationStyle: 'rise',
      after: 400,
    }),
    target: css({ textStyle: 'galaxy.wordmark' }),
    toClear: css({ textStyle: 'galaxy.section', stageW: { base: 120, _wide: 130 } }),
    best: css({
      pos: 'absolute',
      stageX: { base: 20, _wide: 60 },
      stageY: { base: 410, _wide: 636 },
      stageW: { _wide: 290 },
      transform: 'rotate(-4deg)',
      bg: 'sky.ink',
      color: 'sky.star',
      animationStyle: 'rise',
      after: 460,
    }),
    play: css({
      pos: 'absolute',
      stageX: { base: 238, _wide: 470 },
      stageY: { base: 515, _wide: 600 },
      stageW: { base: 130, _wide: 200 },
      stageH: { base: 130, _wide: 200 },
    }),
    blocked: css({
      pos: { _wide: 'absolute' },
      stageX: { _wide: 490 },
      stageY: { _wide: 535 },
      stageW: { _wide: 215 },
      textStyle: 'galaxy.intro',
      animationStyle: 'rise',
      after: 520,
    }),
    card: css(PAPER_CARD, {
      alignItems: 'stretch',
      stagePs: { base: 16, _wide: 27 },
      stagePe: { base: 16, _wide: 27 },
      stageX: { _wide: 760 },
      stageW: { _wide: 620 },
      insetBlockEnd: { _wide: 'leaderboardEnd' },
    }),
    runs: css({ flex: '1', minH: '0' }),
  };

  constructor() {
    inject(Galaxy).showModeWhileOpen('sprint');
    this.wiki.loadMissing();
  }
}
