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

// What one mode plays, as an admin saved it; the latest per mode is played. A new row only when
// it changes, so a sprint leaderboard (a season) is the games of one row.
@Entity('mode_settings')
@Index('IDX_mode_settings_mode', ['mode', 'id'])
export class ModeSettingsEntity {
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'PK_mode_settings' })
  id: number;

  @Column({ type: 'varchar', length: 16 })
  mode: GameMode;

  @Column({ type: 'jsonb' })
  settings: GameSettings;

  @CreateDateColumn({ type: 'timestamptz' })
  since: Date;

  // Null for the first ones, which a migration wrote, and once the admin's account is gone
  @Column({ name: 'saved_by', type: 'uuid', nullable: true })
  savedById: string | null;

  @ManyToOne(() => UserEntity, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'saved_by', foreignKeyConstraintName: 'FK_mode_settings_saved_by' })
  savedBy: UserEntity | null;
}
