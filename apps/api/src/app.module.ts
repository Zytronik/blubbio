import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { typeOrmOptions } from './database/typeorm-options';
import { HealthModule } from './health/health.module';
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
        // Migrations run before the app starts (the container's start command on DigitalOcean,
        // `npm run dev` locally), never from the app itself.
        migrationsRun: false,
        extra: { max: 10 },
      }),
    }),
    AuthModule,
    HealthModule,
    RoomsModule,
    SettingsModule,
    UsersModule,
  ],
})
export class AppModule {}
