import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { css } from 'styled-system/css';

export type PlayerSeat = 'ready' | 'playing' | 'watching';

@Component({
  selector: 'app-player-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'styles.root' },
  template: `
    <span [class]="connected() ? styles.name : styles.away"><ng-content select="[name]" /></span>
    @if (you()) {
      <span [class]="styles.tag">You</span>
    }
    @if (host()) {
      <span [class]="styles.host">Host</span>
    }
    @if (guest()) {
      <span [class]="styles.tag">Guest</span>
    }
    @if (!connected()) {
      <span [class]="styles.tag">Reconnecting…</span>
    }
    @switch (seat()) {
      @case ('ready') {
        <span [class]="styles.ready">Ready</span>
      }
      @case ('playing') {
        <span [class]="styles.tag">Not ready</span>
      }
      @default {
        <span [class]="styles.tag">Watching</span>
      }
    }
    <span [class]="styles.actions"><ng-content /></span>
  `,
})
export class PlayerRow {
  readonly host = input(false);
  readonly guest = input(false);
  readonly you = input(false);
  readonly connected = input(true);
  // Plays the next match (ready or not), or watches it
  readonly seat = input<PlayerSeat>('playing');

  protected readonly styles = {
    root: css({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: 'field',
      minH: 'control',
      py: '8',
      px: '16',
      bg: 'bg.raised',
      rounded: 'md',
    }),
    name: css({ textStyle: 'body.default', fontWeight: 'bold' }),
    away: css({ textStyle: 'body.default', fontWeight: 'bold', opacity: 'inactive' }),
    tag: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    host: css({ textStyle: 'body.label', color: 'mode.rooms' }),
    ready: css({ textStyle: 'body.label', color: 'status.success' }),
    actions: css({ display: 'flex', flex: '1', justifyContent: 'flex-end', gap: 'field' }),
  };
}
