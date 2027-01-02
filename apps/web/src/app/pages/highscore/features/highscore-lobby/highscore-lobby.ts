import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { css } from 'styled-system/css';
import { Galaxy } from '../../../../core/galaxy/galaxy';
import { PlayDevice } from '../../../../core/game/play-device';
import { WikiSettingsStore } from '../../../../core/wiki/wiki-settings.store';
import { ModeLobby } from '../../../../features/mode-lobby/mode-lobby';
import { TopRuns } from '../../../../features/top-runs/top-runs';
import { YourBest } from '../../../../features/your-best/your-best';
import { PlayBlocked } from '../../../../ui/play-blocked/play-blocked';
import { PlayButton } from '../../../../ui/play-button/play-button';

@Component({
  selector: 'app-highscore-lobby',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ModeLobby, PlayBlocked, PlayButton, TopRuns, YourBest],
  template: `
    <app-mode-lobby mode="highscore">
      <p [class]="styles.limit">
        <span [class]="styles.time">{{ timeLimit() }}</span>
        <span [class]="styles.onTheClock">on the clock</span>
      </p>
      <div [class]="styles.about">
        <p>Bigger clears, combos and wall shots score more. Each level is harder and worth more.</p>
        @if (device.blocker(); as blocker) {
          <app-play-blocked [blocker]="blocker" />
        }
        <div [class]="styles.row">
          <app-your-best mode="highscore" label="Your best" [class]="styles.best" />
          @if (device.canPlay()) {
            <app-play-button mode="highscore" [class]="styles.play" />
          }
        </div>
      </div>
      <app-top-runs
        mode="highscore"
        heading="Highest scores"
        look="planets"
        [class]="styles.runs"
      />
    </app-mode-lobby>
  `,
})
export class HighscoreLobby {
  private readonly wiki = inject(WikiSettingsStore);
  protected readonly device = inject(PlayDevice);
  protected readonly timeLimit = computed(() => this.wiki.fill('{highscore.timeLimit}'));

  protected readonly styles = {
    limit: css({
      display: 'flex',
      flexDir: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      stageGap: { base: 2, _wide: 6 },
      pos: 'absolute',
      stageX: { base: 120, _wide: 208 },
      stageY: { base: 225, _wide: 243 },
      stageW: { base: 150, _wide: 280 },
      stageH: { base: 150, _wide: 280 },
      color: 'sky.ink',
      textAlign: 'center',
      animationStyle: 'rise',
      after: 760,
    }),
    time: css({ textStyle: { base: 'galaxy.action', _wide: 'galaxy.heading' } }),
    onTheClock: css({ textStyle: { base: 'galaxy.label', _wide: 'galaxy.section' } }),
    about: css({
      display: 'flex',
      flexDir: 'column',
      stageGap: { base: 20, _wide: 18 },
      stagePt: { base: 390, _wide: 0 },
      pos: { _wide: 'absolute' },
      stageX: { _wide: 70 },
      stageY: { _wide: 590 },
      stageW: { _wide: 520 },
      textStyle: 'galaxy.intro',
      textWrap: 'pretty',
      animationStyle: 'rise',
      after: 460,
    }),
    row: css({ display: 'flex', stageGap: { base: 18, _wide: 22 } }),
    best: css({ flex: '1', minW: '0', bg: '[var(--planet)]', color: 'sky.ink' }),
    play: css({ stageW: { base: 108, _wide: 170 } }),
    runs: css({
      pos: { _wide: 'absolute' },
      end: { _wide: 'contentEnd' },
      insetBlockStart: { _wide: 'pickedCardTop' },
      insetBlockEnd: { _wide: 'aboveKeyHints' },
      stageW: { _wide: 600 },
    }),
  };

  constructor() {
    inject(Galaxy).showModeWhileOpen('highscore');
    this.wiki.loadMissing();
  }
}
