import { Injectable, Logger } from '@nestjs/common';
import {
  GAME_RULES_VERSION,
  MAX_SEED,
  type PlayerInput,
  type SeatedInput,
  nextRoundRainbow,
} from '@blubbio/game';
import {
  MATCH_LEAD_MS,
  type MatchEnd,
  type MatchSnapshot,
  type MatchStart,
  type MatchTick,
  type Referee,
  type RoomPlayer,
  type Variant,
  acceptInput,
  createReferee,
  recordMatch,
  refereeReplay,
  refereeResult,
  refereeSnapshot,
  settleReferee,
} from '@blubbio/shared';
import { randomInt } from 'node:crypto';
import { performance } from 'node:perf_hooks';
import { GameSettingsService } from '../game-settings/game-settings.service';
import { GamesService } from '../games/games.service';
import type { MatchRound } from '../games/games.service';

// A room's match: its finished rounds, saved together when it ends, and the round being played
interface Series {
  // By seat, as the first round started
  players: RoomPlayer[];
  rounds: MatchRound[];
  // By seat, each board's rainbow meter when the last round ended
  rainbows: number[];
  // Null between rounds
  referee: Referee | null;
}

interface Playing {
  series: Series;
  referee: Referee;
}

// The matches being played, by room. Like rooms, they live in this one API instance's memory.
@Injectable()
export class MatchService {
  private readonly logger = new Logger(MatchService.name);
  private readonly series = new Map<string, Series>();

  constructor(
    private readonly games: GamesService,
    private readonly gameSettings: GameSettingsService,
  ) {}

  // Never jumps, unlike the wall clock: players only need their offset to it.
  serverTime(): number {
    return performance.now();
  }

  // One round of the room's series; players by seat. Every round plays the settings of the
  // first: the match is one replay with one set of settings.
  start(roomId: string, players: RoomPlayer[], variant: Variant): MatchStart {
    const series = this.series.get(roomId);
    const settings =
      series?.rounds[0]?.replay.settings ??
      this.gameSettings.currentFor('versus', variant).settings;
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
    else this.series.set(roomId, { players: [...players], rounds: [], rainbows: [], referee });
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

  // Plays what can no longer change and ends the round on a knockout.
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

  // By seat
  usernames(roomId: string): string[] {
    return this.series.get(roomId)?.players.map((player) => player.username) ?? [];
  }

  snapshot(roomId: string): MatchSnapshot | null {
    const match = this.playing(roomId);
    return match ? refereeSnapshot(match.referee) : null;
  }

  // Leaving loses the round, unless a knockout had already decided it.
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

  // Ended by the host: the round being played has no result and isn't kept.
  abort(roomId: string): MatchEnd | null {
    const match = this.playing(roomId);
    if (!match) return null;
    match.series.referee = null;
    return { winner: null, reason: 'host', record: recordMatch(refereeReplay(match.referee)) };
  }

  // The series is over: its finished rounds are saved as one game, `winner` null if the host
  // ended it.
  closeSeries(roomId: string, winner: number | null, ratingChanges: number[] | null = null): void {
    const series = this.series.get(roomId);
    this.series.delete(roomId);
    if (!series || series.rounds.length === 0) return;
    this.games
      .recordMatch(series.players, series.rounds, winner, ratingChanges)
      .catch((error: unknown) => this.logger.error('Recording a versus match failed', error));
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
