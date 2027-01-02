import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, inject } from '@angular/core';
import { Router } from '@angular/router';
import { css, cx } from 'styled-system/css';
import { Galaxy } from '../../core/galaxy/galaxy';
import { WHOLE_STAGE } from '../../core/galaxy/stage';
import { GALAXY_PAGE_STYLES, GOES_FIRST } from '../../core/galaxy/galaxy-page';
import { DESKTOP_WINDOW, fromTheRow } from '../../core/galaxy/passing-spots';
import {
  FADING_WHERE_IT_IS,
  LEAVING_WHERE_IT_IS,
  leavesWhereItIs,
} from '../../core/galaxy/scrolling-page';
import { holdMidway } from '../../core/motion/hold-midway';
import { WayBack, hasTheRow, previousPage } from '../../core/navigation/way-back';
import { MenuMoon } from '../../features/menu-moon/menu-moon';
import { PassingTitle } from '../../ui/passing-title/passing-title';
import { PinnedBack } from '../../features/pinned-back/pinned-back';
import { DownloadCard } from './features/download-card/download-card';
import { MenuWindow } from './features/menu-window/menu-window';

const PERKS = [
  {
    name: 'Full screen',
    text: 'From the first second',
    icon: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  },
  {
    name: 'Discord',
    text: 'Shows what you play',
    icon: 'M4 5h16v11H11l-5 4v-4H4zM8.5 10.5h7',
  },
  { name: 'Match alerts', text: 'The app icon flashes', icon: 'M13 2L5 13h6l-1 9 9-12h-6z' },
] as const;

const windowPlace = css.raw({
  pos: { _wide: 'absolute' },
  stageX: { _wide: 60 },
  stageY: { _wide: 224 },
  stageW: { base: 340, _wide: 760 },
  '--from': 'calc(var(--across) * -1) var(--up)',
  '--from-scale': 'calc(1 / var(--grown))',
  _flyingBack: {
    _wide: {
      animation:
        'flyBack {durations.flight} {easings.flight} both, fadeOut {durations.pick} {easings.flight} {durations.pick} forwards',
    },
  },
});

@Component({
  selector: 'app-download-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DownloadCard, MenuMoon, MenuWindow, PassingTitle, PinnedBack],
  host: {
    'data-galaxy': '',
    '[class]': 'styles.page',
    '[animate.leave]': 'leaving()',
  },
  template: `
    <main [class]="styles.stage">
      <svg [attr.viewBox]="wholeStage" aria-hidden="true" [class]="styles.orbits">
        <g transform="rotate(-12 450 480)" stroke-width="2">
          <ellipse cx="450" cy="480" rx="700" ry="330" />
          <ellipse cx="450" cy="480" rx="980" ry="500" />
        </g>
      </svg>
      <app-passing-title overline="A window of its own" name="desktop app" [class]="styles.title" />
      <div [class]="styles.planetOnPhones"><app-menu-moon name="desktopApp" /></div>
      <div [style]="fromTheRow" [class]="fliesIn ? styles.windowFromTheRow : styles.windowInPlace">
        <div [class]="styles.floating"><app-menu-window /></div>
      </div>
      <ul role="list" aria-label="What the app adds" [class]="styles.perks">
        @for (perk of perks; track perk.name) {
          <li [class]="styles.perk">
            <svg viewBox="0 0 24 24" aria-hidden="true" stroke-width="2.2" [class]="styles.icon">
              <path [attr.d]="perk.icon" />
            </svg>
            <div>
              <p [class]="styles.perkName">{{ perk.name }}</p>
              <p [class]="styles.perkText">{{ perk.text }}</p>
            </div>
          </li>
        }
      </ul>
      <app-download-card [class]="styles.side" />
      <app-pinned-back [path]="back" />
    </main>
  `,
})
export class DownloadPage {
  private readonly router = inject(Router);
  private readonly previous = previousPage();
  protected readonly back = inject(WayBack).from(this.previous, 'download');
  protected readonly fliesIn = this.previous !== null && hasTheRow(this.previous);
  protected readonly fromTheRow = fromTheRow(DESKTOP_WINDOW);
  protected readonly perks = PERKS;

