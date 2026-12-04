import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GameSettingsModule } from '../game-settings/game-settings.module';
import { UserEntity } from '../users/user.entity';
import { GameEntity } from './game.entity';
import { GamesController } from './games.controller';
import { GamesService } from './games.service';
import { ReplayEntity } from './replay.entity';
import { ReplaysController } from './replays.controller';
import { ReplaysService } from './replays.service';
import { SprintBestsService } from './sprint-bests.service';
import { SprintController } from './sprint.controller';
import { SprintBestEntity } from './sprint-best.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([GameEntity, SprintBestEntity, ReplayEntity, UserEntity]),
    GameSettingsModule,
  ],
  controllers: [GamesController, SprintController, ReplaysController],
  providers: [GamesService, SprintBestsService, ReplaysService],
  exports: [GamesService, ReplaysService],
})
export class GamesModule {}
