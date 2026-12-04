import { Module } from '@nestjs/common';
import { RoomsModule } from '../rooms/rooms.module';
import { AdminController } from './admin.controller';

@Module({
  imports: [RoomsModule],
  controllers: [AdminController],
})
export class AdminModule {}
