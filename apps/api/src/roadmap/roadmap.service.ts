import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  APP_VERSION,
  type FeatureRequest,
  type FeatureStatus,
  type NewFeatureRequest,
  ROADMAP_COLUMNS,
  type SessionUser,
  isAdmin,
  isRegistered,
} from '@blubbio/shared';
import { Repository, type SelectQueryBuilder } from 'typeorm';
import { FeatureRequestEntity } from './feature-request.entity';
import { UserEntity } from '../users/user.entity';
import { FeatureVoteEntity } from './feature-vote.entity';

interface FeatureRow {
  id: number;
  title: string;
  description: string;
  author: string;
  createdAt: Date;
  status: FeatureStatus;
  shippedIn: string | null;
  votes: string;
  voted: boolean;
}

function toFeatureRequest(row: FeatureRow): FeatureRequest {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    author: row.author,
    createdAt: row.createdAt.toISOString(),
    status: row.status,
    shippedIn: row.shippedIn,
    votes: Number(row.votes),
    voted: row.voted,
  };
}

function visibleTo(viewer: SessionUser | null): string {
  if (viewer && isAdmin(viewer)) return 'TRUE';
  return 'author.bannedAt IS NULL OR request.status IN (:...roadmap)';
}

@Injectable()
export class RoadmapService {
  constructor(
    @InjectRepository(FeatureRequestEntity)
    private readonly requests: Repository<FeatureRequestEntity>,
    @InjectRepository(FeatureVoteEntity)
    private readonly votes: Repository<FeatureVoteEntity>,
  ) {}

  async all(viewer: SessionUser | null): Promise<FeatureRequest[]> {
    const rows = await this.rows(viewer)
      .where(visibleTo(viewer), { roadmap: ROADMAP_COLUMNS })
      .orderBy('votes', 'DESC')
      .addOrderBy('request.created_at', 'DESC')
      .getRawMany<FeatureRow>();
    return rows.map(toFeatureRequest);
  }

  async post(
    author: SessionUser,
    { title, description }: NewFeatureRequest,
  ): Promise<FeatureRequest> {
    const { id } = await this.requests.save(
      this.requests.create({
        authorId: author.id,
        title: title.trim(),
        description: description.trim(),
      }),
    );
    await this.votes.save({ requestId: id, userId: author.id });
    return this.one(author, id);
  }

  async vote(voter: SessionUser, id: number, wanted: boolean): Promise<FeatureRequest> {
    await this.one(voter, id);
    if (wanted)
      await this.votes.upsert({ requestId: id, userId: voter.id }, ['requestId', 'userId']);
    else await this.votes.delete({ requestId: id, userId: voter.id });
    return this.one(voter, id);
  }

  async setStatus(admin: SessionUser, id: number, status: FeatureStatus): Promise<FeatureRequest> {
    const shippedIn = status === 'shipped' ? APP_VERSION : null;
    const { affected } = await this.requests.update(id, { status, shippedIn });
    if (!affected) throw new NotFoundException('No such request.');
    return this.one(admin, id);
  }

  async remove(id: number): Promise<void> {
    const { affected } = await this.requests.delete(id);
    if (!affected) throw new NotFoundException('No such request.');
  }

  private async one(viewer: SessionUser, id: number): Promise<FeatureRequest> {
    const row = await this.rows(viewer).where('request.id = :id', { id }).getRawOne<FeatureRow>();
    if (!row) throw new NotFoundException('No such request.');
    return toFeatureRequest(row);
  }

  private rows(viewer: SessionUser | null): SelectQueryBuilder<FeatureRequestEntity> {
    const voterId = viewer && isRegistered(viewer) ? viewer.id : null;
    return this.requests
      .createQueryBuilder('request')
      .innerJoin('request.author', 'author')
      .leftJoin(FeatureVoteEntity, 'vote', 'vote.request_id = request.id')
      .leftJoin(UserEntity, 'voter', 'voter.id = vote.user_id')
      .select('request.id', 'id')
      .addSelect('request.title', 'title')
      .addSelect('request.description', 'description')
      .addSelect('author.username', 'author')
      .addSelect('request.created_at', 'createdAt')
      .addSelect('request.status', 'status')
      .addSelect('request.shipped_in', 'shippedIn')
      .addSelect('COUNT(vote.user_id) FILTER (WHERE voter.banned_at IS NULL)', 'votes')
      .addSelect('COALESCE(BOOL_OR(vote.user_id = :voterId), false)', 'voted')
      .setParameter('voterId', voterId)
      .groupBy('request.id')
      .addGroupBy('author.username');
  }
}
