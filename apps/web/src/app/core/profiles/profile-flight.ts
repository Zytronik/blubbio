import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import type { PublicProfile } from '@blubbio/shared';
import { WIDE_SCREEN } from '../../../../theme/screens';
import { type Spot, onScreen } from '../galaxy/galaxy';
import { type Pose, poseOf } from '../motion/fly';
import { reducedMotion } from '../motion/reduced-motion';
import { isPassedThrough } from '../navigation/way-back';

export type FlyingPart = 'picture' | 'name' | 'ranked' | 'sprint' | 'highscore' | 'survival';
type FlyingParts = ReadonlyMap<FlyingPart, HTMLElement>;

export interface Departure {
  profile: PublicProfile;
  from: ReadonlyMap<FlyingPart, Pose>;
}

export interface Opener {
  picture: HTMLElement | undefined;
  isTheBadge: boolean;
}

interface Home {
  page: string;
  username: string;
  avatarUrl: string | null;
  spot: Spot;
  hasPicture: boolean;
  toTheBadge: boolean;
}

export interface Homecoming extends Home {
  from: Pose;
}

const FLIES_ON_A_PHONE: ReadonlySet<FlyingPart> = new Set(['picture']);

@Injectable({ providedIn: 'root' })
export class ProfileFlight {
  private readonly router = inject(Router);
  private opened: Omit<Home, 'avatarUrl'> | null = null;
  private home: Home | null = null;
  private readonly leftFor = signal<Departure | null>(null);
  private readonly comingHome = signal<Homecoming | null>(null);
  readonly homeward = this.comingHome.asReadonly();

  openedAt(link: Element, username: string, { picture, isTheBadge }: Opener): void {
    this.opened =
      scrollY === 0
        ? {
            page: this.router.url,
            username,
            spot: picture ? onScreen(picture) : startOf(link),
            hasPicture: picture !== undefined,
            toTheBadge: isTheBadge,
          }
        : null;
  }

  leaveFor(profile: PublicProfile, parts: FlyingParts): void {
    if (!isPassedThrough(this.router.parseUrl(this.router.url))) {
      this.home = this.opened && { ...this.opened, avatarUrl: profile.avatarUrl };
    }
    this.comingHome.set(null);
    if (reducedMotion()) return;
    const isWide = matchMedia(WIDE_SCREEN).matches;
    const flying = [...parts].filter(([part]) => isWide || FLIES_ON_A_PHONE.has(part));
    this.leftFor.set({
      profile,
      from: new Map(flying.map(([part, element]) => [part, poseOf(element)])),
    });
  }

  arrivalAt(username: string): Departure | null {
    const departure = this.leftFor();
    return departure?.profile.username === username ? departure : null;
  }

  arrivedAt(username: string): void {
    if (this.arrivalAt(username) === null) this.leave();
  }

  leave(): void {
    this.leftFor.set(null);
  }

  flyHome(username: string, picture: HTMLElement): boolean {
    const { home } = this;
    this.home = null;
    if (home?.username !== username || reducedMotion()) return false;
    if (home.page !== this.router.url && !home.toTheBadge) return false;
    this.comingHome.set({ ...home, from: poseOf(picture) });
    return true;
  }

  landed(homecoming: Homecoming): void {
    this.comingHome.update((current) => (current === homecoming ? null : current));
  }
}

function startOf(link: Element): Spot {
  const { left, top, height } = link.getBoundingClientRect();
  return { x: left + height / 2, y: top + height / 2, size: height };
}
