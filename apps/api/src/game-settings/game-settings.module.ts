import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminGameSettingsController, GameSettingsController } from './game-settings.controller';
import { GameSettingsService } from './game-settings.service';
import { ModeSettingsEntity } from './mode-settings.entity';
import { SeasonEntity } from './season.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ModeSettingsEntity, SeasonEntity])],
  controllers: [GameSettingsController, AdminGameSettingsController],
  providers: [GameSettingsService],
  exports: [GameSettingsService],
})
export class GameSettingsModule {}
