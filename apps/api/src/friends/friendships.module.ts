import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity } from '../users/user.entity';
import { FriendshipEntity } from './friendship.entity';
import { FriendshipsService } from './friendships.service';

// The friendships alone: rooms check them for watching, the channel lists them.
@Module({
  imports: [TypeOrmModule.forFeature([FriendshipEntity, UserEntity])],
  providers: [FriendshipsService],
  exports: [FriendshipsService],
})
export class FriendshipsModule {}
