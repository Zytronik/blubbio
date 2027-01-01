import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  inject,
  input,
  model,
  signal,
  viewChildren,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { MenuSound } from '../../core/audio/menu-sound';
import { Galaxy } from '../../core/galaxy/galaxy';
import { SWELLS_SOFTLY } from '../../core/galaxy/galaxy-page';
import { hasLanded } from '../../core/galaxy/has-landed';
import type { LinkPlace } from '../../core/galaxy/sky-map';
import { dialogOpen, isTextField } from '../../core/navigation/back-key';
import { FirstTapPicks } from '../../core/navigation/first-tap-picks';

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
  stagePt: 12,
  whiteSpace: 'nowrap',
  textStyle: 'galaxy.planet',
  layerStyle: 'overStars',
  transform: 'scale(0.8)',
  transformOrigin: 'top',
  transitionProperty: 'transform',
  transitionDuration: 'pick',
  transitionTimingFunction: 'var(--swell, {easings.spring})',
});
const belowTheGlow = css.raw({
  transform: {
    base: 'translateY(calc(var(--narrow-size) * (var(--picked-reach) - var(--reach))))',
    _wide: 'translateY(calc(var(--wide-size) * (var(--picked-reach) - var(--reach))))',
  },
});

@Component({
  selector: 'app-planet-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FirstTapPicks, MenuSound, RouterLink],
  template: `
    <nav [attr.aria-label]="label()" [class]="galaxy.settled() ? '' : swellsSoftly">
      @for (planet of planets(); track planet.name; let index = $index) {
        <a
          #link
          appMenuSound
          [routerLink]="planet.path"
          [class]="styles.link"
          [style]="planet.place"
          [style.--after]="480 + index * 60 + 'ms'"
          [appFirstTapPicks]="picked() === planet.name"
          (firstTap)="pick(planet.name)"
          (pointermove)="point(planet.name, link, $event)"
          (focus)="pick(planet.name)"
        >
          <span
            [class]="
              galaxy.arrived() && picked() === planet.name ? styles.pickedLabel : styles.label
            "
          >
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

  protected readonly galaxy = inject(Galaxy);
  protected readonly swellsSoftly = SWELLS_SOFTLY;
  private readonly pointedEarly = signal<{ name: T; link: HTMLElement } | null>(null);
  private readonly links = viewChildren<ElementRef<HTMLAnchorElement>>('link');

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
    label: css(label),
    pickedLabel: css(label, belowTheGlow),
    tag: css({
      display: { base: 'none', _wide: 'block' },
      textStyle: 'galaxy.overline',
      layerStyle: 'muted',
    }),
  };

  constructor() {
    effect(() => {
      const pointed = this.pointedEarly();
      if (pointed && this.galaxy.arrived()) this.pointTo(pointed.name, pointed.link);
    });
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
    const link = links[at];
    if (link && !event.repeat && hasLanded(link)) link.click();
  }

  protected point(name: T, link: HTMLElement, { pointerType }: PointerEvent): void {
    if (pointerType === 'touch') return;
    if (this.galaxy.arrived()) this.pointTo(name, link);
    else this.pointedEarly.set({ name, link });
  }

  protected pick(name: T): void {
    this.pointedEarly.set(null);
    this.picked.set(name);
  }

  private pointTo(name: T, link: HTMLElement): void {
    this.pick(name);
    const focused = document.activeElement;
    if (this.links().some(({ nativeElement }) => nativeElement === focused)) link.focus();
  }
}
