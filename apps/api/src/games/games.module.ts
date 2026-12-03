import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GameEntity } from './game.entity';
import { GamesController } from './games.controller';
import { GamesService } from './games.service';
import { SprintBestsService } from './sprint-bests.service';
import { SprintController } from './sprint.controller';
import { SprintBestEntity } from './sprint-best.entity';

@Module({
  imports: [TypeOrmModule.forFeature([GameEntity, SprintBestEntity])],
  controllers: [GamesController, SprintController],
  providers: [GamesService, SprintBestsService],
  exports: [GamesService],
})
export class GamesModule {}
