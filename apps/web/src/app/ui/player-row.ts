import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { css } from 'styled-system/css';

/** A player in a room: name, tags, and actions projected at the end. */
@Component({
  selector: 'app-player-row',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': 'styles.root' },
  template: `
    <span [class]="connected() ? styles.name : styles.away">{{ username() }}</span>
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
    <span [class]="styles.actions"><ng-content /></span>
  `,
})
export class PlayerRow {
  readonly username = input.required<string>();
  readonly host = input(false);
  readonly guest = input(false);
  readonly you = input(false);
  readonly connected = input(true);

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
    actions: css({ display: 'flex', flex: '1', justifyContent: 'flex-end', gap: 'field' }),
  };
}
