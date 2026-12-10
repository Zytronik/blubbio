import { Module } from '@nestjs/common';
import { ChannelModule } from '../channel/channel.module';
import { GameSettingsModule } from '../game-settings/game-settings.module';
import { GamesModule } from '../games/games.module';
import { RankedModule } from '../ranked/ranked.module';
import { RoadmapModule } from '../roadmap/roadmap.module';
import { RoomsModule } from '../rooms/rooms.module';
import { UsersModule } from '../users/users.module';
import { McpController } from './mcp.controller';
import { McpService } from './mcp.service';
import { McpTools } from './mcp.tools';

@Module({
  imports: [
    ChannelModule,
    GameSettingsModule,
    GamesModule,
    RankedModule,
    RoadmapModule,
    RoomsModule,
    UsersModule,
  ],
  controllers: [McpController],
  providers: [McpService, McpTools],
})
export class McpModule {}
