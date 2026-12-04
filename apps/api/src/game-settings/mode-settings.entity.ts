import type { GameSettings } from '@blubbio/game';
import type { GameMode } from '@blubbio/shared';
import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

// What one mode plays, resolved from a saved config. A new row only when it changes, so a sprint
// leaderboard (a season) is the games of one row.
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
}
