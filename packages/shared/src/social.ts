import { USERNAME_MAX_LENGTH } from './auth';
import type { SoloMode, Variant } from './games';
import { isRecord } from './guards';

// What a player is doing right now, as their friends see it. In a public room they can be joined
// (as a watcher while it plays); a private room's id is its invite, so friends don't get it. A
// solo game can be watched.
export type PlayerActivity =
  | { kind: 'offline' }
  | { kind: 'menus' }
  | { kind: 'solo'; mode: SoloMode }
  | { kind: 'room'; roomId: string | null; roomName: string; playing: boolean };

// A registered player, as search results and friend lists show them
export interface PlayerCard {
  id: string;
  username: string;
  avatarUrl: string | null;
  country: string | null;
}

export interface Friend extends PlayerCard {
  activity: PlayerActivity;
}

// Friends asked and accepted each other; requests wait for the other side.
export interface FriendsOverview {
  friends: Friend[];
  incoming: PlayerCard[];
  outgoing: PlayerCard[];
}

// How the signed-in player stands with someone, for a profile's button
export type FriendRelation = 'none' | 'friends' | 'requested' | 'requestedYou';

export interface FriendRequest {
  username: string;
}

export interface PlayerSearchQuery {
  query: string;
}

export const PLAYER_SEARCH_LIMIT = 10;

export interface SocialServerEvents {
  // A friend's username, when they open the site after being away
  'friend:online': (username: string) => void;
}

export interface ChannelStats {
  // Everyone with the site open, guests too
  online: number;
  // In a solo game or seated in a room's match
  playing: number;
  registeredPlayers: number;
  // Games of registered players, a room's match once
  gamesPlayed: number;
  playtimeMs: number;
}

// A result that reached the top of a global leaderboard
export interface NewsItem {
  id: number;
  username: string;
  avatarUrl: string | null;
  mode: SoloMode;
  variant: Variant;
  rank: number;
  result: number;
  at: string;
}

// Only places up to this make the news.
export const NEWS_RANK = 10;
export const NEWS_SIZE = 20;

export function friendRequestError(value: unknown): string | null {
  if (!isRecord(value) || typeof value['username'] !== 'string') return 'No player given.';
  const { username } = value;
  return username.length === 0 || username.length > USERNAME_MAX_LENGTH ? 'No such player.' : null;
}

export function relationTo(overview: FriendsOverview, username: string): FriendRelation {
  const same = (player: PlayerCard): boolean =>
    player.username.toLowerCase() === username.toLowerCase();
  if (overview.friends.some(same)) return 'friends';
  if (overview.outgoing.some(same)) return 'requested';
  return overview.incoming.some(same) ? 'requestedYou' : 'none';
}
