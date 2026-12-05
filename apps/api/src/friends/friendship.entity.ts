import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { UserEntity } from '../users/user.entity';

// A friend request, and once the other side accepts it, a friendship: one row either way.
@Entity('friendships')
@Index('IDX_friendships_addressee', ['addresseeId'])
export class FriendshipEntity {
  @PrimaryColumn({ name: 'requester_id', type: 'uuid', primaryKeyConstraintName: 'PK_friendships' })
  requesterId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'requester_id', foreignKeyConstraintName: 'FK_friendships_requester' })
  requester: UserEntity;

  @PrimaryColumn({ name: 'addressee_id', type: 'uuid', primaryKeyConstraintName: 'PK_friendships' })
  addresseeId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'addressee_id', foreignKeyConstraintName: 'FK_friendships_addressee' })
  addressee: UserEntity;

  // Null while it's a request
  @Column({ name: 'accepted_at', type: 'timestamptz', nullable: true })
  acceptedAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
