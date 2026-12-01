/** Sound effects; `volume` is relative to the player's effects volume. */
export const SFX = {
  menuHover: { file: 'menu-hover.mp3', volume: 0.05 },
  menuFront: { file: 'menu-front.mp3', volume: 0.3 },
  menuBack: { file: 'menu-back.mp3', volume: 0.3 },
  play: { file: 'button-play.mp3', volume: 0.3 },
  shoot: { file: 'shoot.mp3', volume: 0.3 },
  clear: { file: 'clear.mp3', volume: 0.5 },
  hold: { file: 'hold.mp3', volume: 0.1 },
  wallBounce: { file: 'wall-bounce.mp3', volume: 0.3 },
  spike: { file: 'spike.mp3', volume: 0.3 },
  incomingGarbage: { file: 'incoming-garbage.mp3', volume: 0.3 },
  countdown3: { file: 'countdown-3.mp3', volume: 1 },
  countdown2: { file: 'countdown-2.mp3', volume: 1 },
  countdown1: { file: 'countdown-1.mp3', volume: 1 },
  countdownGo: { file: 'countdown-go.mp3', volume: 1 },
  win: { file: 'win.mp3', volume: 0.3 },
  lose: { file: 'lose.mp3', volume: 0.3 },
  perfectClear: { file: 'perfect-clear.mp3', volume: 0.3 },
} as const;

export const MUSIC = {
  menu: { file: 'menu-soundtrack.mp3', volume: 0.3 },
  game: { file: 'game-soundtrack.mp3', volume: 0.3 },
} as const;

export type Sfx = keyof typeof SFX;
export type Track = keyof typeof MUSIC;
