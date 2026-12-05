import type { GameSettings, HandlingSettings } from '@blubbio/game';
import type { GameMode } from '@blubbio/shared';
import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

// userId is null for guests and deleted players.
export interface ReplaySeatPlayer {
  userId: string | null;
  username: string;
}

export interface StoredRound {
  seed: number;
  duration: number;
  winner: number | null;
  // By seat
  handlings: HandlingSettings[];
  // By seat, `encodeInputs` of everything that reached that board
  inputs: string[];
  // By seat, the rainbow meter each board started with, when the round before carried some in
  rainbows?: number[];
}

// One per played game (a whole match, every round), shared by every player's row in `games`.
@Entity('replays')
export class ReplayEntity {
  @PrimaryColumn({ type: 'uuid', primaryKeyConstraintName: 'PK_replays' })
  id: string;

  @Column({ type: 'varchar', length: 16 })
  mode: GameMode;

  @Column({ name: 'rules_version', type: 'integer' })
  rulesVersion: number;

  @Column({ type: 'jsonb' })
  settings: GameSettings;

  // Of every round together
  @Column({ name: 'duration_ms', type: 'integer' })
  durationMs: number;

  // By seat; the inputs apart, so lists can read the players without them.
  @Column({ type: 'jsonb' })
  players: ReplaySeatPlayer[];

  // Rounds won, by seat
  @Column({ type: 'jsonb' })
  wins: number[];

  // In order; seeds are unsigned 32-bit, which JSON numbers hold.
  @Column({ type: 'jsonb' })
  rounds: StoredRound[];

  @CreateDateColumn({ name: 'played_at', type: 'timestamptz' })
  playedAt: Date;
}
