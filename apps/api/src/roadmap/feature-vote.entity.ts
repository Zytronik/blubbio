import { CreateDateColumn, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { UserEntity } from '../users/user.entity';
import { FeatureRequestEntity } from './feature-request.entity';

@Entity('feature_votes')
export class FeatureVoteEntity {
  @PrimaryColumn({ name: 'request_id', type: 'int', primaryKeyConstraintName: 'PK_feature_votes' })
  requestId: number;

  @ManyToOne(() => FeatureRequestEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'request_id', foreignKeyConstraintName: 'FK_feature_votes_request' })
  request: FeatureRequestEntity;

  @PrimaryColumn({ name: 'user_id', type: 'uuid', primaryKeyConstraintName: 'PK_feature_votes' })
  userId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'FK_feature_votes_user' })
  user: UserEntity;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
