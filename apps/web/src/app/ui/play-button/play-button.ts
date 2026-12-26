import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import type { SoloMode } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { MenuSound } from '../../core/audio/menu-sound';
import { ROUND_BUTTON } from '../../core/galaxy/galaxy-page';
import { hasLanded } from '../../core/galaxy/has-landed';
import { SoloRun } from '../../core/game/solo-run';

const size = css.raw({ pos: 'relative', w: 'full', h: 'full' });
const disabled = css.raw({ _disabled: { opacity: 'muted', cursor: 'not-allowed' } });

@Component({
  selector: 'app-play-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuSound],
  host: { '[class]': 'styles.root' },
  template: `
    <button
      #button
      type="button"
      appMenuSound
      [disabled]="run.starting()"
      [attr.aria-busy]="run.starting() || null"
      [class]="styles[look()]"
      (click)="play()"
    >
      play
      @if (run.starting()) {
        <span aria-hidden="true" [class]="styles.starting">
          <span [class]="spinnerStyles"></span>
        </span>
      }
    </button>
  `,
})
export class PlayButton {
  readonly mode = input.required<SoloMode>();
  readonly look = input<'card' | 'round'>('card');

  private readonly button = viewChild.required<ElementRef<HTMLButtonElement>>('button');
  protected readonly run = inject(SoloRun);

  protected readonly spinnerStyles = spinner();
  protected readonly styles = {
    root: css({ display: 'grid', flexShrink: '0' }),
    card: css(size, disabled, {
      display: 'grid',
      placeItems: 'center',
      rounded: 'mode',
      bg: 'sky.star',
      color: 'sky.ink',
      layerStyle: 'planetPop',
      '--pop': 'var(--planet)',
      textStyle: 'galaxy.card',
      cursor: 'pointer',
      animationStyle: 'pop',
      after: 520,
      transitionProperty: 'transform, box-shadow, opacity',
      transitionDuration: 'fast',
      _enabled: {
        _hover: {
          layerStyle: 'planetPopIn',
          _before: { content: '""', pos: 'absolute', inset: '-8', rounded: 'mode' },
        },
      },
    }),
    round: css(ROUND_BUTTON, size, disabled, {
      '--planet': '{colors.sky.star}',
      textStyle: { base: 'galaxy.card', _wide: 'galaxy.title' },
      cursor: 'pointer',
      _disabled: { _hover: { scale: 'none' } },
    }),
    starting: css({ pos: 'absolute', insetBlockEnd: '12' }),
  };

  press(): void {
    const { nativeElement } = this.button();
    if (hasLanded(nativeElement)) nativeElement.click();
  }

  protected play(): void {
    void this.run.play(this.mode());
  }
}
