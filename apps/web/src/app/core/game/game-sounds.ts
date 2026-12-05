import type { GameEvent, GameState } from '@blubbio/game';
import type { Sfx } from '../audio/sounds';

const COUNTDOWN_SOUNDS: Readonly<Record<string, Sfx>> = {
  '3': 'countdown3',
  '2': 'countdown2',
  '1': 'countdown1',
  'Go!': 'countdownGo',
};

export function countdownSound(banner: string | null): Sfx | null {
  return banner === null ? null : (COUNTDOWN_SOUNDS[banner] ?? null);
}

// As the first version of the game played them. A clear follows its shot in the same batch of
// events, which tells whether it bounced off a wall first.
export function eventSounds(events: GameEvent[], before: GameState, after: GameState): Sfx[] {
  const sounds: Sfx[] = [];
  let bounced = false;
  for (const event of events) {
    switch (event.type) {
      case 'shot':
        bounced = event.bounces > 0;
        sounds.push('shoot');
        break;
      case 'cleared':
        sounds.push(bounced ? 'wallBounce' : 'clear');
        break;
      // shortcut: the hold sound until the rainbow has its own
      case 'hold':
      case 'rainbow':
        sounds.push('hold');
        break;
      case 'attack':
        sounds.push('spike');
        break;
      case 'garbageLanded':
        sounds.push('incomingGarbage');
        break;
      case 'ended':
        sounds.push(event.status === 'won' ? 'win' : 'lose');
        break;
      default:
        break;
    }
  }
  if (after.stats.perfectClears > before.stats.perfectClears) sounds.push('perfectClear');
  return sounds;
}
