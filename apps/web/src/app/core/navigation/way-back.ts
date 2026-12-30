import { Injectable } from '@angular/core';
import type { UrlTree } from '@angular/router';

const START = '/';
const PASSED_THROUGH = new Set(['u', 'replays']);
const LEFT_FOR: Readonly<Record<string, string>> = { welcome: START, rooms: '/multi/rooms' };

export function isPassedThrough(page: UrlTree): boolean {
  return PASSED_THROUGH.has(firstPart(page));
}

@Injectable({ providedIn: 'root' })
export class WayBack {
  private path = START;

  from(previous: UrlTree | null): string {
    if (previous === null) this.path = START;
    else if (!isPassedThrough(previous)) {
      this.path = LEFT_FOR[firstPart(previous)] ?? previous.toString();
    }
    return this.path;
  }
}

function firstPart(page: UrlTree): string {
  return page.root.children['primary']?.segments[0]?.path ?? '';
}
