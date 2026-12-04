import type { GameSettings, HandlingSettings } from '@blubbio/game';
import type { GameMode } from '@blubbio/shared';
import { Column, CreateDateColumn, Entity, Index, PrimaryColumn } from 'typeorm';

// userId is null for guests and deleted players.
export interface ReplaySeatPlayer {
  userId: string | null;
  username: string;
}

// Which round of a room's match a replay was
export interface ReplaySeriesRound {
  id: string;
  round: number;
}

// One per played game, shared by every player's row in `games`.
@Entity('replays')
export class ReplayEntity {
  @PrimaryColumn({ type: 'uuid', primaryKeyConstraintName: 'PK_replays' })
  id: string;

  @Column({ type: 'varchar', length: 16 })
  mode: GameMode;

  @Column({ name: 'rules_version', type: 'integer' })
  rulesVersion: number;

  // Seeds are unsigned 32-bit, past Postgres' integer.
  @Column({ type: 'bigint', transformer: { to: (seed: number) => seed, from: Number } })
  seed: number;

  @Column({ type: 'jsonb' })
  settings: GameSettings;

  @Column({ name: 'duration_ms', type: 'integer' })
  durationMs: number;

  // By seat; the inputs apart, so lists can read the players without them.
  @Column({ type: 'jsonb' })
  players: ReplaySeatPlayer[];

  @Column({ type: 'jsonb' })
  handlings: HandlingSettings[];

  // By seat, `encodeInputs` of everything that reached that board
  @Column({ type: 'jsonb' })
  inputs: string[];

  // The rounds of one match share a series; single games have none.
  @Index('IDX_replays_series')
  @Column({ name: 'series_id', type: 'uuid', nullable: true })
  seriesId: string | null;

  @Column({ name: 'series_round', type: 'smallint', nullable: true })
  seriesRound: number | null;

  @CreateDateColumn({ name: 'played_at', type: 'timestamptz' })
  playedAt: Date;
}
