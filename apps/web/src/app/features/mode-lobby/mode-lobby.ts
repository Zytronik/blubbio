import { ChangeDetectionStrategy, Component, contentChild, inject, input } from '@angular/core';
import type { SoloMode } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { GALAXY_PAGE_STYLES, PLANET_COLORS } from '../../core/galaxy/galaxy-page';
import { BackKey, dialogOpen } from '../../core/navigation/back-key';
import { KeyHints } from '../../ui/key-hints/key-hints';
import { PlayButton } from '../../ui/play-button/play-button';
import { BackLink } from '../back-link/back-link';

const SINGLEPLAYER = '/solo';

const overline = css.raw({ textStyle: 'galaxy.overline', layerStyle: 'muted' });

@Component({
  selector: 'app-mode-lobby',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [BackLink, KeyHints],
  host: {
    'data-galaxy': '',
    '[class]': 'styles.page',
    '(document:keydown)': 'onKey($event)',
  },
  template: `
    <main [class]="styles.stage + ' ' + colors[mode()]">
      <div [class]="styles.title">
        <p [class]="styles.overline[mode()]">Singleplayer</p>
        <h1 [class]="styles.name">{{ mode() }}</h1>
      </div>
      <ng-content />
      <app-key-hints [enter]="playButton() ? 'play' : null">
        <app-back-link [path]="singleplayer" />
      </app-key-hints>
    </main>
  `,
})
export class ModeLobby {
  readonly mode = input.required<SoloMode>();

  private readonly backKey = inject(BackKey);
  protected readonly playButton = contentChild(PlayButton);
  protected readonly colors = PLANET_COLORS;
  protected readonly singleplayer = SINGLEPLAYER;

  protected readonly styles = {
    ...GALAXY_PAGE_STYLES,
    title: css({
      pos: 'absolute',
      stageX: { base: 20, _wide: 60 },
      insetBlockStart: { base: 'greetingTop', _wide: 'modeTitleTop' },
      transform: { base: 'rotate(-3deg)', _wide: 'rotate(-8deg)' },
      transformOrigin: 'top left',
      animationStyle: 'rise',
      after: 320,
    }),
    overline: {
      sprint: css(overline),
      highscore: css(overline, {
        transform: {
          base: 'translateY(calc(var(--stage) * -6))',
          _wide: 'translateY(calc(var(--stage) * -14))',
        },
      }),
      survival: css(overline),
    },
    name: css({
      textStyle: 'galaxy.mode',
      layerStyle: 'planetTitle',
    }),
  };

  protected onKey(event: KeyboardEvent): void {
    if (this.backKey.handle(event, SINGLEPLAYER)) return;
    if (dialogOpen() || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key !== 'Enter' || event.target !== document.body) return;
    event.preventDefault();
    this.playButton()?.press();
  }
}
