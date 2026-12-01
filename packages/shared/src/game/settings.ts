/**
 * How messy generated garbage is: how many colors a row uses and how many same-colored pairs it
 * has. Garbage never contains three connected bubbles of one color. `copyClean` reuses the colors
 * of the row below.
 */
export type Messiness = 'copyClean' | 'clean' | 'regular' | 'bad' | 'worst';

export const MESSINESS: Readonly<Record<Messiness, { colors: number; pairs: number }>> = {
  copyClean: { colors: 4, pairs: 3 },
  clean: { colors: 4, pairs: 3 },
  regular: { colors: 5, pairs: 1 },
  bad: { colors: 5, pairs: 0 },
  worst: { colors: 7, pairs: 0 },
};

/** The rules of a game mode, the same for every player in it */
export interface GameSettings {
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
  /** Bubbles shown in the queue */
  previewSize: number;
  /** Bubbles dealt per bag: every color once before any repeats */
  bagSize: number;
  /** Connected bubbles of one color that clear */
  clearSize: number;
  /** Whether bubbles cut off from the top fall after a clear */
  dropFloating: boolean;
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
  columns: 8,
  rows: 15,
  deathRows: 3,
  colors: 7,
  minAngle: 12,
  maxAngle: 168,
  flightHitbox: 0.8,
  previewSize: 5,
  bagSize: 10,
  clearSize: 3,
  // Without an opponent, drops reward piling onto one pair and clearing it: no decisions left.
  dropFloating: false,
  prefillRows: 0,
  prefillMessiness: 'worst',
  refillRows: 6,
  refillMessiness: 'worst',
  garbageMessiness: 'regular',
  garbageDelay: 4000,
  maxGarbageAtOnce: 3,
  clearTarget: 100,
};

/** How a player likes to aim: their own choice, whatever the mode */
export interface HandlingSettings {
  /** Degrees per second; whole numbers keep the angle exact */
  aimSpeed: number;
  /** While holding precise aim */
  preciseAimSpeed: number;
}

export const DEFAULT_HANDLING: HandlingSettings = {
  aimSpeed: 60,
  preciseAimSpeed: 1,
};
