import { usernameKey } from './auth';
import type { SoloMode } from './games';
import type { IsoTime } from './units';

export type PlayerActivity =
  | { kind: 'offline'; lastOnline: IsoTime | null }
  | { kind: 'menus' }
  | { kind: 'solo'; mode: SoloMode }
  | { kind: 'room'; roomId: string | null; roomName: string; playing: boolean };

export interface PlayerCard {
  id: string;
  username: string;
  avatarUrl: string | null;
  country: string | null;
}

export interface Friend extends PlayerCard {
  activity: PlayerActivity;
}

export interface FriendsOverview {
  friends: Friend[];
  incoming: PlayerCard[];
  outgoing: PlayerCard[];
}

export type FriendRelation = 'none' | 'friends' | 'requested' | 'requestedYou';

export interface FriendRequest {
  username: string;
}

export interface PlayerSearchQuery {
  query: string;
}

export const PLAYER_SEARCH_LIMIT = 10;

export interface SocialServerEvents {
  'friend:online': (username: string) => void;
  'friend:requested': (username: string) => void;
  'friend:accepted': (username: string) => void;
}

export const NOTICE_KINDS = ['friend:requested', 'friend:accepted'] as const;
export type NoticeKind = (typeof NOTICE_KINDS)[number];

export interface Notice {
  kind: NoticeKind;
  player: PlayerCard;
  at: IsoTime;
}

export interface NoticesOverview {
  notices: Notice[];
  readAt: IsoTime;
}

export const NOTICES_SIZE = 50;

export function unreadNotices({ notices, readAt }: NoticesOverview): number {
  return notices.filter(({ at }) => at > readAt).length;
}

export interface ChannelStats {
  online: number;
  playing: number;
  registeredPlayers: number;
  gamesPlayed: number;
  playtimeMs: number;
}

export interface NewsItem {
  id: number;
  username: string;
  avatarUrl: string | null;
  mode: SoloMode;
  rank: number;
  result: number;
  at: string;
}

export const NEWS_RANK = 10;
export const NEWS_SIZE = 20;

export function relationTo(overview: FriendsOverview, username: string): FriendRelation {
  const same = (player: PlayerCard): boolean =>
    usernameKey(player.username) === usernameKey(username);
  if (overview.friends.some(same)) return 'friends';
  if (overview.outgoing.some(same)) return 'requested';
  return overview.incoming.some(same) ? 'requestedYou' : 'none';
}

export interface ActivityDay {
  day: string;
  games: number;
  players: number;
  playtimeMs: number;
  registrations: number;
}
