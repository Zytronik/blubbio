import { Column, Entity, Index, JoinColumn, ManyToOne, OneToOne, PrimaryColumn } from 'typeorm';
import { UserEntity } from '../users/user.entity';
import { GameEntity } from './game.entity';

@Entity('sprint_bests')
@Index('IDX_sprint_bests_time', ['timeMs', 'achievedAt'])
@Index('IDX_sprint_bests_country_time', ['country', 'timeMs', 'achievedAt'])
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

  @Column({ name: 'time_ms', type: 'integer' })
  timeMs: number;

  @Column({ name: 'shots_per_second', type: 'real' })
  shotsPerSecond: number;

  // The player's, copied here so the national leaderboard reads one index like the global one.
  @Column({ type: 'varchar', length: 2, nullable: true })
  country: string | null;

  @Column({ name: 'achieved_at', type: 'timestamptz' })
  achievedAt: Date;
}
