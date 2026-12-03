import { type ControlAction } from '@blubbio/shared';
import {
  type AimControl,
  type GameEvent,
  type GameInput,
  type GameSettings,
  type GameState,
  type HandlingSettings,
  type Replay,
  GAME_RULES_VERSION,
  advance,
  createGame,
  step,
} from '@blubbio/game';
import type { ActionEvent } from './keyboard';

const AIM_CONTROLS: Partial<Record<ControlAction, AimControl>> = {
  aimLeft: 'left',
  aimRight: 'right',
  aimToggle: 'toggle',
};

/** Actions the engine takes as they are; the rest are aim keys or the page's to handle */
type GameButton = 'center' | 'mirror' | 'shoot' | 'hold';

function isGameButton(action: ControlAction): action is GameButton {
  return action === 'center' || action === 'mirror' || action === 'shoot' || action === 'hold';
}

/**
 * One player's game on this device: the countdown, then the engine fed with the player's actions
 * and the clock. Game time is whole ms since the countdown ended, on the `performance.now()` clock.
 */
export class GameSession {
  state!: GameState;
  private seed = 0;
  /** Every input the engine took, for the replay */
  private inputs: GameInput[] = [];
  /** `performance.now()` at which game time 0 begins */
  private startsAt = 0;
  private started = false;
  /** Aim keys held right now, also during the countdown */
  private readonly held = new Set<AimControl>();

  constructor(
    private readonly settings: GameSettings,
    private readonly handling: HandlingSettings,
    private readonly countdown: number,
    now: number,
  ) {
    this.restart(now);
  }

  /** A new game with new bubbles, after a new countdown */
  restart(now: number): void {
    this.seed = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
    this.inputs = [];
    this.state = createGame(this.settings, this.handling, this.seed);
    this.startsAt = now + this.countdown;
    this.started = false;
  }

  /** Ms left in the countdown, 0 once the game runs */
  countdownLeft(now: number): number {
    return Math.max(0, this.startsAt - now);
  }

  gameTime(now: number): number {
    return Math.max(0, Math.floor(now - this.startsAt));
  }

  /** Feeds one action to the game; actions during the countdown only count as held keys. */
  act({ action, pressed, time }: ActionEvent): GameEvent[] {
    const aim = AIM_CONTROLS[action];
    if (aim !== undefined) {
      if (pressed) this.held.add(aim);
      else this.held.delete(aim);
    }
    if (!this.isRunning(time)) return [];
    const events = this.start();
    // A key event can be timed just before the last frame the game was advanced to.
    const t = Math.max(this.state.t, this.gameTime(time));
    if (aim !== undefined) {
      events.push(...this.apply({ t, type: pressed ? 'press' : 'release', control: aim }));
    } else if (pressed && isGameButton(action)) {
      events.push(...this.apply({ t, type: action }));
    }
    return events;
  }

  /** Brings the game up to `now`: garbage lands on its own. Call it every frame. */
  update(now: number): GameEvent[] {
    if (!this.isRunning(now)) return [];
    const events = this.start();
    const result = advance(this.state, Math.max(this.state.t, this.gameTime(now)));
    this.state = result.state;
    return [...events, ...result.events];
  }

  private isRunning(now: number): boolean {
    return now >= this.startsAt && this.state.status === 'playing';
  }

  /** Keys held through the countdown take effect the moment it ends. */
  private start(): GameEvent[] {
    if (this.started) return [];
    this.started = true;
    return [...this.held].flatMap((control) => this.apply({ t: 0, type: 'press', control }));
  }

  /** Everything needed to play this game again, as far as it got */
  replay(): Replay {
    return {
      rulesVersion: GAME_RULES_VERSION,
      settings: this.settings,
      handling: this.handling,
      seed: this.seed,
      inputs: [...this.inputs],
      duration: this.state.endedAt ?? this.state.t,
    };
  }

  private apply(input: GameInput): GameEvent[] {
    this.inputs.push(input);
    const result = step(this.state, input);
    this.state = result.state;
    return result.events;
  }
}
