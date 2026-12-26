import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  input,
  model,
  viewChildren,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { MenuSound } from '../../core/audio/menu-sound';
import { hasLanded } from '../../core/galaxy/has-landed';
import type { LinkPlace } from '../../core/galaxy/sky-map';
import { dialogOpen, isTextField } from '../../core/navigation/back-key';

const STEPS: Readonly<Record<string, number>> = { ArrowRight: 1, ArrowLeft: -1 };

export interface PlanetLink<T> {
  name: T;
  label: string;
  tag?: string;
  path: string;
  place: LinkPlace;
}

const label = css.raw({
  pos: 'absolute',
  insetX: '0',
  insetBlockStart: 'calc(token(sizes.full) * var(--reach))',
  display: 'flex',
  flexDir: 'column',
  alignItems: 'center',
  gap: '4',
  whiteSpace: 'nowrap',
  textStyle: 'galaxy.planet',
  transform: 'scale(0.8)',
  transformOrigin: 'top',
  transitionProperty: 'transform',
  transitionDuration: 'pick',
  transitionTimingFunction: 'spring',
});
const far = css.raw(label, { stagePt: 28 });
const near = css.raw(label, { stagePt: { base: 12, _wide: 26 } });
const belowTheGlow = css.raw({
  transform: {
    base: 'translateY(calc(var(--narrow-size) * (1.25 - var(--reach))))',
    _wide: 'translateY(calc(var(--wide-size) * (1.25 - var(--reach))))',
  },
});

@Component({
  selector: 'app-planet-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuSound, RouterLink],
  template: `
    <nav [attr.aria-label]="label()">
      @for (planet of planets(); track planet.name; let index = $index) {
        <a
          #link
          appMenuSound
          [routerLink]="planet.path"
          [class]="styles.link"
          [style]="planet.place"
          [style.--after]="480 + index * 60 + 'ms'"
          (pointerdown)="touch(planet.name, $event)"
          (pointercancel)="touched = null"
          (pointermove)="point(planet.name, link, $event)"
          (focus)="picked.set(planet.name)"
        >
          <span [class]="styles.labels[labels()][picked() === planet.name ? 'picked' : 'resting']">
            {{ planet.label }}
            @if (planet.tag; as tag) {
              <span [class]="styles.tag">{{ tag }}</span>
            }
          </span>
        </a>
      }
    </nav>
  `,
})
export class PlanetNav<T extends string> {
  readonly label = input.required<string>();
  readonly planets = input.required<readonly PlanetLink<T>[]>();
  readonly picked = model.required<T>();
  readonly labels = input<'far' | 'near'>('far');

  private readonly links = viewChildren<ElementRef<HTMLAnchorElement>>('link');
  protected touched: T | null = null;

  protected readonly styles = {
    link: css({
      pos: 'absolute',
      start: '0',
      insetBlockStart: '0',
      translate: { base: 'var(--narrow)', _wide: 'var(--wide)' },
      w: { base: 'var(--narrow-size)', _wide: 'var(--wide-size)' },
      h: { base: 'var(--narrow-size)', _wide: 'var(--wide-size)' },
      rounded: 'full',
      animationStyle: 'pop',
      _focusVisible: { ring: 'none' },
    }),
    labels: {
      far: { resting: css(far), picked: css(far, { transform: 'translateY(12%)' }) },
      near: { resting: css(near), picked: css(near, belowTheGlow) },
    },
    tag: css({
      display: { base: 'none', _wide: 'block' },
      textStyle: 'galaxy.overline',
      layerStyle: 'muted',
    }),
  };

  constructor() {
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.addEventListener(
      'click',
      (event) => this.pickBeforeOpening(event),
      { capture: true },
    );
  }

  onKey(event: KeyboardEvent): void {
    if (dialogOpen() || isTextField(event.target)) return;
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    const links = this.links().map(({ nativeElement }) => nativeElement);
    const at = this.planets().findIndex(({ name }) => name === this.picked());
    const step = STEPS[event.key];
    if (step !== undefined) {
      links[(at + step + links.length) % links.length]?.focus();
      event.preventDefault();
      return;
    }
    const onAPlanet = links.some((link) => link === event.target);
    if (event.key !== 'Enter' || (event.target !== document.body && !onAPlanet)) return;
    event.preventDefault();
    this.touched = null;
    const link = links[at];
    if (link && !event.repeat && hasLanded(link)) link.click();
  }

  protected touch(name: T, { pointerType }: PointerEvent): void {
    this.touched = pointerType === 'touch' && this.picked() !== name ? name : null;
  }

  protected point(name: T, link: HTMLElement, { pointerType }: PointerEvent): void {
    if (pointerType === 'touch') return;
    this.picked.set(name);
    const focused = document.activeElement;
    if (this.links().some(({ nativeElement }) => nativeElement === focused)) link.focus();
  }

  private pickBeforeOpening(event: MouseEvent): void {
    if (this.touched === null) return;
    event.preventDefault();
    event.stopPropagation();
    this.picked.set(this.touched);
    this.touched = null;
  }
}
