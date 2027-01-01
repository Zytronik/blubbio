import { Injectable, inject } from '@angular/core';
import { Router, type UrlTree } from '@angular/router';
import type { PassingView, SkyView } from '../galaxy/galaxy';

const START = '/';
const PAGES_WITH_THE_ROW = { '': 'start', welcome: 'welcome' } as const satisfies Readonly<
  Record<string, SkyView>
>;
export type ViewWithTheRow = (typeof PAGES_WITH_THE_ROW)[keyof typeof PAGES_WITH_THE_ROW];
const PASSED_THROUGH = new Set(['u', 'replays']);
const LEFT_FOR: Readonly<Record<string, string>> = { welcome: START, rooms: '/multi/rooms' };

export function hasTheRow(page: UrlTree): boolean {
  return Object.hasOwn(PAGES_WITH_THE_ROW, firstPart(page));
}

export function isPassedThrough(page: UrlTree): boolean {
  return PASSED_THROUGH.has(firstPart(page));
}

export function previousPage(): UrlTree | null {
  return inject(Router).currentNavigation()?.previousNavigation?.finalUrl ?? null;
}

@Injectable({ providedIn: 'root' })
export class WayBack {
  private readonly paths = new Map<string, string>();

  from(previous: UrlTree | null, page: PassingView): string {
    if (previous === null) this.paths.set(page, START);
    else if (!isPassedThrough(previous) && !this.leadsTo(page, previous)) {
      this.paths.set(page, LEFT_FOR[firstPart(previous)] ?? previous.toString());
    }
    return this.paths.get(page) ?? START;
  }

  private leadsTo(page: PassingView, previous: UrlTree): boolean {
    return this.paths.get(firstPart(previous))?.startsWith(`/${page}`) ?? false;
  }
}

function firstPart(page: UrlTree): string {
  return page.root.children['primary']?.segments[0]?.path ?? '';
}
