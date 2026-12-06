import { Module } from '@nestjs/common';
import { GameSettingsModule } from '../game-settings/game-settings.module';
import { FriendshipsModule } from '../friends/friendships.module';
import { GamesModule } from '../games/games.module';
import { RankedModule } from '../ranked/ranked.module';
import { MatchService } from './match.service';
import { MatchmakingService } from './matchmaking.service';
import { RoomsGateway } from './rooms.gateway';
import { PresenceService } from './presence.service';
import { RoomsService } from './rooms.service';
import { RunningGamesService } from './running-games.service';

@Module({
  imports: [GamesModule, GameSettingsModule, FriendshipsModule, RankedModule],
  providers: [
    RoomsGateway,
    RoomsService,
    RunningGamesService,
    MatchService,
    PresenceService,
    MatchmakingService,
  ],
  exports: [RoomsService, RunningGamesService, PresenceService],
})
export class RoomsModule {}
