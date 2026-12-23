import {
  EMAIL_MAX_LENGTH,
  USERNAME_MAX_LENGTH,
  type AccountRole,
  type PlayerSettings,
} from '@blubbio/shared';
import { Column, CreateDateColumn, Entity, Index, PrimaryColumn, UpdateDateColumn } from 'typeorm';

@Entity('users')
export class UserEntity {
  @PrimaryColumn({ type: 'uuid', primaryKeyConstraintName: 'PK_users' })
  id: string;

  @Column({ type: 'varchar', length: USERNAME_MAX_LENGTH })
  username: string;

  @Index('UQ_users_username_key', { unique: true })
  @Column({ name: 'username_key', type: 'varchar', length: USERNAME_MAX_LENGTH })
  usernameKey: string;

  @Index('UQ_users_email', { unique: true })
  @Column({ type: 'varchar', length: EMAIL_MAX_LENGTH, nullable: true })
  email: string | null;

  @Column({ name: 'password_hash', type: 'varchar' })
  passwordHash: string;

  @Column({ type: 'varchar', length: 5, default: 'user' })
  role: AccountRole;

  @Column({ name: 'banned_at', type: 'timestamptz', nullable: true })
  bannedAt: Date | null;

  @Column({ type: 'varchar', length: 2, nullable: true })
  country: string | null;

  @Column({ name: 'last_online_at', type: 'timestamptz', nullable: true })
  lastOnlineAt: Date | null;

  @Column({ name: 'notices_read_at', type: 'timestamptz', default: () => 'now()' })
  noticesReadAt: Date;

  @Column({ name: 'avatar_url', type: 'varchar', length: 512, nullable: true })
  avatarUrl: string | null;

  @Column({ name: 'banner_url', type: 'varchar', length: 512, nullable: true })
  bannerUrl: string | null;

  @Column({ type: 'jsonb', nullable: true, select: false })
  settings: PlayerSettings | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
