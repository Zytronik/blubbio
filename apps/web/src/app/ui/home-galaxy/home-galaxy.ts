import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { css } from 'styled-system/css';

let galaxies = 0;

const TILT = -14;
const SIZE = 260;
const SQUASH = 0.4;
const DROP = 14;
const CUT = 121;
const ABOVE_THE_DISC = `M${-CUT} ${DROP}A${CUT} ${CUT * SQUASH} 0 0 0 ${CUT} ${DROP}V-140H${-CUT}Z`;
const SPIRAL_WIDTH = (100 * 3200) / SIZE;

const fading = css.raw({
  transitionProperty: 'opacity',
  transitionDuration: 'flight',
  transitionTimingFunction: 'flight',
});

@Component({
  selector: 'app-home-galaxy',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[class]': 'styles.root' },
  template: `
    <div [class]="styles.plane">
      <div [class]="styles.turning">
        <img src="/images/spiral.svg" alt="" [class]="styles.spiral" />
      </div>
    </div>
    <svg [attr.viewBox]="box" text-anchor="middle" [class]="styles.drawing">
      <clipPath [attr.id]="clipId">
        <path [attr.transform]="tilt" [attr.d]="aboveTheDisc" />
      </clipPath>
      <g [attr.clip-path]="'url(#' + clipId + ')'">
        <circle r="120" [class]="styles.core" />
        <path
          d="M96 -72A120 120 0 0 1 -91.3 77.9A124.8 124.8 0 0 0 96 -72Z"
          [class]="styles.shade"
        />
        <circle cx="-31.2" cy="-93.6" r="10.8" [class]="styles.shine" />
        <circle r="118" stroke-width="4" [class]="styles.rim" />
      </g>
      <g [attr.transform]="tilt" [class]="named() ? styles.shown : styles.hidden">
        <text y="21.5" font-size="62" letter-spacing="-0.03em" [class]="styles.name">blubb</text>
        <text y="43" font-size="17" [class]="styles.name">.io</text>
      </g>
    </svg>
  `,
})
export class HomeGalaxy {
  readonly named = input(true);

  protected readonly clipId = `above-the-disc-${galaxies++}`;
  protected readonly box = `${-SIZE / 2} ${-SIZE / 2} ${SIZE} ${SIZE}`;
  protected readonly aboveTheDisc = ABOVE_THE_DISC;
  protected readonly tilt = `rotate(${TILT})`;

  protected readonly styles = {
    root: css({ display: 'block', pos: 'relative', w: 'full', h: 'full', color: 'sky.star' }),
    plane: css({
      pos: 'absolute',
      inset: '0',
      transform: `rotate(${TILT}deg) translateY(${(100 * DROP) / SIZE}%) scaleY(${SQUASH})`,
    }),
    turning: css({
      '--turn': '300s',
      display: 'grid',
      gridTemplate: '100% / 100%',
      placeItems: 'center',
      w: 'full',
      h: 'full',
      animationStyle: 'turn',
    }),
    spiral: css({
      w: `[${SPIRAL_WIDTH}%]`,
      h: `[${SPIRAL_WIDTH}%]`,
      maxW: 'none',
    }),
    drawing: css({ pos: 'absolute', inset: '0', w: 'full', h: 'full', overflow: 'visible' }),
    core: css({ fill: 'sky.core' }),
    shade: css({ fill: 'sky.shade' }),
    shine: css({ fill: 'sky.name' }),
    rim: css({ fill: 'none', stroke: 'sky.rim' }),
    shown: css(fading),
    hidden: css(fading, { opacity: 'hidden' }),
    name: css({ fill: 'sky.star', textStyle: 'galaxy.logo' }),
  };
}
