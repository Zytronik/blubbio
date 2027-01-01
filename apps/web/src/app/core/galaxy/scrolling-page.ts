import { DestroyRef, ElementRef, inject } from '@angular/core';
import { css } from 'styled-system/css';
import { LEAVING } from './galaxy-page';

export const LEAVING_WHERE_IT_IS = css.raw(LEAVING, { insetBlockStart: '[var(--scrolled)]' });
export const FADING_WHERE_IT_IS = css(LEAVING_WHERE_IT_IS, { animation: 'fadeOut' });

export function leavesWhereItIs(): void {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  inject(DestroyRef).onDestroy(() => host.style.setProperty('--scrolled', `${-scrollY}px`));
}
