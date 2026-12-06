import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BlobStorage } from '../common/blob-storage';
import { RankedModule } from '../ranked/ranked.module';
import { UserEntity } from './user.entity';
import { ProfilesController } from './profiles.controller';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

@Module({
  imports: [TypeOrmModule.forFeature([UserEntity]), RankedModule],
  controllers: [UsersController, ProfilesController],
  providers: [UsersService, BlobStorage],
})
export class UsersModule {}
