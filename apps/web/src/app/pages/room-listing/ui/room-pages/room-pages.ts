import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  viewChildren,
} from '@angular/core';
import { css } from 'styled-system/css';
import { MenuSound } from '../../../../core/audio/menu-sound';
import { GOES_FIRST } from '../../../../core/galaxy/galaxy-page';

export type Way = 1 | -1;

const turn = css.raw(GOES_FIRST, {
  display: 'grid',
  placeItems: 'center',
  stageW: { base: 44, _wide: 56 },
  stageH: { base: 44, _wide: 56 },
  pos: { _wide: 'absolute' },
  stageY: { _wide: 442 },
  rounded: 'full',
  cursor: 'pointer',
  animationStyle: 'pop',
  transitionProperty: 'scale',
  transitionDuration: 'pick',
  transitionTimingFunction: 'spring',
  _hover: { scale: '1.15' },
});
const dot = css.raw({
  w: '12',
  h: '12',
  rounded: 'full',
  borderWidth: 'thick',
  borderStyle: 'solid',
  borderColor: 'fg.default',
  transitionProperty: 'background-color',
  transitionDuration: 'pick',
});
const PREVIOUS = {
  way: -1,
  label: 'Previous rooms',
  triangle: 'M28 7v26L8 20z',
  place: css(turn, {
    gridColumn: '1',
    gridRow: '1',
    justifySelf: 'end',
    stageX: { _wide: 2 },
  }),
} as const;
const MORE = {
  way: 1,
  label: 'More rooms',
  triangle: 'M12 7v26L32 20z',
  place: css(turn, { gridColumn: '3', gridRow: '1', stageX: { _wide: 992 } }),
} as const;

@Component({
  selector: 'app-room-pages',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuSound],
  host: { '[class]': 'styles.root' },
  template: `
    <nav aria-label="Pages of rooms" [class]="styles.pages">
      @for (arrow of arrows(); track arrow.way) {
        <button
          #button
          type="button"
          appMenuSound
          [attr.aria-label]="arrow.label"
          [class]="arrow.place"
          (click)="turn(arrow.way)"
        >
          <svg viewBox="0 0 40 40" aria-hidden="true" [class]="styles.triangle">
            <path [attr.d]="arrow.triangle" transform="translate(4 4)" [class]="styles.shadow" />
            <path [attr.d]="arrow.triangle" />
          </svg>
        </button>
      }
      <span role="img" [attr.aria-label]="name()" [class]="styles.dots">
        @for (dot of dots(); track $index) {
          <span [class]="dot === page() ? styles.dotHere : styles.dot"></span>
        }
      </span>
    </nav>
  `,
})
export class RoomPages {
  readonly page = input.required<number>();
  readonly pages = input.required<number>();
  readonly turned = output<Way>();

  private readonly injector = inject(Injector);
  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('button');

  protected readonly arrows = computed(() => [
    ...(this.page() > 0 ? [PREVIOUS] : []),
    ...(this.page() < this.pages() - 1 ? [MORE] : []),
  ]);
  protected readonly dots = computed(() => Array.from({ length: this.pages() }, (_dot, at) => at));
  protected readonly name = computed(() => `Page ${this.page() + 1} of ${this.pages()}`);

  protected readonly styles = {
    root: css({ display: 'contents' }),
    pages: css({
      display: { base: 'grid', _wide: 'contents' },
      gridTemplateColumns: '1fr auto 1fr',
      alignItems: 'center',
      gap: '20',
      stagePb: { base: 32, _wide: 0 },
    }),
    triangle: css({
      w: 'full',
      h: 'full',
      overflow: 'visible',
      fill: 'fg.default',
      stroke: 'fg.default',
      strokeWidth: 'thick',
      strokeLinejoin: 'round',
    }),
    shadow: css({ fill: '[var(--planet)]', stroke: '[var(--planet)]' }),
    dots: css(GOES_FIRST, {
      gridColumn: '2',
      gridRow: '1',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '8',
      pos: { _wide: 'absolute' },
      stageX: { _wide: 300 },
      stageW: { _wide: 500 },
      insetBlockEnd: { _wide: '32' },
      h: 'control',
      animationStyle: 'rise',
    }),
    dot: css(dot),
    dotHere: css(dot, { bg: 'fg.default' }),
  };

  protected turn(way: Way): void {
    this.turned.emit(way);
    afterNextRender(() => this.focusWhatIsLeft(), { injector: this.injector });
  }

  private focusWhatIsLeft(): void {
    if (document.activeElement === document.body) this.buttons()[0]?.nativeElement.focus();
  }
}
