import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { Contenders } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { counted, formatPoints } from '../../core/game/format-result';
import { PlaceColor } from '../../core/game/place-color';
import { countryFlag, countryName } from '../../core/profiles/country';

export interface Ranking extends Contenders {
  globalPlace: number | null;
  nationalPlace: number | null;
  country: string | null;
}

interface Place {
  label: string;
  flag: string | null;
  place: number | null;
  number: string;
  players: string;
}

const number = css.raw({ textStyle: 'galaxy.heading', fontVariantNumeric: 'tabular-nums' });

function placeIn(label: string, flag: string | null, place: number | null, players: number): Place {
  return {
    label,
    flag,
    place,
    number: place === null ? '–' : `#${formatPoints(place)}`,
    players: counted(players, 'player'),
  };
}

@Component({
  selector: 'app-ranking-places',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [NgTemplateOutlet, PlaceColor],
  template: `
    <ng-template #sign let-flag>
      @if (flag) {
        <img [src]="flag" alt="" [class]="styles.flag" />
      } @else {
        <svg viewBox="0 0 24 24" aria-hidden="true" [class]="styles.globe">
          <circle cx="12" cy="12" r="10" />
          <ellipse cx="12" cy="12" rx="4.5" ry="10" />
          <path d="M2.5 12h19" />
        </svg>
      }
    </ng-template>
    @if (compact()) {
      <span [class]="styles.compact">
        @for (place of places(); track place.label) {
          <span [class]="styles.short">
            <ng-container
              [ngTemplateOutlet]="sign"
              [ngTemplateOutletContext]="{ $implicit: place.flag }"
            />
            <span [class]="styles.hidden">{{ place.label }}</span>
            <span [appPlace]="place.place">{{ place.number }}</span>
          </span>
        }
      </span>
    } @else {
      <dl [class]="styles.root">
        @for (place of places(); track place.label) {
          <div [class]="styles.place">
            <dt [class]="styles.label">
              <ng-container
                [ngTemplateOutlet]="sign"
                [ngTemplateOutletContext]="{ $implicit: place.flag }"
              />
              <span [class]="styles.name">{{ place.label }}</span>
            </dt>
            <dd
              [class]="place.place === null ? styles.noPlace : styles.number"
              [appPlace]="place.place"
            >
              {{ place.number }}
            </dd>
            <dd [class]="styles.of">of {{ place.players }}</dd>
          </div>
        }
      </dl>
    }
  `,
})
export class RankingPlaces {
  readonly ranking = input.required<Ranking>();
  readonly compact = input(false);

  protected readonly places = computed((): Place[] => {
    const { globalPlace, players, country, nationalPlace, nationalPlayers } = this.ranking();
    return [
      placeIn('Global', null, globalPlace, players),
      ...(country === null
        ? []
        : [
            placeIn(
              countryName(country),
              countryFlag(country),
              nationalPlace,
              nationalPlayers ?? 0,
            ),
          ]),
    ];
  });

  protected readonly styles = {
    root: css({
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      columnGap: '16',
      stagePt: 26,
      borderBlockStartWidth: 'thick',
      borderBlockStartStyle: 'solid',
      borderColor: 'sky.faint',
    }),
    compact: css({
      display: 'flex',
      flexDir: { base: 'column', _wide: 'row' },
      columnGap: '16',
      fontVariantNumeric: 'tabular-nums',
    }),
    short: css({ display: 'flex', alignItems: 'center', gap: '8' }),
    hidden: css({ srOnly: true }),
    place: css({ display: 'flex', flexDir: 'column', stageGap: 12, minW: '0' }),
    label: css({ display: 'flex', alignItems: 'center', gap: '8', textStyle: 'galaxy.row' }),
    name: css({ fontWeight: 'extrabold', truncate: true }),
    flag: css({ h: '[1em]', flexShrink: '0', rounded: 'sm' }),
    globe: css({
      w: '[1em]',
      flexShrink: '0',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 'thick',
    }),
    number: css(number),
    noPlace: css(number, { color: 'fg.muted' }),
    of: css({ textStyle: 'galaxy.label', fontWeight: 'bold', color: 'fg.muted' }),
  };
}
