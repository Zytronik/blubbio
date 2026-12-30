import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GameSettingsModule } from '../game-settings/game-settings.module';
import { RankedModule } from '../ranked/ranked.module';
import { UsersModule } from '../users/users.module';
import { GameEntity } from './game.entity';
import { GamesController } from './games.controller';
import { GamesService } from './games.service';
import { NewsEntity } from './news.entity';
import { ProfileRecordsController } from './profile-records.controller';
import { ProfileRecordsService } from './profile-records.service';
import { ProfileStatsController } from './profile-stats.controller';
import { ProfileStatsService } from './profile-stats.service';
import { ReplayEntity } from './replay.entity';
import { ReplaysController } from './replays.controller';
import { ReplaysService } from './replays.service';
import { SoloBestEntity } from './solo-best.entity';
import { SoloBestsService } from './solo-bests.service';
import { SoloController } from './solo.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([GameEntity, SoloBestEntity, ReplayEntity, NewsEntity]),
    GameSettingsModule,
    RankedModule,
    UsersModule,
  ],
  controllers: [
    GamesController,
    SoloController,
    ReplaysController,
    ProfileRecordsController,
    ProfileStatsController,
  ],
  providers: [
    GamesService,
    SoloBestsService,
    ReplaysService,
    ProfileRecordsService,
    ProfileStatsService,
  ],
  exports: [GamesService, ProfileRecordsService, ReplaysService, SoloBestsService],
})
export class GamesModule {}
