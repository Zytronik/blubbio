import type { PlayStats } from '@blubbio/game';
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

/** Every finished game of a registered player, in every mode: the stats all modes share */
@Entity('games')
@Index('IDX_games_user_mode', ['userId', 'mode', 'playedAt'])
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
  status: 'won' | 'lost';

  /** Ms */
  @Column({ name: 'duration_ms', type: 'integer' })
  durationMs: number;

  /** From the replay (`summarizeReplay`); fields may grow, so read old rows defensively. */
  @Column({ type: 'jsonb' })
  stats: PlayStats;

  @CreateDateColumn({ name: 'played_at', type: 'timestamptz' })
  playedAt: Date;
}
