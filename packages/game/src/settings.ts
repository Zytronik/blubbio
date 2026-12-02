/**
 * How messy generated garbage is: how many colors a row uses and how many same-colored pairs it
 * has. Garbage never contains three connected bubbles of one color. `copyClean` reuses the colors
 * of the row below. `v1` is the first version's garbage, kept to compare: one pair at a random spot
 * and random colors around it, blind to the row below, so triples can happen.
 */
export type Messiness = 'copyClean' | 'clean' | 'regular' | 'bad' | 'worst' | 'v1';

export const MESSINESS: Readonly<Record<Messiness, { colors: number; pairs: number }>> = {
  copyClean: { colors: 4, pairs: 3 },
  clean: { colors: 4, pairs: 3 },
  regular: { colors: 5, pairs: 1 },
  bad: { colors: 5, pairs: 0 },
  worst: { colors: 7, pairs: 0 },
  v1: { colors: 7, pairs: 1 },
};

/**
 * What happens to bubbles cut off from the top after a clear: they `stay`, they `drop`, or they
 * drop and `count` toward the clear target like cleared bubbles.
 */
export type Floating = 'stay' | 'drop' | 'count';

/**
 * The rules every mode shares: what makes it this game. Fixed, though a custom lobby may one day
 * change them.
 */
export interface GameRules {
  /** Bubbles in a full row; the rows in between hold one less */
  columns: number;
  /** Rows a bubble may rest in without killing you */
  rows: number;
  /** Rows below those: a bubble that stays there kills you */
  deathRows: number;
  colors: number;
  /** Degrees, 90 is straight up and more is further left */
  minAngle: number;
  maxAngle: number;
  /**
   * Radius of a flying bubble's hitbox, 1 being a bubble on the board. Smaller lets shots slip
   * through tighter gaps; the board's bubbles keep their full size.
   */
  flightHitbox: number;
  /** Bubbles dealt per bag: every color once before any repeats */
  bagSize: number;
  /** Connected bubbles of one color that clear */
  clearSize: number;
}

export const DEFAULT_RULES: GameRules = {
  columns: 8,
  rows: 15,
  deathRows: 3,
  colors: 7,
  minAngle: 12,
  maxAngle: 168,
  flightHitbox: 0.35,
  bagSize: 10,
  clearSize: 3,
};

/** A game mode: its own settings on top of the rules, the same for every player in it */
export interface GameSettings {
  rules: GameRules;
  /** Bubbles shown in the queue */
  previewSize: number;
  floating: Floating;
  prefillRows: number;
  prefillMessiness: Messiness;
  /** Keep this many top rows filled by queueing garbage; 0 turns it off */
  refillRows: number;
  refillMessiness: Messiness;
  /** Garbage sent by opponents */
  garbageMessiness: Messiness;
  /** Ms between garbage landings */
  garbageDelay: number;
  /** Most garbage rows that land at once */
  maxGarbageAtOnce: number;
  /** Cleared bubbles that win the game, `null` for none */
  clearTarget: number | null;
}

export const SPRINT_SETTINGS: GameSettings = {
  rules: DEFAULT_RULES,
  previewSize: 5,
  floating: 'count',
  prefillRows: 7,
  prefillMessiness: 'v1',
  refillRows: 2,
  refillMessiness: 'v1',
  garbageMessiness: 'v1',
  garbageDelay: 1000,
  maxGarbageAtOnce: 3,
  clearTarget: 100,
};

/** How a player likes to aim: their own choice, whatever the mode */
export interface HandlingSettings {
  /** Degrees per second; whole numbers keep the angle exact */
  aimSpeed: number;
  /**
   * Degrees per second while the aim toggle is held: slower for precise aiming, or faster when
   * precise is the default
   */
  toggleAimSpeed: number;
}

export const DEFAULT_HANDLING: HandlingSettings = {
  aimSpeed: 60,
  toggleAimSpeed: 1,
};
