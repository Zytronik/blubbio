import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GameSettingsModule } from '../game-settings/game-settings.module';
import { UsersModule } from '../users/users.module';
import { GameEntity } from './game.entity';
import { GamesController } from './games.controller';
import { GamesService } from './games.service';
import { NewsEntity } from './news.entity';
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
    UsersModule,
  ],
  controllers: [GamesController, SoloController, ReplaysController],
  providers: [GamesService, SoloBestsService, ReplaysService],
  exports: [GamesService, ReplaysService, SoloBestsService],
})
export class GamesModule {}
