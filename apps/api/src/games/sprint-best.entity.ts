import { Column, Entity, Index, JoinColumn, ManyToOne, OneToOne, PrimaryColumn } from 'typeorm';
import { UserEntity } from '../users/user.entity';
import { GameEntity } from './game.entity';

/**
 * Each player's fastest won sprint, kept apart from all games: the leaderboard reads one indexed
 * row per player instead of searching every game.
 */
@Entity('sprint_bests')
@Index('IDX_sprint_bests_time', ['timeMs', 'achievedAt'])
export class SprintBestEntity {
  @PrimaryColumn({ name: 'user_id', type: 'uuid', primaryKeyConstraintName: 'PK_sprint_bests' })
  userId: string;

  @OneToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'FK_sprint_bests_user' })
  user: UserEntity;

  @Column({ name: 'game_id', type: 'uuid' })
  gameId: string;

  @ManyToOne(() => GameEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'game_id', foreignKeyConstraintName: 'FK_sprint_bests_game' })
  game: GameEntity;

  /** Ms */
  @Column({ name: 'time_ms', type: 'integer' })
  timeMs: number;

  @Column({ name: 'shots_per_second', type: 'real' })
  shotsPerSecond: number;

  /** When the best was set: the earlier of two equal times ranks higher. */
  @Column({ name: 'achieved_at', type: 'timestamptz' })
  achievedAt: Date;
}
