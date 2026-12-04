import type { ControlAction } from '@blubbio/shared';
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

type GameButton = 'center' | 'mirror' | 'shoot' | 'hold';

function isGameButton(action: ControlAction): action is GameButton {
  return action === 'center' || action === 'mirror' || action === 'shoot' || action === 'hold';
}

export class GameSession {
  state!: GameState;
  private seed = 0;
  private inputs: GameInput[] = [];
  private startsAt = 0;
  private started = false;
  private readonly held = new Set<AimControl>();

  constructor(
    private readonly settings: GameSettings,
    private readonly handling: HandlingSettings,
    private readonly countdown: number,
    now: number,
  ) {
    this.restart(now);
  }

  restart(now: number): void {
    this.seed = crypto.getRandomValues(new Uint32Array(1))[0] ?? 0;
    this.inputs = [];
    this.state = createGame(this.settings, this.handling, this.seed);
    this.startsAt = now + this.countdown;
    this.started = false;
  }

  countdownLeft(now: number): number {
    return Math.max(0, this.startsAt - now);
  }

  gameTime(now: number): number {
    return Math.max(0, Math.floor(now - this.startsAt));
  }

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

  update(now: number): GameEvent[] {
    if (!this.isRunning(now)) return [];
    const events = this.start();
    const result = advance(this.state, Math.max(this.state.t, this.gameTime(now)));
    this.state = result.state;
    return [...events, ...result.events];
  }

  inputsFrom(index: number): GameInput[] {
    return this.inputs.slice(index);
  }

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

  private isRunning(now: number): boolean {
    return now >= this.startsAt && this.state.status === 'playing';
  }

  private start(): GameEvent[] {
    if (this.started) return [];
    this.started = true;
    return [...this.held].flatMap((control) => this.apply({ t: 0, type: 'press', control }));
  }

  private apply(input: GameInput): GameEvent[] {
    this.inputs.push(input);
    const result = step(this.state, input);
    this.state = result.state;
    return result.events;
  }
}
