import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PasswordResetTokenEntity } from '../auth/password-reset-token.entity';
import { BlobStorage } from '../common/blob-storage';
import { GamesModule } from '../games/games.module';
import { RoomsModule } from '../rooms/rooms.module';
import { UserEntity } from '../users/user.entity';
import { AdminUsersController } from './admin-users.controller';
import { AdminUsersService } from './admin-users.service';
import { AdminController } from './admin.controller';

@Module({
  imports: [
    GamesModule,
    RoomsModule,
    TypeOrmModule.forFeature([UserEntity, PasswordResetTokenEntity]),
  ],
  controllers: [AdminController, AdminUsersController],
  providers: [AdminUsersService, BlobStorage],
})
export class AdminModule {}
