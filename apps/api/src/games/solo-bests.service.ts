import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  NEWS_RANK,
  SOLO_FINISH,
  SOLO_LEADERBOARD_SIZE,
  SOLO_RANKING,
  type LeaderboardScope,
  type ModeSettings,
  type ProfileBest,
  type ProfileRun,
  type SessionUser,
  type SoloBest,
  type SoloLeaderboard,
  type SoloLeaderboardEntry,
  type SoloMode,
  isRegistered,
  soloResult,
  countCleared,
} from '@blubbio/shared';
import { type FindOptionsWhere, Repository } from 'typeorm';
import { UserEntity } from '../users/user.entity';
import { GameEntity } from './game.entity';
import { NewsEntity } from './news.entity';
import { SoloBestEntity } from './solo-best.entity';

type Best = Pick<SoloBestEntity, 'seasonId' | 'result' | 'achievedAt' | 'country'>;

function toEntry(
  rank: number,
  { username, avatarUrl }: Pick<UserEntity, 'username' | 'avatarUrl'>,
  result: number,
  shotsPerSecond: number,
  achievedAt: Date,
  {
    id,
    replayId,
    headStartMs,
    stats,
  }: Pick<GameEntity, 'id' | 'replayId' | 'headStartMs' | 'stats'>,
): SoloLeaderboardEntry {
  return {
    rank,
    username,
    avatarUrl,
    result,
    shotsPerSecond,
    maxCombo: stats.maxCombo,
    bubblesCleared: countCleared(stats),
    headStart: headStartMs,
    achievedAt: achievedAt.toISOString(),
    replayGameId: replayId === null ? null : id,
  };
}

function bestEntry(best: SoloBestEntity, rank: number): SoloLeaderboardEntry {
  return toEntry(rank, best.user, best.result, best.shotsPerSecond, best.achievedAt, best.game);
}

function direction(mode: SoloMode): 'ASC' | 'DESC' {
  return SOLO_RANKING[mode] === 'lowest' ? 'ASC' : 'DESC';
}

export function gameResult(mode: SoloMode): string {
  switch (mode) {
    case 'sprint':
      return '"game"."duration_ms"';
    case 'highscore':
      return `("game"."stats"->>'score')::integer`;
    case 'survival':
      return '("game"."duration_ms" + "game"."head_start_ms")';
  }
}

function resultOf(mode: SoloMode, game: GameEntity): number {
  return soloResult(
    mode,
    { duration: game.durationMs, stats: game.stats },
    { headStart: game.headStartMs },
  );
}

@Injectable()
export class SoloBestsService {
  constructor(
    @InjectRepository(SoloBestEntity)
    private readonly soloBests: Repository<SoloBestEntity>,
    @InjectRepository(GameEntity)
    private readonly games: Repository<GameEntity>,
    @InjectRepository(NewsEntity)
    private readonly news: Repository<NewsEntity>,
  ) {}

  async record(
    mode: SoloMode,
    game: GameEntity,
    { id: settingsId, seasonId }: Pick<ModeSettings, 'id' | 'seasonId'>,
    country: string | null,
  ): Promise<SoloBest> {
    const result = resultOf(mode, game);
    const previous = await this.soloBests.findOneBy({ userId: game.userId, seasonId });
    const worse = SOLO_RANKING[mode] === 'lowest' ? '>' : '<';
    const kept = await this.soloBests.query<unknown[]>(
      `INSERT INTO "solo_bests"
         ("user_id", "season_id", "game_id", "result", "shots_per_second", "achieved_at",
          "country")
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT ("user_id", "season_id") DO UPDATE SET
         "game_id" = EXCLUDED."game_id",
         "result" = EXCLUDED."result",
         "shots_per_second" = EXCLUDED."shots_per_second",
         "achieved_at" = EXCLUDED."achieved_at",
         "country" = EXCLUDED."country"
       WHERE "solo_bests"."result" ${worse} EXCLUDED."result"
       RETURNING "result"`,
      [game.userId, seasonId, game.id, result, game.stats.shotsPerSecond, game.playedAt, country],
    );
    const improved = kept.length > 0;
    const best: Best =
      previous && !improved ? previous : { seasonId, result, achievedAt: game.playedAt, country };
    const rank = await this.rank(mode, best, 'global');
    if (improved && rank <= NEWS_RANK) {
      await this.news.insert({ userId: game.userId, mode, settingsId, rank, result });
    }
    return { result, previousBest: previous?.result ?? null, rank };
  }

