import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { ModeSettingsEntity } from '../game-settings/mode-settings.entity';
import { UserEntity } from '../users/user.entity';
import { GameEntity } from './game.entity';

// A player's best per season (one version of a solo mode variant's settings)
@Entity('solo_bests')
@Index('IDX_solo_bests_result', ['settingsId', 'result', 'achievedAt'])
@Index('IDX_solo_bests_country_result', ['settingsId', 'country', 'result', 'achievedAt'])
export class SoloBestEntity {
  @PrimaryColumn({ name: 'user_id', type: 'uuid', primaryKeyConstraintName: 'PK_solo_bests' })
  userId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'FK_solo_bests_user' })
  user: UserEntity;

  @PrimaryColumn({
    name: 'settings_id',
    type: 'integer',
    primaryKeyConstraintName: 'PK_solo_bests',
  })
  settingsId: number;

  @ManyToOne(() => ModeSettingsEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'settings_id', foreignKeyConstraintName: 'FK_solo_bests_settings' })
  settings: ModeSettingsEntity;

  @Column({ name: 'game_id', type: 'uuid' })
  gameId: string;

  @ManyToOne(() => GameEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'game_id', foreignKeyConstraintName: 'FK_solo_bests_game' })
  game: GameEntity;

  // ms for a sprint, points for a highscore
  @Column({ type: 'integer' })
  result: number;

  @Column({ name: 'shots_per_second', type: 'real' })
  shotsPerSecond: number;

  // The player's, copied here so the national leaderboard reads one index like the global one.
  @Column({ type: 'varchar', length: 2, nullable: true })
  country: string | null;

  @Column({ name: 'achieved_at', type: 'timestamptz' })
  achievedAt: Date;
}
