import type { ModId, PlayStats } from '@blubbio/game';
import type { GameMode, GameResult } from '@blubbio/shared';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { ModeSettingsEntity } from '../game-settings/mode-settings.entity';
import { UserEntity } from '../users/user.entity';
import { ReplayEntity } from './replay.entity';

@Entity('games')
@Index('IDX_games_user_mode', ['userId', 'mode', 'playedAt'])
@Index('IDX_games_replay', ['replayId'])
@Index('IDX_games_user_settings', ['userId', 'settingsId', 'durationMs'])
export class GameEntity {
  @PrimaryColumn({ type: 'uuid', primaryKeyConstraintName: 'PK_games' })
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'FK_games_user' })
  user: UserEntity;

  @Column({ type: 'varchar', length: 16 })
  mode: GameMode;

  @Column({ type: 'varchar', length: 8 })
  status: GameResult;

  @Column({ name: 'duration_ms', type: 'integer' })
  durationMs: number;

  @Column({ type: 'jsonb' })
  stats: PlayStats;

  // Null for games played before replays were kept
  @Column({ name: 'replay_id', type: 'uuid', nullable: true })
  replayId: string | null;

  @ManyToOne(() => ReplayEntity, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'replay_id', foreignKeyConstraintName: 'FK_games_replay' })
  replay: ReplayEntity | null;

  // The settings a solo game was played with: its season. Null for versus.
  @Column({ name: 'settings_id', type: 'integer', nullable: true })
  settingsId: number | null;

  @ManyToOne(() => ModeSettingsEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'settings_id', foreignKeyConstraintName: 'FK_games_settings' })
  settings: ModeSettingsEntity | null;

  // Those a solo game was played with
  @Column({ type: 'text', array: true, default: () => "'{}'" })
  mods: ModId[];

  // Where on the levels a survival run started (ms); 0 for the others
  @Column({ name: 'head_start_ms', type: 'integer', default: 0 })
  headStartMs: number;

  // The player's seat in the replay
  @Column({ type: 'smallint', nullable: true })
  seat: number | null;

  // What a ranked match did to the player's rating; null for every other game
  @Column({ name: 'rating_change', type: 'integer', nullable: true })
  ratingChange: number | null;

  @CreateDateColumn({ name: 'played_at', type: 'timestamptz' })
  playedAt: Date;
}
