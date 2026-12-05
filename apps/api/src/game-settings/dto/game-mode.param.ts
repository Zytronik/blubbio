import { GAME_MODES, MODE_VARIANTS, type GameMode, type Variant } from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

// Every mode's variants; which belong to which mode is checked where both are known.
export const VARIANTS: readonly Variant[] = [...new Set(Object.values(MODE_VARIANTS).flat())];

export class GameModeParam {
  @ApiProperty({ enum: GAME_MODES })
  @IsIn(GAME_MODES)
  mode: GameMode;
}

export class GameVariantParam extends GameModeParam {
  @ApiProperty({ enum: VARIANTS, description: "One of the mode's variants" })
  @IsIn(VARIANTS)
  variant: Variant;
}
