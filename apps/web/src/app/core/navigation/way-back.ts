import { Injectable, inject } from '@angular/core';
import { Router, type UrlTree } from '@angular/router';
import type { PassingView } from '../galaxy/galaxy';

const START = '/';
const PASSED_THROUGH = new Set(['u', 'replays']);
const LEFT_FOR: Readonly<Record<string, string>> = { welcome: START, rooms: '/multi/rooms' };

export function isPassedThrough(page: UrlTree): boolean {
  return PASSED_THROUGH.has(firstPart(page));
}

export function previousPage(): UrlTree | null {
  return inject(Router).currentNavigation()?.previousNavigation?.finalUrl ?? null;
}

@Injectable({ providedIn: 'root' })
export class WayBack {
  private readonly paths = new Map<PassingView, string>();

  from(previous: UrlTree | null, page: PassingView): string {
    if (previous === null) this.paths.set(page, START);
    else if (!isPassedThrough(previous)) {
      this.paths.set(page, LEFT_FOR[firstPart(previous)] ?? previous.toString());
    }
    return this.paths.get(page) ?? START;
  }
}

function firstPart(page: UrlTree): string {
  return page.root.children['primary']?.segments[0]?.path ?? '';
}
