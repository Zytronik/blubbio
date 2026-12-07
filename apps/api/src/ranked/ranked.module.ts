import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GameEntity } from '../games/game.entity';
import { UserEntity } from '../users/user.entity';
import { RankedRatingEntity } from './ranked-rating.entity';
import { RankedController } from './ranked.controller';
import { RankedService } from './ranked.service';

@Module({
  imports: [TypeOrmModule.forFeature([RankedRatingEntity, UserEntity, GameEntity])],
  controllers: [RankedController],
  providers: [RankedService],
  exports: [RankedService],
})
export class RankedModule {}
