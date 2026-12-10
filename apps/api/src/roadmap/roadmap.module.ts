import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FeatureRequestEntity } from './feature-request.entity';
import { FeatureVoteEntity } from './feature-vote.entity';
import { AdminRoadmapController, RoadmapController } from './roadmap.controller';
import { RoadmapService } from './roadmap.service';

@Module({
  imports: [TypeOrmModule.forFeature([FeatureRequestEntity, FeatureVoteEntity])],
  controllers: [RoadmapController, AdminRoadmapController],
  providers: [RoadmapService],
  exports: [RoadmapService],
})
export class RoadmapModule {}
