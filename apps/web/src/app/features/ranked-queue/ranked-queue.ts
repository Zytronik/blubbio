import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { MenuSound } from '../../core/audio/menu-sound';
import { Galaxy } from '../../core/galaxy/galaxy';
import { RankedStore } from '../../core/ranked/ranked.store';
import { FormButton } from '../../ui/form-button/form-button';

const bar = css.raw({
  pos: 'fixed',
  insetBlockEnd: 'stack',
  start: 'stack',
  zIndex: 'raised',
  display: 'flex',
  alignItems: 'center',
  gap: 'stack',
  ps: 'stack',
  pe: 'field',
  py: 'field',
  bg: 'bg.surface',
  rounded: 'md',
  shadow: 'raised',
});

@Component({
  selector: 'app-ranked-queue',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MenuSound, FormButton],
  template: `
    @if (ranked.queued() && !ranked.shownOnPage()) {
      <div [class]="galaxy.view() ? styles.overTheMoons : styles.bar" role="status">
        <a routerLink="/multi/ranked" appMenuSound [class]="styles.link">
          Finding a ranked match · {{ ranked.waited() }}
        </a>
        <button type="button" appButton tone="ghost" size="sm" (click)="ranked.leave()">
          Leave queue
        </button>
      </div>
      @if (galaxy.view()) {
        <div [class]="styles.roomForBar"></div>
      }
    }
  `,
})
export class RankedQueue {
  protected readonly ranked = inject(RankedStore);
  protected readonly galaxy = inject(Galaxy);

  protected readonly styles = {
    bar: css(bar),
    overTheMoons: css(bar, {
      insetBlockEnd: 'queueBottom',
      start: 'queueStart',
      end: { base: 'stack', _wide: 'auto' },
    }),
    roomForBar: css({ py: '48', display: { _wide: 'none' } }),
    link: css({ textStyle: 'body.label', color: 'mode.ranked' }),
  };
}
