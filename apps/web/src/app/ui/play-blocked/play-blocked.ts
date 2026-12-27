import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { css } from 'styled-system/css';
import type { PlayBlocker } from '../../core/game/play-device';

const REASONS: Readonly<Record<PlayBlocker, string>> = {
  'small screen':
    'This screen is too small to play. Open blubb.io on a computer, or on a tablet with a keyboard.',
  'no keyboard': 'You need a keyboard to play. Connect one and press any key.',
};

@Component({
  selector: 'app-play-blocked',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p [class]="text">
    {{ canWatch() ? 'You can watch here. ' : '' }}{{ reasons[blocker()] }}
  </p>`,
})
export class PlayBlocked {
  readonly blocker = input.required<PlayBlocker>();
  readonly canWatch = input(false);

  protected readonly reasons = REASONS;
  protected readonly text = css({
    textStyle: { base: 'body.default', _galaxy: 'galaxy.lead' },
    color: { base: 'fg.muted', _galaxy: 'fg.default' },
  });
}
