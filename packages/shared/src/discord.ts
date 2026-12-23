import type { Room } from './rooms';

export interface DiscordActivity {
  details: string;
  state?: string;
  timestamps?: { start: number };
  party?: { id: string; size: [players: number, maxPlayers: number] };
  buttons?: { label: string; url: string }[];
}

interface RunningGame {
  modeName: string;
  startedAt: number;
}

function roomActivity(
  { id, settings, players, status, ranked }: Room,
  site: string,
): DiscordActivity {
  if (ranked) return { details: 'Playing ranked' };
  const state = status === 'playing' ? 'In a match' : 'In the lobby';
  if (settings.isPrivate) return { details: 'In a private room', state };
  const isFull = players.length >= settings.maxPlayers;
  return {
    details: `Room: ${settings.name}`,
    state,
    party: { id, size: [players.length, settings.maxPlayers] },
    ...(!isFull && { buttons: [{ label: 'Join room', url: `${site}/rooms/${id}` }] }),
  };
}

export function discordActivity(
  room: Room | null,
  game: RunningGame | null,
  site: string,
): DiscordActivity {
  if (room) return roomActivity(room, site);
  if (!game) return { details: 'In the menus' };
  return { details: `Playing ${game.modeName}`, timestamps: { start: game.startedAt } };
}
