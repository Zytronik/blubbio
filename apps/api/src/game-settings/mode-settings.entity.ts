import type { GameSettings } from '@blubbio/game';
import type { GameMode, Variant } from '@blubbio/shared';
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

@Entity('mode_settings')
@Index('IDX_mode_settings_variant', ['mode', 'variant', 'id'])
export class ModeSettingsEntity {
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'PK_mode_settings' })
  id: number;

  @Column({ type: 'varchar', length: 16 })
  mode: GameMode;

  @Column({ type: 'varchar', length: 16, default: 'standard' })
  variant: Variant;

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
