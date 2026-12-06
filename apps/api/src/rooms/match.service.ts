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

interface Match {
  players: RoomPlayer[];
  referee: Referee;
}

// The rounds a room's match has finished, saved together when the match ends
interface PlayedMatch {
  players: RoomPlayer[];
  rounds: MatchRound[];
  // By seat, each board's rainbow meter when the last round ended
  rainbows: number[];
}

// The matches being played, by room. Like rooms, they live in this one API instance's memory.
@Injectable()
export class MatchService {
  private readonly logger = new Logger(MatchService.name);
  private readonly matches = new Map<string, Match>();
  private readonly played = new Map<string, PlayedMatch>();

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
    const played = this.played.get(roomId);
    const first = played?.rounds[0];
    const settings =
      first?.replay.settings ?? this.gameSettings.currentFor('versus', variant).settings;
    const start: MatchStart = {
      rulesVersion: GAME_RULES_VERSION,
      settings,
      seed: randomInt(MAX_SEED + 1),
      playerIds: players.map((player) => player.id),
      handlings: players.map((player) => player.handling),
      startsAt: this.serverTime() + MATCH_LEAD_MS,
      rainbows: played?.rainbows.map((meter) => nextRoundRainbow(settings, meter)),
    };
    this.matches.set(roomId, { players: [...players], referee: createReferee(start) });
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

  // The series is over: its finished rounds are saved as one game, `winner` null if the host
  // ended it.
  closeSeries(roomId: string, winner: number | null, ratingChanges: number[] | null = null): void {
    const played = this.played.get(roomId);
    this.played.delete(roomId);
    if (!played) return;
    this.games
      .recordMatch(played.players, played.rounds, winner, ratingChanges)
      .catch((error: unknown) => this.logger.error('Recording a versus match failed', error));
  }

  // Ended by the host: the round has no result and isn't kept.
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
    const played = this.played.get(roomId) ?? { players: match.players, rounds: [], rainbows: [] };
    played.rounds.push({ replay, winner: result.winner });
    played.rainbows = match.referee.state.boards.map((board) => board.rainbow);
    this.played.set(roomId, played);
    return { ...result, record: recordMatch(replay) };
  }
}
