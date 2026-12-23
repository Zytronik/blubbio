import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { ChannelModule } from './channel/channel.module';
import { RoadmapModule } from './roadmap/roadmap.module';
import { typeOrmOptions } from './database/typeorm-options';
import { GameSettingsModule } from './game-settings/game-settings.module';
import { GamesModule } from './games/games.module';
import { HealthModule } from './health/health.module';
import { McpModule } from './mcp/mcp.module';
import { MessagesModule } from './messages/messages.module';
import { RankedModule } from './ranked/ranked.module';
import { RoomsModule } from './rooms/rooms.module';
import { SettingsModule } from './settings/settings.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        ...typeOrmOptions(config.getOrThrow<string>('DATABASE_URL')),
        migrationsRun: false,
        extra: { max: 10 },
      }),
    }),
    AdminModule,
    AuthModule,
    ChannelModule,
    RoadmapModule,
    GameSettingsModule,
    GamesModule,
    HealthModule,
    McpModule,
    MessagesModule,
    RankedModule,
    RoomsModule,
    SettingsModule,
    UsersModule,
  ],
})
export class AppModule {}