  protected readonly wholeStage = WHOLE_STAGE;
  protected readonly styles = {
    page: cx(GALAXY_PAGE_STYLES.page, css({ '--planet': '{colors.moon.desktopApp}' })),
    flyingBack: cx(
      'flying-back',
      css(LEAVING_WHERE_IT_IS, { animation: { base: 'fadeOut', _wide: 'fadeOutLast' } }),
    ),
    stage: css({
      pos: 'relative',
      display: 'flex',
      flexDir: 'column',
      gap: '32',
      stageW: { base: 390 },
      w: { _wide: 'stageWidth' },
      maxW: 'full',
      minH: { base: 'screen', _wide: 'stage' },
      stagePt: { base: 214, _wide: 0 },
      stagePb: { base: 40, _wide: 0 },
      px: { base: '20', _wide: '0' },
    }),
    orbits: css(GOES_FIRST, {
      display: { base: 'none', _wide: 'block' },
      pos: 'absolute',
      inset: '0',
      zIndex: 'behind',
      w: 'full',
      h: 'full',
      overflow: 'visible',
      fill: 'none',
      stroke: 'sky.line',
      strokeDasharray: '7 7',
      animationStyle: 'fadeInLater',
    }),
    title: css(GOES_FIRST),
    planetOnPhones: css(GOES_FIRST, {
      display: { _wide: 'none' },
      pos: 'absolute',
      zIndex: 'behind',
      stageX: 334,
      stageY: 164,
      stageW: 32,
      stageH: 32,
      animationStyle: 'pop',
      after: 480,
    }),
    windowFromTheRow: css(windowPlace, { animationStyle: { base: 'rise', _wide: 'flyOut' } }),
    windowInPlace: css(windowPlace, { animationStyle: 'rise', after: 480 }),
    floating: css({
      '--float-time': '9s',
      '--float-to': '0 calc(var(--stage) * -10)',
      animationStyle: 'drift',
      layerStyle: 'floating',
    }),
    perks: css(GOES_FIRST, {
      display: { base: 'none', _wide: 'flex' },
      pos: 'absolute',
      stageX: 60,
      stageY: 766,
      stageW: 774,
      stageGap: 14,
    }),
    perk: css({
      flex: '1',
      display: 'flex',
      alignItems: 'center',
      stageGap: 14,
      py: { base: '16', _short: '8' },
      px: '16',
      rounded: 'mode',
      whiteSpace: 'nowrap',
      bg: 'bg.surface',
      animationStyle: 'rise',
      after: 700,
    }),
    icon: css({
      display: { base: 'block', _short: 'none' },
      flexShrink: '0',
      stageW: 34,
      stageH: 34,
      fill: 'none',
      stroke: 'currentColor',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
    }),
    perkName: css({ textStyle: 'galaxy.row' }),
    perkText: css({ textStyle: 'galaxy.label', fontWeight: 'normal', layerStyle: 'muted' }),
    side: css(GOES_FIRST, {
      pos: { _wide: 'absolute' },
      end: { _wide: 'contentEnd' },
      stageY: { _wide: 130 },
      stageW: { _wide: 490 },
    }),
  };

  constructor() {
    inject(Galaxy).showWhileOpen('download');
    leavesWhereItIs();
    const page = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    inject(DestroyRef).onDestroy(() => {
      if (this.fliesBack()) holdMidway(page);
    });
  }

  protected leaving(): string {
    return this.fliesBack() ? this.styles.flyingBack : FADING_WHERE_IT_IS;
  }

  private fliesBack(): boolean {
    return hasTheRow(this.router.parseUrl(this.router.url));
  }
}
