import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FriendshipsModule } from '../friends/friendships.module';
import { GameEntity } from '../games/game.entity';
import { NewsEntity } from '../games/news.entity';
import { RoomsModule } from '../rooms/rooms.module';
import { UserEntity } from '../users/user.entity';
import { ChannelController, FriendsController, PlayersController } from './channel.controller';
import { ChannelService } from './channel.service';

// The channel: who's on, the news, finding players and friends with what they're doing.
@Module({
  imports: [
    TypeOrmModule.forFeature([UserEntity, GameEntity, NewsEntity]),
    FriendshipsModule,
    RoomsModule,
  ],
  controllers: [ChannelController, PlayersController, FriendsController],
  providers: [ChannelService],
})
export class ChannelModule {}
