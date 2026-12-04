import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { decodeInputs } from '@blubbio/game';
import {
  DELETED_PLAYER,
  type GameMode,
  type GameReplay,
  PROFILE_GAMES_PAGE_SIZE,
  type ProfileGamesPage,
  type ReplayFile,
  type ReplayPlayer,
  type ReplaySeriesGame,
  encodeReplayFile,
  usernameKey,
} from '@blubbio/shared';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import { LessThan, Repository } from 'typeorm';
import { UserEntity } from '../users/user.entity';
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
    seed: replay.seed,
    duration: replay.durationMs,
    seats: replay.handlings.map((handling, seat) => ({
      ...toPlayer(replay.players[seat] ?? { userId: null, username: '' }),
      handling,
      inputs: decodeInputs(replay.inputs[seat] ?? '', Infinity) ?? [],
    })),
  };
}

@Injectable()
export class ReplaysService {
  constructor(
    @InjectRepository(GameEntity)
    private readonly games: Repository<GameEntity>,
    @InjectRepository(ReplayEntity)
    private readonly replays: Repository<ReplayEntity>,
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
  ) {}

  async profileGames(
    username: string,
    mode: GameMode | undefined,
    before: string | undefined,
  ): Promise<ProfileGamesPage> {
    const user = await this.users.findOneBy({ usernameKey: usernameKey(username) });
    if (!user) throw new NotFoundException(`There's no player called ${username}.`);
    const games = await this.games.find({
      select: {
        id: true,
        mode: true,
        status: true,
        durationMs: true,
        stats: true,
        playedAt: true,
        seat: true,
        replay: { id: true, players: true },
      },
      relations: { replay: true },
      where: {
        userId: user.id,
        ...(mode && { mode }),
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
        playedAt: game.playedAt.toISOString(),
        opponents: (game.replay?.players ?? [])
          .filter((_, seat) => seat !== game.seat)
          .map(toPlayer),
        hasReplay: game.replay !== null,
      })),
      hasMore: games.length > PROFILE_GAMES_PAGE_SIZE,
    };
  }

  async gameReplay(gameId: string): Promise<GameReplay> {
    const game = await this.games.findOne({ where: { id: gameId }, relations: { replay: true } });
    if (!game?.replay || game.seat === null) {
      throw new NotFoundException("This game wasn't kept as a replay.");
    }
    const file = await encodeReplayFile(toFile(game.replay), (text) => compress(text));
    return {
      file: Buffer.from(file).toString('base64'),
      seat: game.seat,
      series: await this.series(game, game.replay),
    };
  }

  // The player's rounds of the match this game was one of, in order
  private async series(game: GameEntity, replay: ReplayEntity): Promise<ReplaySeriesGame[]> {
    const { seriesId, seriesRound } = replay;
    if (seriesId === null) return [{ id: game.id, round: 1, status: game.status }];
    const rounds = await this.games.find({
      select: { id: true, status: true, replay: { id: true, seriesRound: true } },
      relations: { replay: true },
      where: { userId: game.userId, replay: { seriesId } },
      order: { replay: { seriesRound: 'ASC' } },
    });
    return rounds.map((round) => ({
      id: round.id,
      round: round.replay?.seriesRound ?? seriesRound ?? 1,
      status: round.status,
    }));
  }

  // Before the account goes: their name leaves the replays they shared with others.
  async forgetPlayer(userId: string): Promise<void> {
    await this.replays.query(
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

  // After the account went: the replays none of the remaining games point to.
  async removeUnused(): Promise<void> {
    await this.replays.query(
      `DELETE FROM "replays" WHERE NOT EXISTS (
         SELECT 1 FROM "games" WHERE "games"."replay_id" = "replays"."id")`,
    );
  }
}
