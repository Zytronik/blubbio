import { Injectable, type OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  FIXED_LADDER,
  NEW_RATING,
  UNRANKED_DEVIATION,
  RANKED_LEADERBOARD_SIZE,
  RANKS,
  idle,
  idleDeviationSql,
  idlePeriodsUntil,
  ladderOf,
  placesOver,
  rankIndex,
  rankShares,
  rate,
  standingOf,
  winChance,
  type LeaderboardScope,
  type Contenders,
  type DatedValue,
  type OwnRankedStanding,
  type RankLadder,
  type RankedPace,
  type RankedLadderOverview,
  type RankedMatch,
  type RankedGame,
  type RankedLeaderboardEntry,
  type RankedMatchFound,
  type RankedResult,
  type RankedStanding,
  type Rating,
  type RatingHistory,
} from '@blubbio/shared';
import { DataSource, In, Repository, type SelectQueryBuilder } from 'typeorm';
import { matchIdOf, matchIdSql } from '../games/match-id';
import { GameEntity } from '../games/game.entity';
import { toPlayerCard } from '../users/player-card';
import { UserEntity } from '../users/user.entity';
import { RankedRatingEntity } from './ranked-rating.entity';

const DAY_MS = 86_400_000;
const PLACE_SAMPLES = 120;
const LADDER_REFRESH_MS = 3_600_000;
const NO_PACE: RankedPace = { bubblesPerSecond: null, attackPerMinute: null };

const DEVIATION_NOW = idleDeviationSql(
  'ranked.deviation',
  'ranked.volatility',
  `FLOOR(EXTRACT(EPOCH FROM (NOW() - ranked.lastPlayedAt)) / ${DAY_MS / 1000})`,
);

function perMsSql(stat: 'shots' | 'attack'): string {
  return `SUM((game.stats->>'${stat}')::numeric) / NULLIF(SUM(game.durationMs), 0)`;
}

function result(won: boolean, before: RankedStanding, after: RankedStanding): RankedResult {
  return { won, change: after.rating - before.rating, before, after };
}

function ratingNow(row: RankedRatingEntity, now: number): Rating {
  const { rating, deviation, volatility, lastPlayedAt } = row;
  return idle(
    { rating, deviation, volatility },
    Math.floor((now - lastPlayedAt.getTime()) / DAY_MS),
  );
}

function rankedUntil(row: RankedRatingEntity): number {
  return row.lastPlayedAt.getTime() + idlePeriodsUntil(row, UNRANKED_DEVIATION) * DAY_MS;
}

@Injectable()
export class RankedService implements OnModuleInit {
  private ladder: RankLadder = FIXED_LADDER;
  private ladderAt = 0;

  constructor(
    @InjectRepository(RankedRatingEntity)
    private readonly ratings: Repository<RankedRatingEntity>,
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
    @InjectRepository(GameEntity)
    private readonly gameRows: Repository<GameEntity>,
    private readonly dataSource: DataSource,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.refreshLadder();
  }

  async rating(userId: string): Promise<Rating> {
    const row = await this.ratings.findOneBy({ userId });
    return row ? ratingNow(row, Date.now()) : NEW_RATING;
  }

  async standing(userId: string): Promise<RankedStanding | null> {
    const row = await this.ratings.findOne({ where: { userId }, relations: { user: true } });
    return row && row.played > 0 ? this.standingOf(row) : null;
  }

  async contenders(country: string | null): Promise<Contenders> {
    const [players, nationalPlayers] = await Promise.all([
      this.rankedPlayers().getCount(),
      country === null
        ? null
        : this.rankedPlayers().andWhere('user.country = :country', { country }).getCount(),
    ]);
    return { players, nationalPlayers };
  }

  async leader(): Promise<number | null> {
    const best = await this.rankedPlayers().orderBy('ranked.rating', 'DESC').limit(1).getOne();
    return best && Math.round(best.rating);
  }

  async placesOverTime(userId: string): Promise<DatedValue[]> {
    const now = Date.now();
    const rows = await this.eligiblePlayers()
      .andWhere('ranked.firstRankedAt IS NOT NULL')
      .getMany();
    const own = rows.find((row) => row.userId === userId);
    if (!own?.firstRankedAt || rankedUntil(own) <= now) return [];
    const start = own.firstRankedAt.getTime();
    const times = Array.from(
      { length: PLACE_SAMPLES },
      (_, index) => start + ((index + 1) / PLACE_SAMPLES) * (now - start),
    );
    const changes = await this.changesBetween(start, now);
    const history = (row: RankedRatingEntity): RatingHistory => ({
      rating: row.rating,
      changes: times.slice(1).map((_, index) => changes.get(`${row.userId} ${index + 2}`) ?? 0),
      rankedFrom: row.firstRankedAt?.getTime() ?? now,
      rankedUntil: rankedUntil(row),
    });
    return placesOver(times, history(own), rows.filter((row) => row !== own).map(history));
  }

  async ownStanding(userId: string): Promise<OwnRankedStanding> {
    const [standing, paces] = await Promise.all([
      this.row(userId).then((row) => this.standingOf(row)),
      this.paces([userId]),
    ]);
    return { ...standing, ...(paces.get(userId) ?? NO_PACE) };
  }

