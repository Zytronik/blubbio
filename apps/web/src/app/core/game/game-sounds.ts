import type { GameEvent, GameState } from '@blubbio/game';
import { shotFlightMs } from '@blubbio/visuals';
import type { Sfx } from '../audio/sounds';

export interface TimedSound {
  sound: Sfx;
  delay: number;
}

const COUNTDOWN_SOUNDS: Readonly<Record<string, Sfx>> = {
  '3': 'countdown3',
  '2': 'countdown2',
  '1': 'countdown1',
  'Go!': 'countdownGo',
};

export function countdownSound(banner: string | null): Sfx | null {
  return banner === null ? null : (COUNTDOWN_SOUNDS[banner] ?? null);
}

export function eventSounds(
  events: GameEvent[],
  before: GameState,
  after: GameState,
): TimedSound[] {
  const sounds: TimedSound[] = [];
  let bounced = false;
  let landing = 0;
  const now = (sound: Sfx): void => {
    sounds.push({ sound, delay: 0 });
  };
  const onLanding = (sound: Sfx): void => {
    sounds.push({ sound, delay: landing });
  };
  for (const event of events) {
    switch (event.type) {
      case 'shot':
        bounced = event.bounces > 0;
        landing = shotFlightMs(event, after);
        now('shoot');
        break;
      case 'cleared':
        onLanding(bounced ? 'wallBounce' : 'clear');
        break;
      case 'hold':
        now('hold');
        break;
      case 'rainbow':
        onLanding('rainbow');
        break;
      case 'attack':
        onLanding('spike');
        break;
      case 'garbageLanded':
        now('incomingGarbage');
        break;
      case 'ended':
        onLanding(event.status === 'won' ? 'win' : 'lose');
        break;
      default:
        break;
    }
  }
  if (after.stats.perfectClears > before.stats.perfectClears) onLanding('perfectClear');
  return sounds;
}
