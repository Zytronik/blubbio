import type { GameOutcome, PlayStats } from '@blubbio/game';
import type { GameMode } from '@blubbio/shared';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { UserEntity } from '../users/user.entity';
import { ReplayEntity } from './replay.entity';

@Entity('games')
@Index('IDX_games_user_mode', ['userId', 'mode', 'playedAt'])
@Index('IDX_games_replay', ['replayId'])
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
  status: GameOutcome;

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

  // The player's seat in the replay
  @Column({ type: 'smallint', nullable: true })
  seat: number | null;

  @CreateDateColumn({ name: 'played_at', type: 'timestamptz' })
  playedAt: Date;
}
