import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FriendshipsModule } from '../friends/friendships.module';
import { GameEntity } from '../games/game.entity';
import { NewsEntity } from '../games/news.entity';
import { MessagesModule } from '../messages/messages.module';
import { RoomsModule } from '../rooms/rooms.module';
import { UserEntity } from '../users/user.entity';
import {
  ChannelController,
  FriendsController,
  NotificationsController,
  PlayersController,
} from './channel.controller';
import { ChannelService } from './channel.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserEntity, GameEntity, NewsEntity]),
    FriendshipsModule,
    MessagesModule,
    RoomsModule,
  ],
  controllers: [ChannelController, PlayersController, FriendsController, NotificationsController],
  providers: [ChannelService],
  exports: [ChannelService],
})
export class ChannelModule {}
