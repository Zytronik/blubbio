import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AdminOnly } from '../auth/admin-only.decorator';
import { RoomsService } from '../rooms/rooms.service';
import { RunningGamesService } from '../rooms/running-games.service';
import { AdminRoomResponse } from './dto/admin-room.response';
import { RunningGameResponse } from './dto/running-game.response';

@ApiTags('admin')
@Controller('admin')
@AdminOnly()
export class AdminController {
  constructor(
    private readonly rooms: RoomsService,
    private readonly runningGames: RunningGamesService,
  ) {}

  @Get('rooms')
  allRooms(): AdminRoomResponse[] {
    return this.rooms.adminRooms();
  }

  @Get('games')
  runningGames(): RunningGameResponse[] {
    return this.runningGames.all();
  }
}
