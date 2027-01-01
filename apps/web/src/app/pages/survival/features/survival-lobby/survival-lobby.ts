import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { css } from 'styled-system/css';
import { Galaxy } from '../../../../core/galaxy/galaxy';
import { PlayDevice } from '../../../../core/game/play-device';
import { ModeLobby } from '../../../../features/mode-lobby/mode-lobby';
import { TopRuns } from '../../../../features/top-runs/top-runs';
import { YourBest } from '../../../../features/your-best/your-best';
import { PlayBlocked } from '../../../../ui/play-blocked/play-blocked';
import { PlayButton } from '../../../../ui/play-button/play-button';

@Component({
  selector: 'app-survival-lobby',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ModeLobby, PlayBlocked, PlayButton, TopRuns, YourBest],
  template: `
    <app-mode-lobby mode="survival">
      <div [class]="styles.about">
        <p>
          Rows push in faster and faster. Nothing refills the board, and the pressure only grows.
        </p>
        @if (device.blocker(); as blocker) {
          <app-play-blocked [blocker]="blocker" />
        }
      </div>
      <div [class]="styles.side">
        <div [class]="styles.top">
          <app-your-best mode="survival" label="Your longest" [class]="styles.longest" />
          @if (device.canPlay()) {
            <app-play-button mode="survival" [class]="styles.play" />
          }
        </div>
        <app-top-runs mode="survival" heading="Deepest runs" [class]="styles.runs" />
      </div>
    </app-mode-lobby>
  `,
})
export class SurvivalLobby {
  protected readonly device = inject(PlayDevice);

  protected readonly styles = {
    about: css({
      display: 'flex',
      flexDir: 'column',
      gap: '12',
      stagePt: { base: 346, _wide: 0 },
      pos: { _wide: 'absolute' },
      stageX: { _wide: 70 },
      stageY: { _wide: 730 },
      stageW: { _wide: 640 },
      textStyle: 'galaxy.intro',
      animationStyle: 'rise',
      after: 400,
    }),
    side: css({
      display: 'flex',
      flexDir: 'column',
      stageGap: { base: 32, _wide: 30 },
      pos: { _wide: 'absolute' },
      end: { _wide: 'contentEnd' },
      insetBlockStart: { _wide: 'pickedCardTop' },
      insetBlockEnd: { _wide: 'aboveKeyHints' },
      stageW: { _wide: 520 },
    }),
    top: css({
      display: 'flex',
      flexShrink: '0',
      stageGap: { base: 18, _wide: 22 },
      animationStyle: 'rise',
      after: 460,
    }),
    longest: css({
      flex: '1',
      minW: '0',
      bg: '[var(--planet)]',
      color: 'sky.ink',
    }),
    play: css({ stageW: { base: 108, _wide: 170 } }),
    runs: css({ flex: '1', minH: '0' }),
  };

  constructor() {
    inject(Galaxy).showModeWhileOpen('survival');
  }
}
