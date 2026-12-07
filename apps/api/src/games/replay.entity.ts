import type { GameSettings, HandlingSettings, Ms, Tenths } from '@blubbio/game';
import type { GameMode, BySeat } from '@blubbio/shared';
import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

export interface ReplaySeatPlayer {
  userId: string | null;
  username: string;
}

interface StoredRound {
  seed: number;
  duration: number;
  winner: number | null;
  handlings: BySeat<HandlingSettings>;
  inputs: BySeat<string>;
  rainbows?: BySeat<Tenths>;
}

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

  @Column({ name: 'duration_ms', type: 'integer' })
  durationMs: Ms;

  @Column({ type: 'jsonb' })
  players: BySeat<ReplaySeatPlayer>;

  @Column({ type: 'jsonb' })
  wins: BySeat<number>;

  @Column({ type: 'jsonb' })
  rounds: StoredRound[];

  @CreateDateColumn({ name: 'played_at', type: 'timestamptz' })
  playedAt: Date;
}
