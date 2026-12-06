import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { MenuSound } from '../../core/audio/menu-sound';
import { RankedStore } from '../../core/ranked/ranked.store';
import { FormButton } from '../form-button/form-button';

// While the player waits for a ranked match away from the ranked page
@Component({
  selector: 'app-ranked-queue',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MenuSound, FormButton],
  template: `
    @if (ranked.queued() && !ranked.watching()) {
      <div [class]="styles.root" role="status">
        <a routerLink="/multi/ranked" appMenuSound [class]="styles.link">
          Finding a ranked match · {{ ranked.waited() }}
        </a>
        <button type="button" appButton tone="ghost" size="sm" (click)="ranked.leave()">
          Leave queue
        </button>
      </div>
    }
  `,
})
export class RankedQueue {
  protected readonly ranked = inject(RankedStore);

  protected readonly styles = {
    root: css({
      pos: 'fixed',
      insetBlockEnd: 'stack',
      insetInlineStart: 'stack',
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
    }),
    link: css({ textStyle: 'body.label', color: 'mode.ranked' }),
  };
}
