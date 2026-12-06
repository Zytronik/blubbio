import { Injectable, type OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  FIXED_LADDER,
  NEW_RATING,
  PROVISIONAL_DEVIATION,
  RANKED_LEADERBOARD_SIZE,
  RANKS,
  idle,
  ladderOf,
  rankIndex,
  rate,
  standingOf,
  winChance,
  type LeaderboardScope,
  type RankLadder,
  type RankedGame,
  type RankedLeaderboardEntry,
  type RankedMatchFound,
  type RankedResult,
  type RankedStanding,
  type Rating,
} from '@blubbio/shared';
import { DataSource, IsNull, LessThan, Not, Repository } from 'typeorm';
import { GameEntity } from '../games/game.entity';
import { toPlayerCard } from '../users/player-card';
import { UserEntity } from '../users/user.entity';
import { RankedRatingEntity } from './ranked-rating.entity';

// A rating period: a day away grows the deviation once.
const DAY_MS = 86_400_000;

function ratingNow(row: RankedRatingEntity, now: number): Rating {
  const { rating, deviation, volatility, lastPlayedAt } = row;
  return idle(
    { rating, deviation, volatility },
    Math.floor((now - lastPlayedAt.getTime()) / DAY_MS),
  );
}

// Ratings, ranks and places. The ladder of ranks lives in memory: one API instance, and it only
// changes with a ranked result.
@Injectable()
export class RankedService implements OnModuleInit {
  private ladder: RankLadder = FIXED_LADDER;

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

  // Null before their first ranked match
  async standing(userId: string): Promise<RankedStanding | null> {
    const row = await this.ratings.findOne({ where: { userId }, relations: { user: true } });
    return row && row.played > 0 ? this.standingOf(row) : null;
  }

  // As a new player when they have no rating yet
  async standingOrNew(userId: string): Promise<RankedStanding> {
    return this.standingOf(await this.row(userId));
  }

  // What both players see before their match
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

  // The match is over: both ratings move, in one transaction.
  async settle(winnerId: string, loserId: string): Promise<[RankedResult, RankedResult]> {
    const [winner, loser] = await Promise.all([this.row(winnerId), this.row(loserId)]);
    const before = await Promise.all([this.standingOf(winner), this.standingOf(loser)]);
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
    await this.dataSource.transaction((manager) => manager.save([winner, loser]));
    await this.refreshLadder();
    const after = await Promise.all([this.standingOf(winner), this.standingOf(loser)]);
    return [0, 1].map((side) => {
      const was = before[side] as RankedStanding;
      const is = after[side] as RankedStanding;
      return { won: side === 0, change: is.rating - was.rating, before: was, after: is };
    }) as [RankedResult, RankedResult];
  }

  async leaderboard(
    scope: LeaderboardScope,
    country: string | null,
  ): Promise<RankedLeaderboardEntry[]> {
    if (scope === 'national' && country === null) return [];
    const rows = await this.ratings.find({
      where: {
        deviation: LessThan(PROVISIONAL_DEVIATION),
        user: { bannedAt: IsNull(), ...(scope === 'national' ? { country: country ?? '' } : {}) },
      },
      relations: { user: true },
      order: { rating: 'DESC' },
      take: RANKED_LEADERBOARD_SIZE,
    });
    return rows.map((row, index) => ({
      place: index + 1,
      player: toPlayerCard(row.user),
      rating: Math.round(row.rating),
      rank: RANKS[rankIndex(row.rating, this.ladder)]?.id ?? 'e_minus',
      played: row.played,
      won: row.won,
    }));
  }

  // The player's latest ranked matches
  async games(userId: string, limit = 10): Promise<RankedGame[]> {
    const mine = await this.gameRows.find({
      where: { userId, ratingChange: Not(IsNull()) },
      relations: { replay: true },
      order: { playedAt: 'DESC' },
      take: limit,
    });
    // `where: []` would find every game.
    if (mine.length === 0) return [];
    const opponents = await this.gameRows.find({
      where: mine.flatMap(({ replayId, id }) =>
        replayId === null ? [] : [{ replayId, id: Not(id) }],
      ),
      relations: { user: true },
    });
    return mine.map((game) => {
      const opponent = opponents.find((other) => other.replayId === game.replayId);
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
    });
  }

  private async standingOf(row: RankedRatingEntity): Promise<RankedStanding> {
    const standing = standingOf(ratingNow(row, Date.now()), this.ladder);
    const { played, won } = row;
    if (standing.provisional)
      return { ...standing, globalPlace: null, nationalPlace: null, played, won };
    const ahead = (national: boolean): Promise<number> => {
      const query = this.ratings
        .createQueryBuilder('ranked')
        .innerJoin('ranked.user', 'user')
        .where('ranked.deviation < :provisional', { provisional: PROVISIONAL_DEVIATION })
        .andWhere('ranked.rating > :rating', { rating: row.rating })
        .andWhere('user.bannedAt IS NULL');
      if (national) query.andWhere('user.country = :country', { country: row.user.country });
      return query.getCount();
    };
    const [global, national] = await Promise.all([
      ahead(false),
      row.user.country === null ? Promise.resolve(null) : ahead(true),
    ]);
    return {
      ...standing,
      globalPlace: global + 1,
      nationalPlace: national === null ? null : national + 1,
      played,
      won,
    };
  }

  private async refreshLadder(): Promise<void> {
    const rows = await this.ratings.find({
      select: { rating: true },
      where: { deviation: LessThan(PROVISIONAL_DEVIATION) },
      order: { rating: 'DESC' },
    });
    this.ladder = ladderOf(rows.map((row) => row.rating));
  }
}
