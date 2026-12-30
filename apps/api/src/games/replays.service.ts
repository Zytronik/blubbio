import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { decodeInputs } from '@blubbio/game';
import {
  DELETED_PLAYER,
  type ProfileGamesQuery,
  type GameReplay,
  PROFILE_GAMES_PAGE_SIZE,
  type ProfileGamesPage,
  type ReplayFile,
  type ReplayPlayer,
  encodeReplayFile,
} from '@blubbio/shared';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import { type EntityManager, IsNull, LessThan, Not, Repository } from 'typeorm';
import { Players } from '../users/players';
import type { UserEntity } from '../users/user.entity';
import { GameEntity } from './game.entity';
import { ReplayEntity, type ReplaySeatPlayer } from './replay.entity';

const compress = promisify(gzip);

function toPlayer({ userId, username }: ReplaySeatPlayer): ReplayPlayer {
  return { username, registered: userId !== null };
}

function toFile(replay: ReplayEntity): ReplayFile {
  return {
    mode: replay.mode,
    playedAt: replay.playedAt.toISOString(),
    rulesVersion: replay.rulesVersion,
    settings: replay.settings,
    players: replay.players.map(toPlayer),
    rounds: replay.rounds.map(({ seed, duration, winner, handlings, inputs, rainbows }) => ({
      seed,
      duration,
      winner,
      boards: handlings.map((handling, seat) => ({
        handling,
        inputs: decodeInputs(inputs[seat] ?? '', Infinity) ?? [],
        rainbow: rainbows?.[seat],
      })),
    })),
  };
}

function ownFirst(wins: number[], seat: number | null): number[] {
  const own = seat === null ? undefined : wins[seat];
  return own === undefined ? wins : [own, ...wins.filter((_, i) => i !== seat)];
}

@Injectable()
export class ReplaysService {
  constructor(
    @InjectRepository(GameEntity)
    private readonly games: Repository<GameEntity>,
    @InjectRepository(ReplayEntity)
    private readonly replays: Repository<ReplayEntity>,
    private readonly players: Players,
  ) {}

  async profileGames(username: string, query: ProfileGamesQuery): Promise<ProfileGamesPage> {
    return this.gamesOf(await this.players.player(username), query);
  }

  async gamesOf(
    user: UserEntity,
    { mode, season, before }: ProfileGamesQuery,
  ): Promise<ProfileGamesPage> {
    const games = await this.games.find({
      select: {
        id: true,
        mode: true,
        status: true,
        durationMs: true,
        stats: true,
        headStartMs: true,
        ratingChange: true,
        playedAt: true,
        seat: true,
        replay: { id: true, players: true, wins: true },
      },
      relations: { replay: true },
      where: {
        userId: user.id,
        ...(mode === 'ranked' ? { ratingChange: Not(IsNull()) } : mode && { mode }),
        ...(mode && season !== undefined && { settings: { seasonId: season } }),
        ...(before !== undefined && { playedAt: LessThan(new Date(before)) }),
      },
      order: { playedAt: 'DESC' },
      take: PROFILE_GAMES_PAGE_SIZE + 1,
    });
    return {
      games: games.slice(0, PROFILE_GAMES_PAGE_SIZE).map((game) => ({
        id: game.id,
        mode: game.mode,
        status: game.status,
        duration: game.durationMs,
        stats: game.stats,
        headStart: game.headStartMs,
        playedAt: game.playedAt.toISOString(),
        opponents: (game.replay?.players ?? [])
          .filter((_, seat) => seat !== game.seat)
          .map(toPlayer),
        score: ownFirst(game.replay?.wins ?? [], game.seat),
        ratingChange: game.ratingChange,
        hasReplay: game.replay !== null,
      })),
      hasMore: games.length > PROFILE_GAMES_PAGE_SIZE,
    };
  }

  async replayOf(gameId: string): Promise<{ file: ReplayFile; seat: number }> {
    const game = await this.games.findOne({ where: { id: gameId }, relations: { replay: true } });
    if (!game?.replay || game.seat === null) {
      throw new NotFoundException("This game wasn't kept as a replay.");
    }
    return { file: toFile(game.replay), seat: game.seat };
  }

  async gameReplay(gameId: string): Promise<GameReplay> {
    const { file, seat } = await this.replayOf(gameId);
    const bytes = await encodeReplayFile(file, (text) => compress(text));
    return { file: Buffer.from(bytes).toString('base64'), seat };
  }

  async forgetPlayer(userId: string, manager: EntityManager): Promise<void> {
    await manager.query(
      `UPDATE "replays" SET "players" = (
         SELECT jsonb_agg(
           CASE WHEN player->>'userId' = $1
             THEN jsonb_build_object('userId', null, 'username', $2::text)
             ELSE player END
           ORDER BY seat)
         FROM jsonb_array_elements("players") WITH ORDINALITY AS seats(player, seat))
       WHERE "players" @> jsonb_build_array(jsonb_build_object('userId', $1::text))`,
      [userId, DELETED_PLAYER],
    );
  }

  async removeUnused(manager: EntityManager): Promise<void> {
    await manager.query(
      `DELETE FROM "replays" WHERE NOT EXISTS (
         SELECT 1 FROM "games" WHERE "games"."replay_id" = "replays"."id")`,
    );
  }
}
