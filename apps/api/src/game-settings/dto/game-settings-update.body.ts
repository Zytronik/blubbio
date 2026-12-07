import type { GameSettingsUpdate } from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsInt, IsObject } from 'class-validator';
import { GameSettingsResponse } from './game-settings.response';

export class GameSettingsUpdateBody implements GameSettingsUpdate {
  @IsObject()
  settings: GameSettingsResponse;

  @ApiProperty({
    type: [Number],
    description:
      "Ids of the versions these settings were edited from; refused once one isn't current",
  })
  @IsArray()
  @IsInt({ each: true })
  basedOn: number[];
}
