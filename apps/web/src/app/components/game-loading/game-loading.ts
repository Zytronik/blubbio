import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { GAME_NOT_LOADED } from '../../core/game/game-loader';

// Over a game's boards until everything it needs has loaded; the game starts after.
@Component({
  selector: 'app-game-loading',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'styles.root' },
  template: `
    @if (failed()) {
      <p role="alert">{{ notLoaded }}</p>
    } @else {
      <span [class]="styles.spinner" aria-hidden="true"></span>
      <p role="status">Loading the game…</p>
    }
  `,
})
export class GameLoading {
  readonly failed = input(false);

  protected readonly notLoaded = GAME_NOT_LOADED;

  protected readonly styles = {
    root: css({
      pos: 'absolute',
      inset: '0',
      zIndex: 'raised',
      display: 'flex',
      flexDir: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 'stack',
      textStyle: 'body.label',
    }),
    spinner: spinner(),
  };
}
