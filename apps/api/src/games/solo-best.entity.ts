import { Column, Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { SeasonEntity } from '../game-settings/season.entity';
import { UserEntity } from '../users/user.entity';
import { GameEntity } from './game.entity';

@Entity('solo_bests')
@Index('IDX_solo_bests_result', ['seasonId', 'result', 'achievedAt'])
@Index('IDX_solo_bests_country_result', ['seasonId', 'country', 'result', 'achievedAt'])
export class SoloBestEntity {
  @PrimaryColumn({ name: 'user_id', type: 'uuid', primaryKeyConstraintName: 'PK_solo_bests' })
  userId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'FK_solo_bests_user' })
  user: UserEntity;

  @PrimaryColumn({
    name: 'season_id',
    type: 'integer',
    primaryKeyConstraintName: 'PK_solo_bests',
  })
  seasonId: number;

  @ManyToOne(() => SeasonEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'season_id', foreignKeyConstraintName: 'FK_solo_bests_season' })
  season: SeasonEntity;

  @Column({ name: 'game_id', type: 'uuid' })
  gameId: string;

  @ManyToOne(() => GameEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'game_id', foreignKeyConstraintName: 'FK_solo_bests_game' })
  game: GameEntity;

  @Column({ type: 'integer' })
  result: number;

  @Column({ name: 'shots_per_second', type: 'real' })
  shotsPerSecond: number;

  @Column({ type: 'varchar', length: 2, nullable: true })
  country: string | null;

  @Column({ name: 'achieved_at', type: 'timestamptz' })
  achievedAt: Date;
}
