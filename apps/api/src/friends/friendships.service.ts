import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { type PlayerCard, usernameKey } from '@blubbio/shared';
import { Brackets, IsNull, Not, Repository } from 'typeorm';
import { UserEntity } from '../users/user.entity';
import { FriendshipEntity } from './friendship.entity';

export function toPlayerCard({ id, username, avatarUrl, country }: UserEntity): PlayerCard {
  return { id, username, avatarUrl, country };
}

// A player's friends and requests, before their activity is known
export interface FriendRows {
  friends: PlayerCard[];
  incoming: PlayerCard[];
  outgoing: PlayerCard[];
}

const byName = (a: PlayerCard, b: PlayerCard): number => a.username.localeCompare(b.username);

@Injectable()
export class FriendshipsService {
  constructor(
    @InjectRepository(FriendshipEntity)
    private readonly friendships: Repository<FriendshipEntity>,
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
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
    const other = (row: FriendshipEntity): PlayerCard =>
      toPlayerCard(row.requesterId === userId ? row.addressee : row.requester);
    return {
      friends: rows
        .filter((row) => row.acceptedAt !== null)
        .map(other)
        .toSorted(byName),
      incoming: rows
        .filter((row) => row.acceptedAt === null && row.addresseeId === userId)
        .map(other)
        .toSorted(byName),
      outgoing: rows
        .filter((row) => row.acceptedAt === null && row.requesterId === userId)
        .map(other)
        .toSorted(byName),
    };
  }

  // Asks them, or accepts when they asked first.
  async request(userId: string, username: string): Promise<void> {
    const other = await this.player(username);
    if (other.id === userId) throw new BadRequestException("You can't add yourself.");
    const mine = await this.friendships.findOneBy({ requesterId: userId, addresseeId: other.id });
    const theirs = await this.friendships.findOneBy({
      requesterId: other.id,
      addresseeId: userId,
    });
    if (mine?.acceptedAt || theirs?.acceptedAt) {
      throw new ConflictException(`You and ${other.username} are friends already.`);
    }
    if (theirs) {
      await this.friendships.update(
        { requesterId: other.id, addresseeId: userId },
        { acceptedAt: new Date() },
      );
      return;
    }
    if (!mine) await this.friendships.insert({ requesterId: userId, addresseeId: other.id });
  }

  // Ends a friendship, or takes back or turns down a request.
  async remove(userId: string, username: string): Promise<void> {
    const other = await this.player(username);
    const { affected } = await this.friendships.delete([
      { requesterId: userId, addresseeId: other.id },
      { requesterId: other.id, addresseeId: userId },
    ]);
    if (!affected) throw new NotFoundException(`You and ${other.username} aren't friends.`);
  }

  private async player(username: string): Promise<UserEntity> {
    const user = await this.users.findOneBy({
      usernameKey: usernameKey(username),
      bannedAt: IsNull(),
    });
    if (!user) throw new NotFoundException('No such player.');
    return user;
  }
}
