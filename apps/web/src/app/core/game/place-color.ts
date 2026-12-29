import { Directive, computed, input } from '@angular/core';
import { css } from 'styled-system/css';

const backed = css.raw({
  pos: 'relative',
  isolation: 'isolate',
  _before: {
    content: '""',
    pos: 'absolute',
    inset: '-4',
    zIndex: 'behind',
    rounded: 'full',
    bg: 'bg.canvas',
  },
});
const COLORS_ON_PLANETS = [
  css(backed, { color: 'place.first' }),
  css(backed, { color: 'place.second' }),
  css(backed, { color: 'place.third' }),
];
export const PLACE_COLORS = [
  css({ color: 'place.first' }),
  css({ color: 'place.second' }),
  css({ color: 'place.third' }),
];

@Directive({ selector: '[appPlace]', host: { '[class]': 'color()' } })
export class PlaceColor {
  readonly appPlace = input.required<number | null>();
  readonly onPlanet = input(false);

  protected readonly color = computed(() => {
    const colors = this.onPlanet() ? COLORS_ON_PLANETS : PLACE_COLORS;
    return colors[(this.appPlace() ?? 0) - 1] ?? '';
  });
}
