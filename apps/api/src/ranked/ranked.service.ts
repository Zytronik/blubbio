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
  ladderOf,
  rankIndex,
  rankShares,
  rate,
  standingOf,
  winChance,
  type LeaderboardScope,
  type RankLadder,
  type RankedLadderOverview,
  type RankedMatch,
  type RankedGame,
  type RankedLeaderboardEntry,
  type RankedMatchFound,
  type RankedResult,
  type RankedStanding,
  type Rating,
} from '@blubbio/shared';
import { DataSource, In, IsNull, Not, Repository, type SelectQueryBuilder } from 'typeorm';
import { GameEntity } from '../games/game.entity';
import { toPlayerCard } from '../users/player-card';
import { UserEntity } from '../users/user.entity';
import { RankedRatingEntity } from './ranked-rating.entity';

const DAY_MS = 86_400_000;
const LADDER_REFRESH_MS = 3_600_000;

const DEVIATION_NOW = idleDeviationSql(
  'ranked.deviation',
  'ranked.volatility',
  `FLOOR(EXTRACT(EPOCH FROM (NOW() - ranked.lastPlayedAt)) / ${DAY_MS / 1000})`,
);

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

  async standingOrNew(userId: string): Promise<RankedStanding> {
    return this.standingOf(await this.row(userId));
  }

  async matchFound(roomId: string, playerIds: string[]): Promise<RankedMatchFound> {
    const rows = await Promise.all(playerIds.map((id) => this.row(id)));
    const players = await Promise.all(
      rows.map(async (row) => ({
        ...toPlayerCard(row.user),
        standing: await this.standingOf(row),
      })),
    );
    const [first, second] = rows.map((row) => ratingNow(row, Date.now()));
    return {
      roomId,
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
    return rows.map((row, index) => ({
      place: index + 1,
      player: toPlayerCard(row.user),
      rating: Math.round(row.rating),
      rank: RANKS[rankIndex(row.rating, this.ladder)]?.id ?? 'e_minus',
      played: row.played,
      won: row.won,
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
    const mine = await this.gameRows.find({
      where: { userId, ratingChange: Not(IsNull()) },
      relations: { replay: true },
      order: { playedAt: 'DESC' },
      take: limit,
    });
    if (mine.length === 0) return [];
    const shared = mine.flatMap(({ replayId, id }) =>
      replayId === null ? [] : [{ replayId, id: Not(id) }],
    );
    const opponents =
      shared.length === 0
        ? []
        : await this.gameRows.find({ where: shared, relations: { user: true } });
    return mine.map((game) => {
      const opponent =
        game.replayId === null
          ? undefined
          : opponents.find((other) => other.replayId === game.replayId);
      const wins = game.replay?.wins ?? [];
      const seat = game.seat ?? 0;
      return {
        gameId: game.id,
        opponent: opponent ? toPlayerCard(opponent.user) : null,
        won: game.status === 'won',
        score: [wins[seat] ?? 0, wins[1 - seat] ?? 0],
        change: game.ratingChange ?? 0,
        playedAt: game.playedAt.toISOString(),
      };
    });
  }

  async recentMatches(limit: number, userId?: string): Promise<RankedMatch[]> {
    const ids = await this.gameRows
      .createQueryBuilder('game')
      .innerJoin('game.user', 'user')
      .select('COALESCE(game.replayId, game.id)', 'match')
      .addSelect('MAX(game.playedAt)', 'playedAt')
      .where('game.ratingChange IS NOT NULL')
      .groupBy('match')
      .having('BOOL_AND(user.bannedAt IS NULL)')
      .andHaving(userId === undefined ? 'TRUE' : 'BOOL_OR(game.userId = :userId)', { userId })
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
      const key = row.replayId ?? row.id;
      const match = matches.get(key) ?? {
        gameId: row.id,
        playedAt: row.playedAt.toISOString(),
        season: row.settingsId,
        players: [],
      };
      match.players.push({
        username: row.user.username,
        won: row.status === 'won',
        wins: row.replay?.wins[row.seat ?? 0] ?? 0,
        ratingChange: row.ratingChange ?? 0,
      });
      matches.set(key, match);
    }
    return matchIds.flatMap((match) => matches.get(match) ?? []);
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
