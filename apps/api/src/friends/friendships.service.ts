import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  NOTICES_SIZE,
  type IsoTime,
  type Notice,
  type FriendNoticeKind,
  type PlayerCard,
} from '@blubbio/shared';
import { Brackets, IsNull, Not, Repository } from 'typeorm';
import { toPlayerCard } from '../users/player-card';
import { Players } from '../users/players';
import type { UserEntity } from '../users/user.entity';
import { FriendshipEntity } from './friendship.entity';

export interface FriendCard extends PlayerCard {
  lastOnline: IsoTime | null;
}

interface FriendRows {
  friends: FriendCard[];
  incoming: PlayerCard[];
  outgoing: PlayerCard[];
}

export interface FriendNotice {
  playerId: string;
  event: FriendNoticeKind;
}

function toNotice(kind: FriendNoticeKind, user: UserEntity, at: Date): Notice {
  return { kind, player: toPlayerCard(user), at: at.toISOString() };
}

@Injectable()
export class FriendshipsService {
  constructor(
    @InjectRepository(FriendshipEntity)
    private readonly friendships: Repository<FriendshipEntity>,
    private readonly players: Players,
  ) {}

  async areFriends(a: string, b: string): Promise<boolean> {
    return this.friendships.exists({
      where: [
        { requesterId: a, addresseeId: b },
        { requesterId: b, addresseeId: a },
      ].map((pair) => ({ ...pair, acceptedAt: Not(IsNull()) })),
    });
  }

  async rows(userId: string): Promise<FriendRows> {
    const rows = await this.friendships
      .createQueryBuilder('friendship')
      .leftJoinAndSelect('friendship.requester', 'requester')
      .leftJoinAndSelect('friendship.addressee', 'addressee')
      .where(
        new Brackets((where) =>
          where
            .where('friendship.requesterId = :userId', { userId })
            .orWhere('friendship.addresseeId = :userId', { userId }),
        ),
      )
      .getMany();
    const others = (keep: (row: FriendshipEntity) => boolean): UserEntity[] =>
      rows
        .filter(keep)
        .map((row) => (row.requesterId === userId ? row.addressee : row.requester))
        .toSorted((a, b) => a.username.localeCompare(b.username));
    return {
      friends: others((row) => row.acceptedAt !== null).map((user) => ({
        ...toPlayerCard(user),
        lastOnline: user.lastOnlineAt?.toISOString() ?? null,
      })),
      incoming: others((row) => row.acceptedAt === null && row.addresseeId === userId).map(
        toPlayerCard,
      ),
      outgoing: others((row) => row.acceptedAt === null && row.requesterId === userId).map(
        toPlayerCard,
      ),
    };
  }

  async notices(userId: string): Promise<Notice[]> {
    const [asked, accepted] = await Promise.all([
      this.friendships.find({
        where: { addresseeId: userId },
        relations: { requester: true },
        order: { createdAt: 'DESC' },
        take: NOTICES_SIZE,
      }),
      this.friendships.find({
        where: { requesterId: userId, acceptedAt: Not(IsNull()) },
        relations: { addressee: true },
        order: { acceptedAt: 'DESC' },
        take: NOTICES_SIZE,
      }),
    ]);
    return [
      ...asked.map((row) => toNotice('friend:requested', row.requester, row.createdAt)),
      ...accepted.map((row) =>
        toNotice('friend:accepted', row.addressee, row.acceptedAt ?? row.createdAt),
      ),
    ]
      .toSorted((a, b) => b.at.localeCompare(a.at))
      .slice(0, NOTICES_SIZE);
  }

  async request(userId: string, username: string): Promise<FriendNotice | null> {
    const other = await this.players.player(username);
    if (other.id === userId) throw new BadRequestException("You can't add yourself.");
    const pair = [userId, other.id].toSorted().join(':');
    return this.friendships.manager.transaction(async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock(hashtext($1))', [pair]);
      const rows = await manager.findBy(FriendshipEntity, [
        { requesterId: userId, addresseeId: other.id },
        { requesterId: other.id, addresseeId: userId },
      ]);
      const mine = rows.find((row) => row.requesterId === userId);
      const theirs = rows.find((row) => row.requesterId === other.id);
      if (mine?.acceptedAt || theirs?.acceptedAt) {
        throw new ConflictException(`You and ${other.username} are friends already.`);
      }
      if (theirs) {
        await manager.update(
          FriendshipEntity,
          { requesterId: other.id, addresseeId: userId },
          { acceptedAt: () => 'now()' },
        );
        return { playerId: other.id, event: 'friend:accepted' };
      }
      if (mine) return null;
      await manager.insert(FriendshipEntity, { requesterId: userId, addresseeId: other.id });
      return { playerId: other.id, event: 'friend:requested' };
    });
  }

  async remove(userId: string, username: string): Promise<void> {
    const other = await this.players.player(username);
    const { affected } = await this.friendships.delete([
      { requesterId: userId, addresseeId: other.id },
      { requesterId: other.id, addresseeId: userId },
    ]);
    if (!affected) throw new NotFoundException(`You and ${other.username} aren't friends.`);
  }
}
