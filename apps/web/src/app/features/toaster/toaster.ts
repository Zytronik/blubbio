import {
  ChangeDetectionStrategy,
  Component,
  type ElementRef,
  afterRenderEffect,
  inject,
  viewChild,
} from '@angular/core';
import { css } from 'styled-system/css';
import { ToastMessage } from '../toast/toast';
import { glide } from '../../core/motion/glide';
import { ToastStore } from '../../core/toasts/toast.store';

@Component({
  selector: 'app-toaster',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ToastMessage],
  host: { '(window:resize)': 'measure()' },
  template: `
    <div #stack data-galaxy [class]="styles.stack" aria-live="polite">
      @for (toast of toasts.toasts(); track toast.id) {
        <div [class]="styles.place" [animate.leave]="styles.leaving">
          <app-toast
            [class]="styles.toast"
            [toast]="toast"
            (dismissed)="toasts.dismiss(toast.id)"
          />
        </div>
      }
    </div>
  `,
})
export class Toaster {
  protected readonly toasts = inject(ToastStore);
  private readonly stack = viewChild.required<ElementRef<HTMLElement>>('stack');
  private aboveFloor: ReadonlyMap<Element, number> = new Map();

  protected readonly styles = {
    stack: css({
      pos: 'fixed',
      insetX: '16',
      insetBlockEnd: '16',
      zIndex: 'toast',
      display: 'flex',
      flexDir: 'column',
      alignItems: 'flex-end',
      pointerEvents: 'none',
    }),
    place: css({ display: 'flex', alignItems: 'flex-end' }),
    toast: css({ paddingBlockStart: '16' }),
    leaving: css({ h: '0', animation: 'toRight' }),
  };

  constructor() {
    afterRenderEffect(() => {
      this.toasts.toasts();
      this.onceLeavingToastsCollapse(() => this.glideToTheirPlaces());
    });
  }

  private onceLeavingToastsCollapse(run: () => void): void {
    queueMicrotask(run);
  }

  protected measure(): void {
    const stack = this.stack().nativeElement;
    const floor = stack.getBoundingClientRect().bottom;
    this.aboveFloor = new Map(
      [...stack.children].map((place) => [place, floor - place.getBoundingClientRect().bottom]),
    );
  }

  private glideToTheirPlaces(): void {
    const before = this.aboveFloor;
    this.measure();
    for (const [place, height] of this.aboveFloor) {
      const moved = height - (before.get(place) ?? height);
      const [toast] = place.children;
      if (moved && toast)
        glide(toast, { transform: [`translateY(${moved}px)`, 'none'], composite: 'add' });
    }
  }
}
