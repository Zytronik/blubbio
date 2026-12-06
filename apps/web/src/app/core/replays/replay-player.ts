import type {
  GameEvent,
  GameState,
  PlayStats,
  Playback,
  PlaybackPosition,
  Replay,
} from '@blubbio/game';
import type { ReplayEngine } from './replay-engines';

// What the speed keys step through, as YouTube's
export const SPEEDS = [0.1, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 5, 10];
const MIN_SPEED = 0.1;
const MAX_SPEED = 10;
// "Previous" while playing skips the stop just passed, as a video player's back button does.
const PREVIOUS_GRACE_MS = 300;

interface ReplayFrame {
  t: number;
  // In the order the player was made with
  boards: GameState[];
  events: GameEvent[][];
}

// Where the seek bar marks a board: its shots and the garbage landing on it, in order, and
// when it was knocked out, if it was
interface BoardMarks {
  stops: number[];
  knockedOutAt: number | null;
}

// Plays boards of one game on their own, each from its own replay, on a clock that can pause,
// seek and change speed. Framework-free, like MatchSession: the view calls `frame` every frame.
export class ReplayPlayer {
  readonly duration: number;
  private readonly playbacks: Playback[];
  private readonly marks: BoardMarks[];
  // Which board the stops, stats and graph follow
  private watchedIndex = 0;
  private positions: PlaybackPosition[];
  // The clock: at `since` (performance time) it showed `from`.
  private from: number;
  private since = 0;
  private speedValue = 1;
  private playingValue = false;

  constructor(
    private readonly engine: ReplayEngine,
    boards: Replay[],
    startAt = 0,
  ) {
    this.playbacks = boards.map((board) => engine.createPlayback(board));
    this.duration = boards[0]?.duration ?? 0;
    this.marks = this.playbacks.map((playback) => {
      const end = engine.playbackAt(playback, this.duration).state;
      return {
        stops: [...new Set([...playback.shots, ...playback.landings])].toSorted((a, b) => a - b),
        knockedOutAt: end.status === 'lost' ? end.endedAt : null,
      };
    });
    this.from = this.clamp(startAt);
    this.positions = this.playbacks.map((playback) => engine.playbackAt(playback, this.from));
  }

  private get watched(): Playback {
    const playback = this.playbacks[this.watchedIndex];
    if (!playback) throw new RangeError('A replay player has at least one board');
    return playback;
  }

  // A board's playback and when it was knocked out, for the seek bar's graph
  board(index: number): { playback: Playback; knockedOutAt: number | null } | null {
    const playback = this.playbacks[index];
    return playback ? { playback, knockedOutAt: this.marks[index]?.knockedOutAt ?? null } : null;
  }

  private get stops(): number[] {
    return this.marks[this.watchedIndex]?.stops ?? [];
  }

  // Follows another board; the clock goes on as it was.
  watch(index: number): void {
    if (this.playbacks[index]) this.watchedIndex = index;
  }

  get speed(): number {
    return this.speedValue;
  }

  get playing(): boolean {
    return this.playingValue;
  }

  time(now: number): number {
    if (!this.playingValue) return this.from;
    return this.clamp(this.from + (now - this.since) * this.speedValue);
  }

  // From the end, it starts over.
  play(now: number): void {
    if (this.time(now) >= this.duration) this.seek(0, now);
    this.hold(now);
    this.playingValue = true;
  }

  pause(now: number): void {
    this.hold(now);
    this.playingValue = false;
  }

  toggle(now: number): void {
    if (this.playingValue) this.pause(now);
    else this.play(now);
  }

  setSpeed(speed: number, now: number): void {
    this.hold(now);
    this.speedValue = Math.min(MAX_SPEED, Math.max(MIN_SPEED, speed));
  }

  seek(t: number, now: number): void {
    this.from = this.clamp(t);
    this.since = now;
    this.positions = this.playbacks.map((playback) => this.engine.playbackAt(playback, this.from));
  }

  // To the watched board's next or previous shot or garbage landing
  skip(direction: 1 | -1, now: number): void {
    const t = this.time(now);
    const stop =
      direction === 1
        ? this.stops.find((at) => at > t)
        : this.stops.findLast((at) => at < t - (this.playingValue ? PREVIOUS_GRACE_MS : 0));
    this.seek(stop ?? (direction === 1 ? this.duration : 0), now);
  }

  // Pauses at the end and stays there.
  frame(now: number): ReplayFrame {
    const t = this.time(now);
    if (this.playingValue && t >= this.duration) this.pause(now);
    const events: GameEvent[][] = [];
    this.positions = this.positions.map((position, i) => {
      const playback = this.playbacks[i];
      if (!playback) return position;
      const played = this.engine.playForward(playback, position, t);
      events.push(played.events);
      return played.position;
    });
    return { t, boards: this.positions.map((position) => position.state), events };
  }

  stats(board: GameState, t: number): PlayStats {
    return this.engine.statsAt(this.watched, board, t);
  }

  private hold(now: number): void {
    this.from = this.time(now);
    this.since = now;
  }

  private clamp(t: number): number {
    return Math.min(Math.max(t, 0), this.duration);
  }
}
