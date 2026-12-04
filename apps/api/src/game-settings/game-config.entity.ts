import type { GameConfig } from '@blubbio/shared';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserEntity } from '../users/user.entity';

// Every saved version of the admin's settings; the latest is the one played.
@Entity('game_configs')
export class GameConfigEntity {
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'PK_game_configs' })
  id: number;

  @Column({ type: 'jsonb' })
  config: GameConfig;

  // Null for the first, which a migration wrote, and once the admin's account is gone
  @Column({ name: 'saved_by', type: 'uuid', nullable: true })
  savedById: string | null;

  @ManyToOne(() => UserEntity, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'saved_by', foreignKeyConstraintName: 'FK_game_configs_saved_by' })
  savedBy: UserEntity | null;

  @CreateDateColumn({ name: 'saved_at', type: 'timestamptz' })
  savedAt: Date;
}
