import { Injectable, Logger } from '@nestjs/common';
import {
  GAME_RULES_VERSION,
  MAX_SEED,
  type GameEdit,
  type GameSettings,
  type PlayerInput,
  type SeatedInput,
  nextRoundRainbow,
  type Ms,
  type Tenths,
} from '@blubbio/game';
import {
  MATCH_LEAD_MS,
  type MatchEnd,
  type MatchSnapshot,
  type MatchStart,
  type MatchTick,
  type Referee,
  type RoomPlayer,
  acceptEdit,
  acceptInput,
  createReferee,
  recordMatch,
  refereeReplay,
  refereeResult,
  refereeSnapshot,
  settleReferee,
  type BySeat,
} from '@blubbio/shared';
import { randomInt } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { GamesService } from '../games/games.service';
import type { MatchRound } from '../games/games.service';

interface Series {
  players: BySeat<RoomPlayer>;
  rounds: MatchRound[];
  rainbows: BySeat<Tenths>;
  referee: Referee | null;
  season: number | null;
  edited: boolean;
}

interface Playing {
  series: Series;
  referee: Referee;
}

@Injectable()
export class MatchService {
  private readonly logger = new Logger(MatchService.name);
  private readonly series = new Map<string, Series>();

  constructor(private readonly games: GamesService) {}

  serverTime(): Ms {
    return performance.now();
  }

  start(
    roomId: string,
    players: RoomPlayer[],
    first: GameSettings,
    season: number | null,
  ): MatchStart {
    const series = this.series.get(roomId);
    const settings = series?.rounds[0]?.replay.settings ?? first;
    const start: MatchStart = {
      rulesVersion: GAME_RULES_VERSION,
      settings,
      seed: randomInt(MAX_SEED + 1),
      playerIds: players.map((player) => player.id),
      handlings: players.map((player) => player.handling),
      startsAt: this.serverTime() + MATCH_LEAD_MS,
      rainbows: series?.rainbows.map((meter) => nextRoundRainbow(settings, meter)),
    };
    const referee = createReferee(start);
    if (series) series.referee = referee;
    else {
      this.series.set(roomId, {
        players: [...players],
        rounds: [],
        rainbows: [],
        referee,
        season,
        edited: false,
      });
    }
    return start;
  }

  input(roomId: string, playerId: string, input: PlayerInput): SeatedInput | null {
    const match = this.playing(roomId);
    const seat = match?.referee.start.playerIds.indexOf(playerId) ?? -1;
    if (!match || seat === -1) return null;
    const accepted = acceptInput(match.referee, seat, input, this.gameTime(match.referee));
    if (!accepted) return null;
    match.series.referee = accepted.referee;
    return accepted.input;
  }

  edit(roomId: string, seat: number, edit: GameEdit): SeatedInput | null {
    const match = this.playing(roomId);
    if (!match) return null;
    const accepted = acceptEdit(match.referee, seat, edit, this.gameTime(match.referee));
    if (!accepted) return null;
    match.series.referee = accepted.referee;
    match.series.edited = true;
    return accepted.input;
  }

  edited(roomId: string): boolean {
    return this.series.get(roomId)?.edited ?? false;
  }

  tick(roomId: string): { tick: MatchTick; end: MatchEnd | null } | null {
    const match = this.playing(roomId);
    if (!match) return null;
    const now = this.gameTime(match.referee);
    if (now < 0) return null;
    const { referee, tick } = settleReferee(match.referee, now);
    match.series.referee = referee;
    const result = refereeResult(referee);
    const end =
      result && this.finish(match.series, referee, { winner: result.winner, reason: 'knockout' });
    return { tick, end };
  }

  usernames(roomId: string): BySeat<string> {
    return this.series.get(roomId)?.players.map((player) => player.username) ?? [];
  }

  snapshot(roomId: string): MatchSnapshot | null {
    const match = this.playing(roomId);
    return match ? refereeSnapshot(match.referee) : null;
  }

  leave(roomId: string, playerId: string): MatchEnd | null {
    const match = this.playing(roomId);
    const seat = match?.referee.start.playerIds.indexOf(playerId) ?? -1;
    if (!match || seat === -1) return null;
    const { referee } = settleReferee(match.referee, Math.max(0, this.gameTime(match.referee)));
    const result = refereeResult(referee);
    const winner = referee.start.playerIds.findIndex((id) => id !== playerId);
    return this.finish(
      match.series,
      referee,
      result ? { winner: result.winner, reason: 'knockout' } : { winner, reason: 'left' },
    );
  }

  abort(roomId: string): MatchEnd | null {
    const match = this.playing(roomId);
    if (!match) return null;
    match.series.referee = null;
    return { winner: null, reason: 'host', record: recordMatch(refereeReplay(match.referee)) };
  }

  async closeSeries(
    roomId: string,
    winner: number | null,
    ratingChanges: BySeat<number> | null = null,
  ): Promise<void> {
    const series = this.series.get(roomId);
    this.series.delete(roomId);
    if (!series || series.rounds.length === 0) return;
    const outcome = { winner, season: series.season, ratingChanges };
    try {
      await this.games.recordMatch(series.players, series.rounds, outcome);
    } catch (error) {
      this.logger.error('Recording a versus match failed', error);
    }
  }

  private playing(roomId: string): Playing | null {
    const series = this.series.get(roomId);
    return series?.referee ? { series, referee: series.referee } : null;
  }

  private gameTime(referee: Referee): number {
    return Math.floor(this.serverTime() - referee.start.startsAt);
  }

  private finish(series: Series, referee: Referee, result: Omit<MatchEnd, 'record'>): MatchEnd {
    const replay = refereeReplay(referee);
    series.rounds.push({ replay, winner: result.winner });
    series.rainbows = referee.state.boards.map((board) => board.rainbow);
    series.referee = null;
    return { ...result, record: recordMatch(replay) };
  }
}