  async matchFound(playerIds: string[]): Promise<Omit<RankedMatchFound, 'roomId'>> {
    const rows = await Promise.all(playerIds.map((id) => this.row(id)));
    const players = await Promise.all(
      rows.map(async (row) => ({
        ...toPlayerCard(row.user),
        standing: await this.standingOf(row),
      })),
    );
    const [first, second] = rows.map((row) => ratingNow(row, Date.now()));
    return {
      players,
      firstWinChance: first && second ? winChance(first, second) : 0.5,
    };
  }

  async settle(winnerId: string, loserId: string): Promise<[RankedResult, RankedResult]> {
    const [winner, loser] = await Promise.all([this.row(winnerId), this.row(loserId)]);
    const [winnerBefore, loserBefore] = await Promise.all([
      this.standingOf(winner),
      this.standingOf(loser),
    ]);
    const now = Date.now();
    const winnerRating = ratingNow(winner, now);
    const loserRating = ratingNow(loser, now);
    Object.assign(winner, rate(winnerRating, [{ opponent: loserRating, score: 1 }]), {
      played: winner.played + 1,
      won: winner.won + 1,
      lastPlayedAt: new Date(now),
    });
    Object.assign(loser, rate(loserRating, [{ opponent: winnerRating, score: 0 }]), {
      played: loser.played + 1,
      lastPlayedAt: new Date(now),
    });
    for (const row of [winner, loser]) {
      if (row.firstRankedAt === null && row.deviation < UNRANKED_DEVIATION) {
        row.firstRankedAt = new Date(now);
      }
    }
    await this.dataSource.transaction((manager) => manager.save([winner, loser]));
    await this.refreshLadder();
    const [winnerAfter, loserAfter] = await Promise.all([
      this.standingOf(winner),
      this.standingOf(loser),
    ]);
    return [result(true, winnerBefore, winnerAfter), result(false, loserBefore, loserAfter)];
  }

  async leaderboard(
    scope: LeaderboardScope,
    country: string | null,
  ): Promise<RankedLeaderboardEntry[]> {
    if (scope === 'national' && country === null) return [];
    await this.freshLadder();
    const query = this.rankedPlayers()
      .addSelect('user')
      .orderBy('ranked.rating', 'DESC')
      .take(RANKED_LEADERBOARD_SIZE);
    if (scope === 'national') query.andWhere('user.country = :country', { country });
    const rows = await query.getMany();
    const paces = await this.paces(rows.map(({ userId }) => userId));
    return rows.map((row, index) => ({
      place: index + 1,
      player: toPlayerCard(row.user),
      rating: Math.round(row.rating),
      deviation: Math.round(ratingNow(row, Date.now()).deviation),
      rank: RANKS[rankIndex(row.rating, this.ladder)]?.id ?? 'e_minus',
      played: row.played,
      won: row.won,
      ...(paces.get(row.userId) ?? NO_PACE),
    }));
  }

  async ladderOverview(): Promise<RankedLadderOverview> {
    const [ratings, unranked] = await Promise.all([
      this.rankedRatings(),
      this.eligiblePlayers()
        .andWhere(`${DEVIATION_NOW} >= :unranked`, { unranked: UNRANKED_DEVIATION })
        .getCount(),
    ]);
    return { ranks: rankShares(ratings, ladderOf(ratings)), unranked };
  }

  async games(userId: string, limit = 10): Promise<RankedGame[]> {
    const matches = await this.recentMatches(limit, userId);
    return matches.flatMap(({ playedAt, wins, players }) => {
      const me = players.find((side) => side.player.id === userId);
      if (!me) return [];
      const other = players.find((side) => side !== me);
      return [
        {
          gameId: me.gameId,
          opponent: other?.player ?? null,
          won: me.won,
          score: [wins[me.seat] ?? 0, wins[1 - me.seat] ?? 0],
          change: me.ratingChange,
          playedAt,
        },
      ];
    });
  }

  async recentMatches(limit: number, userId?: string): Promise<RankedMatch[]> {
    const ids = await this.gameRows
      .createQueryBuilder('game')
      .innerJoin('game.user', 'user')
      .select(matchIdSql('game'), 'match')
      .addSelect('MAX(game.playedAt)', 'playedAt')
      .where('game.ratingChange IS NOT NULL')
      .andWhere(
        userId === undefined
          ? 'TRUE'
          : `${matchIdSql('game')} IN (SELECT ${matchIdSql('own')} FROM games own WHERE own.user_id = :userId AND own.rating_change IS NOT NULL)`,
        { userId },
      )
      .groupBy('match')
      .having('BOOL_AND(user.bannedAt IS NULL)')
      .orderBy('"playedAt"', 'DESC')
      .limit(limit)
      .getRawMany<{ match: string }>();
    const matchIds = ids.map(({ match }) => match);
    if (matchIds.length === 0) return [];
    const rows = await this.gameRows.find({
      where: [{ replayId: In(matchIds) }, { id: In(matchIds) }],
      relations: { user: true, replay: true },
      order: { seat: 'ASC' },
    });
    const matches = new Map<string, RankedMatch>();
    for (const row of rows) {
      const key = matchIdOf(row);
      const match = matches.get(key) ?? {
        playedAt: row.playedAt.toISOString(),
        season: row.settingsId,
        wins: row.replay?.wins ?? [],
        players: [],
      };
      match.players.push({
        player: toPlayerCard(row.user),
        gameId: row.id,
        seat: row.seat ?? 0,
        won: row.status === 'won',
        ratingChange: row.ratingChange ?? 0,
      });
      matches.set(key, match);
    }
    return matchIds.flatMap((match) => matches.get(match) ?? []);
  }

