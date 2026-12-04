import { Module } from '@nestjs/common';
import { RoomsGateway } from './rooms.gateway';
import { RoomsService } from './rooms.service';
import { RunningGamesService } from './running-games.service';

@Module({
  providers: [RoomsGateway, RoomsService, RunningGamesService],
  exports: [RoomsService, RunningGamesService],
})
export class RoomsModule {}
