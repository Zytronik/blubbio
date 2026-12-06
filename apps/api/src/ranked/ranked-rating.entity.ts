import { Column, Entity, Index, JoinColumn, OneToOne, PrimaryColumn } from 'typeorm';
import { UserEntity } from '../users/user.entity';

// A player's Glicko-2 rating, from their first ranked match on
@Entity('ranked_ratings')
@Index('IDX_ranked_ratings_rating', ['rating'])
export class RankedRatingEntity {
  @PrimaryColumn({ name: 'user_id', type: 'uuid', primaryKeyConstraintName: 'PK_ranked_ratings' })
  userId: string;

  @OneToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'FK_ranked_ratings_user' })
  user: UserEntity;

  @Column({ type: 'double precision' })
  rating: number;

  // As of `last_played_at`: it grows while the player is away.
  @Column({ type: 'double precision' })
  deviation: number;

  @Column({ type: 'double precision' })
  volatility: number;

  @Column({ type: 'integer', default: 0 })
  played: number;

  @Column({ type: 'integer', default: 0 })
  won: number;

  @Column({ name: 'last_played_at', type: 'timestamptz' })
  lastPlayedAt: Date;

  // When they first got a rank of their own; null until then
  @Column({ name: 'first_ranked_at', type: 'timestamptz', nullable: true })
  firstRankedAt: Date | null;
}
