export interface RoomPlace {
  x: number;
  y: number;
  radius: number;
}

const FIELD = { left: 55, right: 1045, top: 60, bottom: 835 };
const TITLE = { right: 430, bottom: 215 };
const MIDDLE = { x: (FIELD.left + FIELD.right) / 2, y: 470 };
const STEP = 9;
const SMALLEST = 20;
const LARGEST = 130;
const TRIES = 8;

const POINTS = Array.from({ length: (FIELD.right - FIELD.left) / STEP }, (_column, column) =>
  Array.from({ length: (FIELD.bottom - FIELD.top) / STEP }, (_row, row) => ({
    x: FIELD.left + column * STEP,
    y: FIELD.top + row * STEP,
  })),
)
  .flat()
  .map((point) => ({
    ...point,
    away: (point.x - MIDDLE.x) ** 2 + ((point.y - MIDDLE.y) * 1.3) ** 2,
  }))
  .toSorted((a, b) => a.away - b.away);

export function acrossTheField(x: number): number {
  return (x - FIELD.left) / (FIELD.right - FIELD.left);
}

function inTheField(x: number, y: number, radius: number): boolean {
  return (
    x - radius >= FIELD.left &&
    x + radius <= FIELD.right &&
    y - radius >= FIELD.top &&
    y + radius <= FIELD.bottom &&
    Math.hypot(Math.max(0, x - TITLE.right), Math.max(0, y - TITLE.bottom)) >= radius
  );
}

function packed(count: number, radius: number): RoomPlace[] | null {
  const places: RoomPlace[] = [];
  for (const { x, y } of POINTS) {
    if (places.length === count) break;
    if (!inTheField(x, y, radius)) continue;
    if (places.every((other) => Math.hypot(other.x - x, other.y - y) >= 2 * radius)) {
      places.push({ x, y, radius });
    }
  }
  return places.length === count ? places : null;
}

export function placesFor(count: number): readonly RoomPlace[] {
  let best = packed(count, LARGEST);
  if (best) return best;
  let fits = SMALLEST;
  let tooLarge = LARGEST;
  for (let tried = 0; tried < TRIES; tried += 1) {
    const radius = (fits + tooLarge) / 2;
    const places = packed(count, radius);
    if (places) {
      best = places;
      fits = radius;
    } else tooLarge = radius;
  }
  return best ?? [];
}

const GROWS_BY = 24;
const SHRINKS_TO = 0.92;
const NEAR = 1.6;
const ROUNDS = 40;

function keptIn({ x, y, radius }: RoomPlace): RoomPlace {
  const kept = {
    x: Math.min(FIELD.right - radius, Math.max(FIELD.left + radius, x)),
    y: Math.min(FIELD.bottom - radius, Math.max(FIELD.top + radius, y)),
    radius,
  };
  const besides = { x: kept.x - TITLE.right, y: kept.y - TITLE.bottom };
  const away = Math.hypot(Math.max(0, besides.x), Math.max(0, besides.y));
  if (away >= radius) return kept;
  return besides.x > besides.y
    ? { ...kept, x: kept.x + radius - away }
    : { ...kept, y: kept.y + radius - away };
}

export function placesAround(places: readonly RoomPlace[], picked: number): readonly RoomPlace[] {
  const grows = places[picked];
  if (!grows) return places;
  const grown = keptIn({ ...grows, radius: grows.radius + GROWS_BY });
  const around = places.map((place, index) => {
    if (index === picked) return grown;
    const near = Math.hypot(place.x - grown.x, place.y - grown.y) < 2 * NEAR * place.radius;
    return near ? { ...place, radius: place.radius * SHRINKS_TO } : place;
  });
  for (let round = 0; round < ROUNDS; round += 1) {
    for (let a = 0; a < around.length; a += 1) {
      for (let b = a + 1; b < around.length; b += 1) {
        const one = around[a]!;
        const other = around[b]!;
        const apart = Math.hypot(other.x - one.x, other.y - one.y) || 1;
        const overlap = one.radius + other.radius - apart;
        if (overlap <= 0) continue;
        const push = {
          x: ((other.x - one.x) / apart) * overlap,
          y: ((other.y - one.y) / apart) * overlap,
        };
        const share = a === picked ? 0 : b === picked ? 1 : 0.5;
        around[a] = keptIn({ ...one, x: one.x - push.x * share, y: one.y - push.y * share });
        around[b] = keptIn({
          ...other,
          x: other.x + push.x * (1 - share),
          y: other.y + push.y * (1 - share),
        });
      }
    }
    around[picked] = grown;
  }
  return around;
}

type Point = Pick<RoomPlace, 'x' | 'y'>;

const DIRECTIONS: Readonly<Record<string, Point>> = {
  ArrowRight: { x: 1, y: 0 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowDown: { x: 0, y: 1 },
  ArrowUp: { x: 0, y: -1 },
};
const WIDEST_ANGLE = 2;
const SIDEWAYS_COST = 2;

export function isArrow(key: string): boolean {
  return key in DIRECTIONS;
}

export function nextToward(key: string, places: readonly Point[], from: number): number {
  const direction = DIRECTIONS[key];
  const start = places[from];
  if (!direction || !start) return 0;
  let next = from;
  let shortest = Infinity;
  for (const [index, { x, y }] of places.entries()) {
    const ahead = (x - start.x) * direction.x + (y - start.y) * direction.y;
    const sideways = Math.abs((x - start.x) * direction.y) + Math.abs((y - start.y) * direction.x);
    const way = ahead + sideways * SIDEWAYS_COST;
    if (ahead <= 0 || sideways > ahead * WIDEST_ANGLE || way >= shortest) continue;
    next = index;
    shortest = way;
  }
  return next;
}
