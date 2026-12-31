import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { css, cx } from 'styled-system/css';
import { Ball } from '../../ui/ball/ball';

export type MenuMoonName = 'wiki' | 'desktopApp' | 'patchNotes' | 'roadmap' | 'channel' | 'admin';

const root = css({ display: 'block', pos: 'relative', w: 'full', h: 'full' });
const COLORS: Readonly<Record<MenuMoonName, string>> = {
  wiki: css({ color: 'moon.wiki' }),
  desktopApp: css({ color: 'moon.desktopApp' }),
  patchNotes: css({ color: 'moon.patchNotes' }),
  roadmap: css({ color: 'moon.roadmap' }),
  channel: css({ color: 'moon.channel' }),
  admin: css({ color: 'moon.admin' }),
};

@Component({
  selector: 'app-menu-moon',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Ball],
  host: { '[class]': 'look()', 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 100 100" [class]="styles.around">
      @switch (name()) {
        @case ('desktopApp') {
          <ellipse
            cx="50"
            cy="50"
            rx="76"
            ry="62"
            stroke-width="3"
            stroke-dasharray="7 7"
            transform="rotate(-20 50 50)"
            [class]="styles.orbit"
          />
        }
        @case ('patchNotes') {
          <g transform="rotate(-38 50 50)">
            <path
              d="M50 0C92 4 122 26 152 50C122 74 92 96 50 100Z"
              fill="currentColor"
              fill-opacity="0.32"
            />
            <path
              d="M50 16C80 20 104 34 128 50C104 66 80 80 50 84Z"
              fill="currentColor"
              fill-opacity="0.5"
            />
            <circle cx="118" cy="24" r="6" [class]="styles.spark" />
            <circle cx="136" cy="70" r="5" [class]="styles.star" />
            <circle cx="158" cy="42" r="4" fill="currentColor" />
          </g>
        }
        @case ('channel') {
          <circle
            cx="50"
            cy="50"
            r="66"
            stroke-width="3"
            stroke-dasharray="7 7"
            [class]="styles.orbit"
          />
        }
        @case ('admin') {
          <path
            d="M50 -30L69 9L112 2L89 40L112 80L69 82L50 124L31 82L-12 80L11 40L-12 2L31 9Z"
            fill="currentColor"
            fill-opacity="0.45"
          />
        }
      }
    </svg>
    @switch (name()) {
      @case ('wiki') {
        <app-ball>
          <svg:g fill-opacity="0.2" [class]="styles.craters">
            <svg:circle cx="60" cy="52" r="16" />
            <svg:circle cx="26" cy="62" r="9" />
            <svg:circle cx="66" cy="20" r="8" />
            <svg:circle cx="46" cy="84" r="8" />
          </svg:g>
        </app-ball>
      }
      @case ('channel') {
        <div [class]="styles.friend" [style]="friend"><app-ball /><ng-content /></div>
        <div [class]="styles.otherFriend" [style]="otherFriend"><app-ball /></div>
      }
      @default {
        <app-ball />
      }
    }
    <svg viewBox="0 0 100 100" [class]="styles.around">
      @switch (name()) {
        @case ('desktopApp') {
          <g transform="translate(108 4) rotate(35)">
            <rect x="-32" y="-9" width="20" height="18" [class]="styles.panel" />
            <rect x="12" y="-9" width="20" height="18" [class]="styles.panel" />
            <path d="M-14 0H14" stroke-width="5" [class]="styles.line" />
            <rect x="-9" y="-12" width="18" height="24" rx="4" [class]="styles.star" />
          </g>
        }
        @case ('roadmap') {
          <g transform="rotate(-18 50 50)">
            <path
              d="M-32 50a82 24 0 0 0 164 0"
              stroke-width="5"
              stroke-dasharray="9 9"
              [class]="styles.line"
            />
            <circle cx="-26" cy="58" r="10" [class]="styles.done" />
            <circle cx="50" cy="74" r="10" [class]="styles.spark" />
            <circle cx="126" cy="58" r="10" [class]="styles.star" />
          </g>
        }
      }
    </svg>
  `,
})
export class MenuMoon {
  readonly name = input.required<MenuMoonName>();

  protected readonly friend = { left: '-2%', top: '14%', width: '84%', height: '84%' };
  protected readonly otherFriend = { left: '78%', top: '-16%', width: '40%', height: '40%' };
  protected readonly look = computed(() => cx(root, COLORS[this.name()]));
  protected readonly styles = {
    around: css({ pos: 'absolute', inset: '0', w: 'full', h: 'full', overflow: 'visible' }),
    orbit: css({ fill: 'none', stroke: 'sky.name' }),
    line: css({ fill: 'none', stroke: 'sky.star' }),
    star: css({ fill: 'sky.star' }),
    spark: css({ fill: 'sky.spark' }),
    done: css({ fill: 'mode.singleplayer' }),
    panel: css({ fill: 'moon.channel' }),
    craters: css({ fill: 'sky.ink' }),
    friend: css({ pos: 'absolute' }),
    otherFriend: css({ pos: 'absolute', color: 'moon.patchNotes' }),
  };
}
