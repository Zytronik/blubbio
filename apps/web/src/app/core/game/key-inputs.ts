import type { AimControl, PlayerInput } from '@blubbio/game';
import type { ControlAction } from '@blubbio/shared';
import type { ActionEvent } from './keyboard';

const AIM_CONTROLS: Partial<Record<ControlAction, AimControl>> = {
  aimLeft: 'left',
  aimRight: 'right',
  aimToggle: 'toggle',
};

type GameButton = 'center' | 'mirror' | 'shoot' | 'hold' | 'rainbow';

function isGameButton(action: ControlAction): action is GameButton {
  return (
    action === 'center' ||
    action === 'mirror' ||
    action === 'shoot' ||
    action === 'hold' ||
    action === 'rainbow'
  );
}

// Turns key events into a player's inputs. Aim keys held through the countdown press at 0.
export class KeyInputs {
  private readonly held = new Set<AimControl>();
  private started = false;

  restart(): void {
    this.started = false;
  }

  // t is the event's game time, or null while the game isn't running.
  read({ action, pressed }: ActionEvent, t: number | null): PlayerInput[] {
    const aim = AIM_CONTROLS[action];
    if (aim !== undefined) {
      if (pressed) this.held.add(aim);
      else this.held.delete(aim);
    }
    if (t === null) return [];
    const inputs = this.start();
    if (aim !== undefined) inputs.push({ t, type: pressed ? 'press' : 'release', control: aim });
    else if (pressed && isGameButton(action)) inputs.push({ t, type: action });
    return inputs;
  }

  // Once, when the game starts
  start(): PlayerInput[] {
    if (this.started) return [];
    this.started = true;
    return [...this.held].map((control) => ({ t: 0, type: 'press', control }));
  }
}
