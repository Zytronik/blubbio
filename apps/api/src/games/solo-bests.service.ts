import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  NEWS_RANK,
  SOLO_FINISH,
  SOLO_LEADERBOARD_SIZE,
  SOLO_RANKING,
  type LeaderboardScope,
  type SessionUser,
  type SoloBest,
  type SoloLeaderboard,
  type SoloLeaderboardEntry,
  type SoloMode,
  isBetterResult,
  isRegistered,
  soloResult,
} from '@blubbio/shared';
import { type FindOptionsWhere, Repository } from 'typeorm';
import { UserEntity } from '../users/user.entity';
import { GameEntity } from './game.entity';
import { NewsEntity } from './news.entity';
import { SoloBestEntity } from './solo-best.entity';

type Best = Pick<SoloBestEntity, 'settingsId' | 'result' | 'achievedAt' | 'country'>;

function toEntry(
  rank: number,
  { username, avatarUrl }: Pick<UserEntity, 'username' | 'avatarUrl'>,
  result: number,
  shotsPerSecond: number,
  achievedAt: Date,
  { id, replayId, mods, headStartMs }: Pick<GameEntity, 'id' | 'replayId' | 'mods' | 'headStartMs'>,
): SoloLeaderboardEntry {
  return {
    rank,
    username,
    avatarUrl,
    result,
    shotsPerSecond,
    mods,
    headStart: headStartMs,
    achievedAt: achievedAt.toISOString(),
    replayGameId: replayId === null ? null : id,
  };
}

function bestEntry(best: SoloBestEntity, rank: number): SoloLeaderboardEntry {
  return toEntry(rank, best.user, best.result, best.shotsPerSecond, best.achievedAt, best.game);
}

// The SQL order of results, best first
function direction(mode: SoloMode): 'ASC' | 'DESC' {
  return SOLO_RANKING[mode] === 'lowest' ? 'ASC' : 'DESC';
}

// A game's result in SQL, for the player's own list, as `soloResult` counts it
function gameResult(mode: SoloMode): string {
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
    {
      headStart: game.headStartMs,
    },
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

  // In the season of the settings the game was played with
  async record(
    mode: SoloMode,
    game: GameEntity,
    settingsId: number,
    country: string | null,
  ): Promise<SoloBest> {
    const result = resultOf(mode, game);
    const previous = await this.soloBests.findOneBy({ userId: game.userId, settingsId });
    const worse = SOLO_RANKING[mode] === 'lowest' ? '>' : '<';
    // One statement, so two runs finishing at once can't replace a better result.
    await this.soloBests.query(
      `INSERT INTO "solo_bests"
         ("user_id", "settings_id", "game_id", "result", "shots_per_second", "achieved_at",
          "country")
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT ("user_id", "settings_id") DO UPDATE SET
         "game_id" = EXCLUDED."game_id",
         "result" = EXCLUDED."result",
         "shots_per_second" = EXCLUDED."shots_per_second",
         "achieved_at" = EXCLUDED."achieved_at",
         "country" = EXCLUDED."country"
       WHERE "solo_bests"."result" ${worse} EXCLUDED."result"`,
      [game.userId, settingsId, game.id, result, game.stats.shotsPerSecond, game.playedAt, country],
    );
    const improved = !previous || isBetterResult(mode, result, previous.result);
    const best: Best =
      previous && !improved ? previous : { settingsId, result, achievedAt: game.playedAt, country };
    const rank = await this.rank(mode, best, 'global');
    if (improved && rank <= NEWS_RANK) {
      await this.news.insert({ userId: game.userId, mode, settingsId, rank, result });
    }
    return { result, previousBest: previous?.result ?? null, rank };
  }

  // Global: everyone's best. National: only the player's country; empty when it's unknown.
  async leaderboard(
    player: SessionUser,
    mode: SoloMode,
    scope: LeaderboardScope,
    settingsId: number,
  ): Promise<SoloLeaderboard> {
    if (scope === 'national' && player.country === null) return { entries: [], you: null };
    const where: FindOptionsWhere<SoloBestEntity> =
      scope === 'national' ? { settingsId, country: player.country ?? '' } : { settingsId };
    const bests = await this.soloBests.find({
      where,
      relations: { user: true, game: true },
      // Every primary column: with a join and a limit, TypeORM pages by them.
      select: {
        userId: true,
        settingsId: true,
        result: true,
        shotsPerSecond: true,
        achievedAt: true,
        user: { id: true, username: true, avatarUrl: true },
        game: { id: true, replayId: true, mods: true, headStartMs: true },
      },
      order: { result: direction(mode), achievedAt: 'ASC' },
      take: SOLO_LEADERBOARD_SIZE,
    });
    const entries = bests.map((best, index) => bestEntry(best, index + 1));
    if (!isRegistered(player) || bests.some((best) => best.userId === player.id)) {
      return { entries, you: null };
    }
    const own = await this.soloBests.findOne({
      where: { userId: player.id, ...where },
      relations: { user: true, game: true },
    });
    return { entries, you: own ? bestEntry(own, await this.rank(mode, own, scope)) : null };
  }

  // The player's own finished games of the season, best first: their personal leaderboard.
  async own(player: SessionUser, mode: SoloMode, settingsId: number): Promise<SoloLeaderboard> {
    const games = await this.games
      .createQueryBuilder('game')
      .innerJoin('game.user', 'user')
      .select(['game', 'user.id', 'user.username', 'user.avatarUrl'])
      .where('game.userId = :userId', { userId: player.id })
      .andWhere('game.mode = :mode', { mode })
      .andWhere('game.status = :finish', { finish: SOLO_FINISH[mode] })
      .andWhere('game.settingsId = :settingsId', { settingsId })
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

  // 1 + the bests ahead: better, or as good but earlier. Uses the result indexes.
  private async rank(mode: SoloMode, best: Best, scope: LeaderboardScope): Promise<number> {
    const better = SOLO_RANKING[mode] === 'lowest' ? '<' : '>';
    const query = this.soloBests
      .createQueryBuilder('best')
      .where('best.settingsId = :settingsId', { settingsId: best.settingsId })
      .andWhere(
        `(best.result ${better} :result OR (best.result = :result AND best.achievedAt < :at))`,
        { result: best.result, at: best.achievedAt },
      );
    if (scope === 'national') query.andWhere('best.country = :country', { country: best.country });
    return (await query.getCount()) + 1;
  }
}
