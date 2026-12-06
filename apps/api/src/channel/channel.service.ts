import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  NEWS_SIZE,
  PLAYER_SEARCH_LIMIT,
  type ChannelStats,
  type FriendsOverview,
  type NewsItem,
  type PlayerCard,
  isRecord,
  usernameKey,
} from '@blubbio/shared';
import { ILike, IsNull, Repository } from 'typeorm';
import { containing } from '../common/ilike';
import { FriendshipsService } from '../friends/friendships.service';
import { toPlayerCard } from '../users/player-card';
import { GameEntity } from '../games/game.entity';
import { NewsEntity } from '../games/news.entity';
import { PresenceService } from '../rooms/presence.service';
import { UserEntity } from '../users/user.entity';

@Injectable()
export class ChannelService {
  constructor(
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
    @InjectRepository(GameEntity)
    private readonly games: Repository<GameEntity>,
    @InjectRepository(NewsEntity)
    private readonly news: Repository<NewsEntity>,
    private readonly presence: PresenceService,
    private readonly friendships: FriendshipsService,
  ) {}

  async stats(): Promise<ChannelStats> {
    // A match is one game: every player of it has a row with the same replay.
    const rows: unknown = await this.games.query(
      `SELECT COUNT(*) AS "games", COALESCE(SUM("duration_ms"), 0) AS "playtime" FROM (
         SELECT DISTINCT ON (COALESCE("replay_id", "id")) "duration_ms" FROM "games"
       ) AS "played"`,
    );
    const played: unknown = Array.isArray(rows) ? rows[0] : null;
    return {
      online: this.presence.onlineCount(),
      playing: this.presence.playingCount(),
      registeredPlayers: await this.users.countBy({ bannedAt: IsNull() }),
      gamesPlayed: isRecord(played) ? Number(played['games']) : 0,
      playtimeMs: isRecord(played) ? Number(played['playtime']) : 0,
    };
  }

  async latestNews(): Promise<NewsItem[]> {
    const rows = await this.news.find({
      relations: { user: true, settings: true },
      order: { createdAt: 'DESC' },
      take: NEWS_SIZE,
    });
    return rows.map(({ id, user, mode, settings, rank, result, createdAt }) => ({
      id,
      username: user.username,
      avatarUrl: user.avatarUrl,
      mode,
      variant: settings.variant,
      rank,
      result,
      at: createdAt.toISOString(),
    }));
  }

  // Names that start with the query first
  async search(query: string): Promise<PlayerCard[]> {
    const wanted = query.trim();
    const users = await this.users.find({
      where: { username: ILike(containing(wanted)), bannedAt: IsNull() },
      take: 50,
    });
    const later = ({ username }: PlayerCard): number =>
      Number(!usernameKey(username).startsWith(usernameKey(wanted)));
    return users
      .map(toPlayerCard)
      .toSorted((a, b) => later(a) - later(b) || a.username.localeCompare(b.username))
      .slice(0, PLAYER_SEARCH_LIMIT);
  }

  async friends(userId: string): Promise<FriendsOverview> {
    const { friends, incoming, outgoing } = await this.friendships.rows(userId);
    return {
      friends: friends.map((friend) => ({
        ...friend,
        activity: this.presence.activity(friend.id),
      })),
      incoming,
      outgoing,
    };
  }
}
