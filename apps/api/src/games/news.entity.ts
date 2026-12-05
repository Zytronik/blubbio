import type { SoloMode } from '@blubbio/shared';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ModeSettingsEntity } from '../game-settings/mode-settings.entity';
import { UserEntity } from '../users/user.entity';

// A new best that reached the top of a global leaderboard, for the channel's news
@Entity('news')
@Index('IDX_news_created', ['createdAt'])
export class NewsEntity {
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'PK_news' })
  id: number;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'FK_news_user' })
  user: UserEntity;

  @Column({ type: 'varchar', length: 16 })
  mode: SoloMode;

  // The season, and through it the variant
  @Column({ name: 'settings_id', type: 'integer' })
  settingsId: number;

  @ManyToOne(() => ModeSettingsEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'settings_id', foreignKeyConstraintName: 'FK_news_settings' })
  settings: ModeSettingsEntity;

  @Column({ type: 'integer' })
  rank: number;

  // As `soloResult` counts it
  @Column({ type: 'integer' })
  result: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
