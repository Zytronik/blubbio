import type { PlayerSettings } from '@blubbio/shared';
import { Column, CreateDateColumn, Entity, Index, PrimaryColumn, UpdateDateColumn } from 'typeorm';

/** A registered player. Guests have no row. */
@Entity('users')
export class UserEntity {
  @PrimaryColumn({ type: 'uuid', primaryKeyConstraintName: 'PK_users' })
  id: string;

  /** As the player typed it */
  @Column({ type: 'varchar', length: 15 })
  username: string;

  /** Lowercased, for case-insensitive uniqueness and login. */
  @Index('UQ_users_username_key', { unique: true })
  @Column({ name: 'username_key', type: 'varchar', length: 15 })
  usernameKey: string;

  /** Optional, lowercased and unverified: only for support and password resets. */
  @Index('UQ_users_email', { unique: true })
  @Column({ type: 'varchar', length: 254, nullable: true })
  email: string | null;

  @Column({ name: 'password_hash', type: 'varchar' })
  passwordHash: string;

  /** Vercel Blob URLs */
  @Column({ name: 'avatar_url', type: 'varchar', length: 512, nullable: true })
  avatarUrl: string | null;

  @Column({ name: 'banner_url', type: 'varchar', length: 512, nullable: true })
  bannerUrl: string | null;

  /** `null` until first saved. Maybe from an older version: read through `parseSettings`. */
  @Column({ type: 'jsonb', nullable: true, select: false })
  settings: PlayerSettings | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
