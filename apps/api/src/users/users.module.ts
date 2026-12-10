import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BlobStorage } from '../common/blob-storage';
import { RankedModule } from '../ranked/ranked.module';
import { Players } from './players';
import { UserEntity } from './user.entity';
import { ProfilesController } from './profiles.controller';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [TypeOrmModule.forFeature([UserEntity]), RankedModule],
  controllers: [UsersController, ProfilesController],
  providers: [UsersService, Players, BlobStorage],
  exports: [Players, UsersService],
})
export class UsersModule {}
