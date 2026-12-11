import type { GameSettings } from '@blubbio/game';
import type { GameMode } from '@blubbio/shared';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserEntity } from '../users/user.entity';
import { SeasonEntity } from './season.entity';

@Entity('mode_settings')
@Index('IDX_mode_settings_mode', ['mode', 'id'])
export class ModeSettingsEntity {
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'PK_mode_settings' })
  id: number;

  @Column({ type: 'varchar', length: 16 })
  mode: GameMode;

  @Column({ name: 'season_id', type: 'integer' })
  seasonId: number;

  @ManyToOne(() => SeasonEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'season_id', foreignKeyConstraintName: 'FK_mode_settings_season' })
  season: SeasonEntity;

  @Column({ type: 'jsonb' })
  settings: GameSettings;

  @CreateDateColumn({ type: 'timestamptz' })
  since: Date;

  @Column({ name: 'saved_by', type: 'uuid', nullable: true })
  savedById: string | null;

  @ManyToOne(() => UserEntity, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'saved_by', foreignKeyConstraintName: 'FK_mode_settings_saved_by' })
  savedBy: UserEntity | null;
}
