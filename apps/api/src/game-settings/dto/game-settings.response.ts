import {
  FLOATING,
  MESSINESS,
  type AttackRule,
  type AttackTable,
  type Floating,
  type GameRules,
  type GameSettings,
  type Messiness,
  type MessinessLevel,
  type MessinessTable,
} from '@blubbio/game';
import {
  GAME_MODES,
  type AdminGameConfig,
  type GameConfig,
  type GameMode,
  type GameSettingsOverrides,
  type ModeSettings,
} from '@blubbio/shared';
import { ApiProperty, ApiPropertyOptional, IntersectionType, PartialType } from '@nestjs/swagger';

class GameRulesResponse implements GameRules {
  columns: number;
  rows: number;
  deathRows: number;
  colors: number;
  minAngle: number;
  maxAngle: number;
  flightHitbox: number;
  bagSize: number;
  clearSize: number;
}

class MessinessLevelResponse implements MessinessLevel {
  colors: number;
  pairs: number;
}

class MessinessTableResponse implements MessinessTable {
  copyClean: MessinessLevelResponse;
  clean: MessinessLevelResponse;
  regular: MessinessLevelResponse;
  bad: MessinessLevelResponse;
  worst: MessinessLevelResponse;
  v1: MessinessLevelResponse;
}

class AttackRuleResponse implements AttackRule {
  flat: number;
  perCombo: number;
  perHalfCombo: number;
}

class AttackTableResponse implements AttackTable {
  byExtraBubbles: AttackRuleResponse[];
  perfectClear: number;
}

class SettingsWithoutRules implements Omit<GameSettings, 'rules'> {
  previewSize: number;

  @ApiProperty({ enum: FLOATING })
  floating: Floating;

  prefillRows: number;

  @ApiProperty({ enum: MESSINESS })
  prefillMessiness: Messiness;

  refillRows: number;

  @ApiProperty({ enum: MESSINESS })
  refillMessiness: Messiness;

  @ApiProperty({ enum: MESSINESS })
  garbageMessiness: Messiness;

  messiness: MessinessTableResponse;
  attack: AttackTableResponse;
  garbageDelay: number;
  maxGarbageAtOnce: number;

  @ApiProperty({ type: 'integer', nullable: true })
  clearTarget: number | null;
}

export class GameSettingsResponse extends SettingsWithoutRules implements GameSettings {
  rules: GameRulesResponse;
}

export class GameSettingsOverridesResponse
  extends PartialType(IntersectionType(GameRulesResponse, SettingsWithoutRules))
  implements GameSettingsOverrides {}

export class ModeOverridesResponse implements Record<GameMode, GameSettingsOverrides> {
  sprint: GameSettingsOverridesResponse;
  versus: GameSettingsOverridesResponse;
}

export class GameConfigResponse implements GameConfig {
  general: GameSettingsResponse;
  modes: ModeOverridesResponse;
}

export class ModeSettingsResponse implements ModeSettings {
  id: number;

  @ApiProperty({ enum: GAME_MODES })
  mode: GameMode;

  settings: GameSettingsResponse;
  since: string;
}

export class AdminGameConfigResponse implements AdminGameConfig {
  config: GameConfigResponse;
  current: ModeSettingsResponse[];
  savedAt: string | null;

  @ApiPropertyOptional({ description: 'Username', nullable: true })
  savedBy: string | null;
}
