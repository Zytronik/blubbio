import { Module } from '@nestjs/common';
import { GameSettingsModule } from '../game-settings/game-settings.module';
import { GamesModule } from '../games/games.module';
import { MatchService } from './match.service';
import { RoomsGateway } from './rooms.gateway';
import { RoomsService } from './rooms.service';
import { RunningGamesService } from './running-games.service';

@Module({
  imports: [GamesModule, GameSettingsModule],
  providers: [RoomsGateway, RoomsService, RunningGamesService, MatchService],
  exports: [RoomsService, RunningGamesService],
})
export class RoomsModule {}
