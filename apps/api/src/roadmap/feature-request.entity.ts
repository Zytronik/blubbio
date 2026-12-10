import type { FeatureStatus } from '@blubbio/shared';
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

@Entity('feature_requests')
@Index('IDX_feature_requests_status', ['status'])
export class FeatureRequestEntity {
  @PrimaryGeneratedColumn({ primaryKeyConstraintName: 'PK_feature_requests' })
  id: number;

  @Column({ name: 'author_id', type: 'uuid' })
  authorId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'author_id', foreignKeyConstraintName: 'FK_feature_requests_author' })
  author: UserEntity;

  @Column({ type: 'varchar', length: 80 })
  title: string;

  @Column({ type: 'varchar', length: 500 })
  description: string;

  @Column({ type: 'varchar', length: 16, default: 'open' })
  status: FeatureStatus;

  @Column({ name: 'shipped_in', type: 'varchar', length: 32, nullable: true })
  shippedIn: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