  async leaderboard(
    player: SessionUser,
    mode: SoloMode,
    scope: LeaderboardScope,
    seasonId: number,
  ): Promise<SoloLeaderboard> {
    if (scope === 'national' && player.country === null) return { entries: [], you: null };
    const where: FindOptionsWhere<SoloBestEntity> =
      scope === 'national' ? { seasonId, country: player.country ?? '' } : { seasonId };
    const bests = await this.bests(mode, where);
    const entries = bests.map((best, index) => bestEntry(best, index + 1));
    if (!isRegistered(player) || bests.some((best) => best.userId === player.id)) {
      return { entries, you: null };
    }
    return { entries, you: await this.bestOf(player.id, mode, where, scope) };
  }

  async bestOf(
    userId: string,
    mode: SoloMode,
    where: FindOptionsWhere<SoloBestEntity>,
    scope: LeaderboardScope = 'global',
  ): Promise<SoloLeaderboardEntry | null> {
    const own = await this.soloBests.findOne({
      where: { userId, ...where },
      relations: { user: true, game: true },
    });
    return own ? bestEntry(own, await this.rank(mode, own, scope)) : null;
  }

  async places(userId: string, mode: SoloMode, seasonId: number): Promise<ProfileBest | null> {
    const best = await this.soloBests.findOneBy({ userId, seasonId });
    return best && this.placed(mode, best);
  }

  async run(userId: string, mode: SoloMode, seasonId: number): Promise<ProfileRun | null> {
    const best = await this.soloBests.findOne({
      where: { userId, seasonId, season: { mode } },
      relations: { game: true },
    });
    if (!best) return null;
    const { country, achievedAt, game } = best;
    const [places, players, nationalPlayers] = await Promise.all([
      this.placed(mode, best),
      this.soloBests.countBy({ seasonId }),
      country === null ? null : this.soloBests.countBy({ seasonId, country }),
    ]);
    return {
      ...places,
      country,
      players,
      nationalPlayers,
      stats: game.stats,
      achievedAt: achievedAt.toISOString(),
      replayGameId: game.replayId === null ? null : game.id,
    };
  }

  private async placed(mode: SoloMode, best: SoloBestEntity): Promise<ProfileBest> {
    const [globalPlace, nationalPlace] = await Promise.all([
      this.rank(mode, best, 'global'),
      best.country === null ? null : this.rank(mode, best, 'national'),
    ]);
    return { result: best.result, globalPlace, nationalPlace };
  }

  async top(mode: SoloMode, seasonId: number): Promise<SoloLeaderboardEntry[]> {
    const bests = await this.bests(mode, { seasonId });
    return bests.map((best, index) => bestEntry(best, index + 1));
  }

  async own(player: SessionUser, mode: SoloMode, seasonId: number): Promise<SoloLeaderboard> {
    const games = await this.games
      .createQueryBuilder('game')
      .innerJoin('game.user', 'user')
      .innerJoin('game.settings', 'settings')
      .select(['game', 'user.id', 'user.username', 'user.avatarUrl'])
      .where('game.userId = :userId', { userId: player.id })
      .andWhere('game.mode = :mode', { mode })
      .andWhere('game.status = :finish', { finish: SOLO_FINISH[mode] })
      .andWhere('settings.seasonId = :seasonId', { seasonId })
      .orderBy(gameResult(mode), direction(mode))
      .addOrderBy('game.playedAt', 'ASC')
      .limit(SOLO_LEADERBOARD_SIZE)
      .getMany();
    const entries = games.map((game, index) =>
      toEntry(
        index + 1,
        game.user,
        resultOf(mode, game),
        game.stats.shotsPerSecond,
        game.playedAt,
        game,
      ),
    );
    return { entries, you: null };
  }

  private bests(
    mode: SoloMode,
    where: FindOptionsWhere<SoloBestEntity>,
  ): Promise<SoloBestEntity[]> {
    return this.soloBests.find({
      where,
      relations: { user: true, game: true },
      select: {
        userId: true,
        seasonId: true,
        result: true,
        shotsPerSecond: true,
        achievedAt: true,
        user: { id: true, username: true, avatarUrl: true },
        game: { id: true, replayId: true, headStartMs: true, stats: true },
      },
      order: { result: direction(mode), achievedAt: 'ASC' },
      take: SOLO_LEADERBOARD_SIZE,
    });
  }

  private async rank(mode: SoloMode, best: Best, scope: LeaderboardScope): Promise<number> {
    const better = SOLO_RANKING[mode] === 'lowest' ? '<' : '>';
    const query = this.soloBests
      .createQueryBuilder('best')
      .where('best.seasonId = :seasonId', { seasonId: best.seasonId })
      .andWhere(
        `(best.result ${better} :result OR (best.result = :result AND best.achievedAt < :at))`,
        { result: best.result, at: best.achievedAt },
      );
    if (scope === 'national') query.andWhere('best.country = :country', { country: best.country });
    return (await query.getCount()) + 1;
  }
}
