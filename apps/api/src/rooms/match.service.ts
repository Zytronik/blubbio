import { Injectable, Logger } from '@nestjs/common';
import {
  GAME_RULES_VERSION,
  MAX_SEED,
  type PlayerInput,
  type SeatedInput,
  VERSUS_SETTINGS,
} from '@blubbio/game';
import {
  MATCH_LEAD_MS,
  type MatchEnd,
  type MatchSnapshot,
  type MatchStart,
  type MatchTick,
  type Referee,
  type RoomPlayer,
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
import { GamesService } from '../games/games.service';
import type { ReplaySeriesRound } from '../games/replay.entity';

interface Match {
  players: RoomPlayer[];
  referee: Referee;
  series: ReplaySeriesRound | null;
}

// The matches being played, by room. Like rooms, they live in this one API instance's memory.
@Injectable()
export class MatchService {
  private readonly logger = new Logger(MatchService.name);
  private readonly matches = new Map<string, Match>();

  constructor(private readonly games: GamesService) {}

  // Never jumps, unlike the wall clock: players only need their offset to it.
  serverTime(): number {
    return performance.now();
  }

  // One round of the room's series; players by seat
  start(roomId: string, players: RoomPlayer[], series: ReplaySeriesRound | null): MatchStart {
    const start: MatchStart = {
      rulesVersion: GAME_RULES_VERSION,
      settings: VERSUS_SETTINGS,
      seed: randomInt(MAX_SEED + 1),
      playerIds: players.map((player) => player.id),
      handlings: players.map((player) => player.handling),
      startsAt: this.serverTime() + MATCH_LEAD_MS,
    };
    this.matches.set(roomId, { players: [...players], referee: createReferee(start), series });
    return start;
  }

  input(roomId: string, playerId: string, input: PlayerInput): SeatedInput | null {
    const match = this.matches.get(roomId);
    const seat = match?.referee.start.playerIds.indexOf(playerId) ?? -1;
    if (!match || seat === -1) return null;
    const accepted = acceptInput(match.referee, seat, input, this.gameTime(match));
    if (!accepted) return null;
    match.referee = accepted.referee;
    return accepted.input;
  }

  // Plays what can no longer change and ends the match on a knockout.
  tick(roomId: string): { tick: MatchTick; end: MatchEnd | null } | null {
    const match = this.matches.get(roomId);
    const now = match && this.gameTime(match);
    if (!match || now === undefined || now < 0) return null;
    const { referee, tick } = settleReferee(match.referee, now);
    match.referee = referee;
    const result = refereeResult(referee);
    const end = result && this.finish(roomId, match, { winner: result.winner, reason: 'knockout' });
    return { tick, end };
  }

  // By seat, as they were when the match started
  usernames(roomId: string): string[] {
    return this.matches.get(roomId)?.players.map((player) => player.username) ?? [];
  }

  snapshot(roomId: string): MatchSnapshot | null {
    const match = this.matches.get(roomId);
    return match ? refereeSnapshot(match.referee) : null;
  }

  // Leaving loses the match, unless a knockout had already decided it.
  leave(roomId: string, playerId: string): MatchEnd | null {
    const match = this.matches.get(roomId);
    const seat = match?.referee.start.playerIds.indexOf(playerId) ?? -1;
    if (!match || seat === -1) return null;
    match.referee = settleReferee(match.referee, Math.max(0, this.gameTime(match))).referee;
    const result = refereeResult(match.referee);
    const winner = match.referee.start.playerIds.findIndex((id) => id !== playerId);
    return this.finish(
      roomId,
      match,
      result ? { winner: result.winner, reason: 'knockout' } : { winner, reason: 'left' },
    );
  }

  // Ended by the host: no result, nothing kept but what the players were sent.
  abort(roomId: string): MatchEnd | null {
    const match = this.matches.get(roomId);
    if (!match) return null;
    this.matches.delete(roomId);
    return { winner: null, reason: 'host', record: recordMatch(refereeReplay(match.referee)) };
  }

  private gameTime(match: Match): number {
    return Math.floor(this.serverTime() - match.referee.start.startsAt);
  }

  private finish(roomId: string, match: Match, result: Omit<MatchEnd, 'record'>): MatchEnd {
    this.matches.delete(roomId);
    const replay = refereeReplay(match.referee);
    this.games
      .recordVersus(match.players, replay, result.winner, match.series)
      .catch((error: unknown) => this.logger.error('Recording a versus match failed', error));
    return { ...result, record: recordMatch(replay) };
  }
}
