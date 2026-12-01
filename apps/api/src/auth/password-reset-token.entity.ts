import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import type { StoredToken } from '../common/secret-token';
import { UserEntity } from '../users/user.entity';

/** A reset link support handed out (`npm run user:reset-link -w api`); usable once. */
@Entity('password_reset_tokens')
export class PasswordResetTokenEntity implements StoredToken {
  @PrimaryColumn({ type: 'uuid', primaryKeyConstraintName: 'PK_password_reset_tokens' })
  id: string;

  @Index('IDX_password_reset_tokens_user_id')
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'FK_password_reset_tokens_user' })
  user: UserEntity;

  @Column({ name: 'token_hash', type: 'varchar', length: 64 })
  tokenHash: string;

  @Column({ name: 'expires_at', type: 'timestamptz' })
  expiresAt: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
