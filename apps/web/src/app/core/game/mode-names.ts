import { type GameMode, type LobbyMode, lobbyGameMode } from '@blubbio/shared';

export const GAME_MODE_NAMES: Readonly<Record<GameMode, string>> = {
  sprint: 'Sprint',
  versus: 'Versus',
  highscore: 'Highscore',
  survival: 'Survival',
};

export function lobbyModeName(mode: LobbyMode): string {
  return GAME_MODE_NAMES[lobbyGameMode(mode)];
}
