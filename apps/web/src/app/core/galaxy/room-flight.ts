import { Injectable } from '@angular/core';
import { isRecord } from '@blubbio/shared';
import { readJson, removeStored, writeJson } from '../storage/storage';
import type { PerformanceTime } from '../time/performance-time';
import { type Spot, onScreen } from './galaxy';
import { STAGE } from '../../../../theme/screens';

const KEY = 'blubbio.openedRoom';

export interface RoomPlaces {
  planet: Spot;
  moons: ReadonlyMap<string, Spot>;
}

interface Arrival extends RoomPlaces {
  at: PerformanceTime;
}

@Injectable({ providedIn: 'root' })
export class RoomFlight {
  private arriving: Arrival | null = null;
  private wayBack: RoomPlaces | null = null;
  private inOrbit = false;

  get arrival(): Arrival | null {
    return this.arriving;
  }

  get home(): RoomPlaces | null {
    return this.wayBack;
  }

  get landsInOrbit(): boolean {
    return this.inOrbit;
  }

  leaveFor(roomId: string, arrival: Arrival, home: RoomPlaces): void {
    this.arriving = arrival;
    this.wayBack = home;
    writeJson(KEY, { id: roomId, planet: home.planet, moons: [...home.moons] }, 'session');
  }

  enter(roomId: string): void {
    this.wayBack ??= storedHome(roomId);
  }

  landed(): void {
    this.arriving = null;
  }

  leave(): void {
    this.landed();
    this.inOrbit = !!this.wayBack?.moons.size;
    this.wayBack = null;
    removeStored(KEY, 'session');
  }
}

export function onStage(element: Element): Spot {
  const { x, y, size } = onScreen(element);
  const { left, top, unit } = stageAround(element);
  return { x: (x - left) / unit, y: (y - top) / unit, size: size / unit };
}

export function offStage({ x, y, size }: Spot, element: Element): Spot {
  const { left, top, unit } = stageAround(element);
  return { x: left + x * unit, y: top + y * unit, size: size * unit };
}

function stageAround(element: Element): { left: number; top: number; unit: number } {
  const stage = element.closest('main') ?? document.body;
  const { left, top, width } = stage.getBoundingClientRect();
  return { left, top, unit: width / STAGE.width };
}

function isSpot(value: unknown): value is Spot {
  return isRecord(value) && ['x', 'y', 'size'].every((key) => Number.isFinite(value[key]));
}

function storedHome(roomId: string): RoomPlaces | null {
  const stored = readJson(KEY, 'session');
  if (!isRecord(stored) || stored['id'] !== roomId || !isSpot(stored['planet'])) return null;
  const moons: unknown[] = Array.isArray(stored['moons']) ? stored['moons'] : [];
  return {
    planet: stored['planet'],
    moons: new Map(
      moons.flatMap((moon) => {
        const [username, spot]: unknown[] = Array.isArray(moon) ? moon : [];
        return typeof username === 'string' && isSpot(spot) ? [[username, spot] as const] : [];
      }),
    ),
  };
}
