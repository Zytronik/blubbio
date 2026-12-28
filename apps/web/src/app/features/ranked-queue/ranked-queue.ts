import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  inject,
  input,
  linkedSignal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { WIDE_SCREEN } from '../../../../theme/screens';
import { MenuSound } from '../../core/audio/menu-sound';
import { Galaxy, type GalaxyView } from '../../core/galaxy/galaxy';
import { mediaMatches } from '../../core/media/media-matches';
import { RankedStore } from '../../core/ranked/ranked.store';
import { Planet } from '../planet/planet';

const pill = css.raw({
  pos: 'relative',
  flexShrink: '0',
  display: 'flex',
  alignItems: 'center',
  gap: '16',
  h: 'pill',
  ps: '16',
  pe: '8',
  rounded: 'full',
  bg: 'bg.canvas',
  borderWidth: 'thick',
  borderStyle: 'solid',
  borderColor: 'mode.ranked',
  whiteSpace: 'nowrap',
  transitionProperty: 'opacity, translate, border-color',
  transitionDuration: '{durations.pick}, {durations.pick}, {durations.normal}',
  transitionTimingFunction: 'glide',
  transitionDelay: 'var(--wait), var(--wait), 0s',
  _starting: { opacity: 'hidden', translate: '-48px 0' },
  _hover: { borderColor: 'fg.default' },
});
const ring = css.raw({
  pos: 'absolute',
  inset: '0',
  rounded: 'full',
  borderWidth: 'thick',
  borderStyle: 'solid',
  borderColor: 'sky.star',
  animationStyle: 'signal',
});

@Component({
  selector: 'app-ranked-queue',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuSound, Planet, RouterLink],
  host: { '[class]': 'styles.root', '[style.--wait]': "shown() ? '300ms' : '0s'" },
  template: `
    @if (shown()) {
      <div
        data-galaxy
        [class]="besideName() ? styles.besideName : styles.inTheCorner"
        [animate.leave]="styles.leaving"
      >
        <a
          routerLink="/multi/ranked"
          appMenuSound
          aria-label="Back to Ranked"
          [class]="styles.link"
        ></a>
        <div aria-hidden="true" [class]="styles.planet">
          <div [class]="styles.ring"></div>
          <div [class]="styles.laterRing"></div>
          <app-planet name="ranked" />
        </div>
        <div [class]="styles.text">
          <span role="status" [class]="styles.searching">searching</span>
          <span role="timer" [class]="styles.waited">{{ ranked.waited() }}</span>
        </div>
        <button
          type="button"
          appMenuSound
          aria-label="Leave queue"
          [class]="styles.leave"
          (click)="ranked.leave()"
        >
          <svg viewBox="0 0 14 14" aria-hidden="true" [class]="styles.cross">
            <path d="M2 2l10 10M12 2L2 12" stroke-width="2.6" stroke-linecap="round" />
          </svg>
        </button>
      </div>
    }
    @if (makesRoom()) {
      <div [class]="styles.roomBelowThePage"></div>
    }
  `,
})
export class RankedQueue {
  readonly besideName = input(false, { transform: booleanAttribute });

  protected readonly ranked = inject(RankedStore);
  private readonly galaxy = inject(Galaxy);
  private readonly isWide = mediaMatches(WIDE_SCREEN);

  protected readonly shown = computed(() => {
    const nameIsThere = this.isWide() && this.galaxy.showsBadge();
    return this.ranked.queued() && !this.ranked.shownOnPage() && this.besideName() === nameIsThere;
  });
  protected readonly makesRoom = linkedSignal<
    { view: GalaxyView | null; covered: boolean },
    boolean
  >({
    source: () => {
      const view = this.galaxy.view();
      return { view, covered: view !== null && !this.besideName() && this.shown() };
    },
    computation: ({ view, covered }, before) =>
      covered || (before?.source.view === view && before.value),
  });

  protected readonly styles = {
    root: css({ display: 'contents' }),
    besideName: css(pill),
    inTheCorner: css(pill, {
      pos: 'fixed',
      insetBlockEnd: { base: '16', _wide: '24' },
      start: { base: '20', _wide: '24' },
      zIndex: 'raised',
    }),
    leaving: css({
      opacity: 'hidden',
      translate: '-48px 0',
      pointerEvents: 'none',
    }),
    link: css({ pos: 'absolute', inset: '0', rounded: 'full' }),
    planet: css({
      pos: 'relative',
      flexShrink: '0',
      w: '24',
      h: '24',
      pointerEvents: 'none',
    }),
    ring: css(ring),
    laterRing: css(ring, { after: -1200 }),
    text: css({
      display: 'flex',
      flexDir: 'column',
      gap: '2',
      pointerEvents: 'none',
    }),
    searching: css({ textStyle: 'galaxy.detail', lineHeight: 'none', layerStyle: 'muted' }),
    waited: css({
      textStyle: 'galaxy.roomName',
      fontSize: 'stageRow',
      fontVariantNumeric: 'tabular-nums',
    }),
    leave: css({
      pos: 'relative',
      display: 'grid',
      placeItems: 'center',
      w: '36',
      h: '36',
      rounded: 'full',
      borderWidth: 'thick',
      borderStyle: 'solid',
      borderColor: 'border.subtle',
      cursor: 'pointer',
      _hover: { borderColor: 'fg.default' },
      _before: { content: '""', pos: 'absolute', inset: '-8' },
    }),
    cross: css({ w: '12', h: '12', stroke: 'currentColor' }),
    roomBelowThePage: css({ py: '48', display: { _wide: 'none' } }),
  };
}
