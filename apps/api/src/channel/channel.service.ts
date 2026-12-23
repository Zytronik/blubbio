import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  NEWS_SIZE,
  NOTICES_SIZE,
  PLAYER_SEARCH_LIMIT,
  type ChannelStats,
  type FriendsOverview,
  type ActivityDay,
  type NewsItem,
  type NoticesOverview,
  type PlayerCard,
  type SessionUser,
  isRecord,
  usernameKey,
} from '@blubbio/shared';
import { ILike, IsNull, Repository } from 'typeorm';
import { containing } from '../common/ilike';
import { FriendshipsService } from '../friends/friendships.service';
import { toPlayerCard } from '../users/player-card';
import { GameEntity } from '../games/game.entity';
import { matchIdSql } from '../games/match-id';
import { NewsEntity } from '../games/news.entity';
import { MessagesService } from '../messages/messages.service';
import { PresenceService } from '../rooms/presence.service';
import { RoomsGateway } from '../rooms/rooms.gateway';
import { UserEntity } from '../users/user.entity';

const DAY_MS = 24 * 60 * 60 * 1000;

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
    private readonly messages: MessagesService,
    private readonly gateway: RoomsGateway,
  ) {}

  async stats(): Promise<ChannelStats> {
    const rows: unknown = await this.games.query(
      `SELECT COUNT(*) AS "games", COALESCE(SUM("duration_ms"), 0) AS "playtime" FROM (
         SELECT DISTINCT ON (COALESCE("replay_id", "id")) "duration_ms" FROM "games"
       ) AS "played"`,
    );
    const played: unknown = Array.isArray(rows) ? rows[0] : null;
    return {
      online: this.presence.online().length,
      playing: this.presence.playingCount(),
      registeredPlayers: await this.users.countBy({ bannedAt: IsNull() }),
      gamesPlayed: isRecord(played) ? Number(played['games']) : 0,
      playtimeMs: isRecord(played) ? Number(played['playtime']) : 0,
    };
  }

  async activity(days: number, now: Date): Promise<ActivityDay[]> {
    const since = new Date(now.getTime() - (days - 1) * DAY_MS);
    since.setUTCHours(0, 0, 0, 0);
    const [played, joined] = await Promise.all([
      this.games
        .createQueryBuilder('game')
        .select(`to_char(game.playedAt AT TIME ZONE 'UTC', 'YYYY-MM-DD')`, 'day')
        .addSelect(`COUNT(DISTINCT ${matchIdSql('game')})`, 'games')
        .addSelect('COUNT(DISTINCT game.userId)', 'players')
        .addSelect('SUM(game.durationMs)', 'playtime')
        .where('game.playedAt >= :since', { since })
        .groupBy('day')
        .getRawMany<{ day: string; games: string; players: string; playtime: string }>(),
      this.users
        .createQueryBuilder('user')
        .select(`to_char(user.createdAt AT TIME ZONE 'UTC', 'YYYY-MM-DD')`, 'day')
        .addSelect('COUNT(*)', 'registrations')
        .where('user.createdAt >= :since', { since })
        .groupBy('day')
        .getRawMany<{ day: string; registrations: string }>(),
    ]);
    const playedOn = new Map(played.map((row) => [row.day, row]));
    const joinedOn = new Map(joined.map((row) => [row.day, row.registrations]));
    return Array.from({ length: days }, (_, i) => {
      const day = new Date(since.getTime() + i * DAY_MS).toISOString().slice(0, 10);
      const games = playedOn.get(day);
      return {
        day,
        games: Number(games?.games ?? 0),
        players: Number(games?.players ?? 0),
        playtimeMs: Number(games?.playtime ?? 0),
        registrations: Number(joinedOn.get(day) ?? 0),
      };
    });
  }

  async latestNews(): Promise<NewsItem[]> {
    const rows = await this.news.find({
      where: { user: { bannedAt: IsNull() } },
      relations: { user: true },
      order: { createdAt: 'DESC' },
      take: NEWS_SIZE,
    });
    return rows.map(({ id, user, mode, rank, result, createdAt }) => ({
      id,
      username: user.username,
      avatarUrl: user.avatarUrl,
      mode,
      rank,
      result,
      at: createdAt.toISOString(),
    }));
  }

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

  async befriend(user: SessionUser, username: string): Promise<FriendsOverview> {
    const notice = await this.friendships.request(user.id, username);
    if (notice) this.gateway.tellPlayer(notice.playerId, notice.event, user.username);
    return this.friends(user.id);
  }

  async notices(userId: string): Promise<NoticesOverview> {
    const user = await this.users.findOneByOrFail({ id: userId });
    const notices = await Promise.all([
      this.friendships.notices(userId),
      this.messages.notices(user),
    ]);
    return {
      notices: notices
        .flat()
        .toSorted((a, b) => b.at.localeCompare(a.at))
        .slice(0, NOTICES_SIZE),
      readAt: user.noticesReadAt.toISOString(),
    };
  }

  async readNotices(userId: string): Promise<void> {
    await this.users.update({ id: userId }, { noticesReadAt: () => 'now()' });
  }

  async friends(userId: string): Promise<FriendsOverview> {
    const { friends, incoming, outgoing } = await this.friendships.rows(userId);
    return {
      friends: friends.map(({ lastOnline, ...friend }) => ({
        ...friend,
        activity: this.presence.activity(friend.id, lastOnline),
      })),
      incoming,
      outgoing,
    };
  }
}