  private async changesBetween(start: number, end: number): Promise<ReadonlyMap<string, number>> {
    if (end <= start) return new Map();
    const rows = await this.gameRows
      .createQueryBuilder('game')
      .select('game.userId', 'userId')
      .addSelect(
        `WIDTH_BUCKET(EXTRACT(EPOCH FROM game.playedAt)::float * 1000, :start::float, :end::float, ${PLACE_SAMPLES})`,
        'sample',
      )
      .addSelect('SUM(game.ratingChange)::int', 'change')
      .where('game.ratingChange IS NOT NULL')
      .andWhere('game.playedAt >= :since', { since: new Date(start), start, end })
      .groupBy('game.userId')
      .addGroupBy('sample')
      .getRawMany<{ userId: string; sample: number; change: number }>();
    return new Map(rows.map(({ userId, sample, change }) => [`${userId} ${sample}`, change]));
  }

  private async paces(userIds: string[]): Promise<ReadonlyMap<string, RankedPace>> {
    if (userIds.length === 0) return new Map();
    const rows = await this.gameRows
      .createQueryBuilder('game')
      .select('game.userId', 'userId')
      .addSelect(`ROUND(${perMsSql('shots')} * 1000, 2)::float`, 'bubblesPerSecond')
      .addSelect(`ROUND(${perMsSql('attack')} * 60000, 1)::float`, 'attackPerMinute')
      .where('game.userId IN (:...userIds)', { userIds })
      .andWhere("game.mode = 'versus'")
      .andWhere('game.ratingChange IS NOT NULL')
      .groupBy('game.userId')
      .getRawMany<RankedPace & { userId: string }>();
    return new Map(rows.map(({ userId, ...pace }) => [userId, pace]));
  }

  private async row(userId: string): Promise<RankedRatingEntity> {
    const row = await this.ratings.findOne({ where: { userId }, relations: { user: true } });
    if (row) return row;
    const user = await this.users.findOneByOrFail({ id: userId });
    return this.ratings.create({
      userId,
      user,
      ...NEW_RATING,
      played: 0,
      won: 0,
      lastPlayedAt: new Date(),
      firstRankedAt: null,
    });
  }

  private async standingOf(row: RankedRatingEntity): Promise<RankedStanding> {
    await this.freshLadder();
    const standing = standingOf(ratingNow(row, Date.now()), this.ladder);
    const places = standing.unranked
      ? { globalPlace: null, nationalPlace: null }
      : await this.places(row);
    return {
      ...standing,
      ...places,
      wasRanked: row.firstRankedAt !== null,
      played: row.played,
      won: row.won,
    };
  }

  private async places(
    row: RankedRatingEntity,
  ): Promise<Pick<RankedStanding, 'globalPlace' | 'nationalPlace'>> {
    const ahead = (national: boolean): Promise<number> => {
      const query = this.rankedPlayers().andWhere('ranked.rating > :rating', {
        rating: row.rating,
      });
      if (national) query.andWhere('user.country = :country', { country: row.user.country });
      return query.getCount();
    };
    const [global, national] = await Promise.all([
      ahead(false),
      row.user.country === null ? Promise.resolve(null) : ahead(true),
    ]);
    return { globalPlace: global + 1, nationalPlace: national === null ? null : national + 1 };
  }

  private eligiblePlayers(): SelectQueryBuilder<RankedRatingEntity> {
    return this.ratings
      .createQueryBuilder('ranked')
      .innerJoin('ranked.user', 'user')
      .where('user.bannedAt IS NULL');
  }

  private rankedPlayers(): SelectQueryBuilder<RankedRatingEntity> {
    return this.eligiblePlayers().andWhere(`${DEVIATION_NOW} < :unranked`, {
      unranked: UNRANKED_DEVIATION,
    });
  }

  private async freshLadder(): Promise<void> {
    if (Date.now() - this.ladderAt > LADDER_REFRESH_MS) await this.refreshLadder();
  }

  private async refreshLadder(): Promise<void> {
    this.ladder = ladderOf(await this.rankedRatings());
    this.ladderAt = Date.now();
  }

  private async rankedRatings(): Promise<number[]> {
    const rows = await this.rankedPlayers()
      .select('ranked.rating', 'rating')
      .orderBy('ranked.rating', 'DESC')
      .getRawMany<{ rating: number }>();
    return rows.map((row) => Number(row.rating));
  }
}
