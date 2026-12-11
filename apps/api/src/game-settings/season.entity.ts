import type { GameMode } from '@blubbio/shared';
import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

@Entity('seasons')
@Index('IDX_seasons_mode', ['mode', 'id'])
export class SeasonEntity {
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'PK_seasons' })
  id: number;

  @Column({ type: 'varchar', length: 16 })
  mode: GameMode;

  @Column({ type: 'varchar', length: 64 })
  name: string;

  @CreateDateColumn({ type: 'timestamptz' })
  since: Date;
}
