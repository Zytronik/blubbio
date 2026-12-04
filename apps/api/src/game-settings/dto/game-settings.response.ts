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
import { GAME_MODES, type GameMode, type ModeSettings } from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';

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

export class GameSettingsResponse implements GameSettings {
  rules: GameRulesResponse;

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

export class ModeSettingsResponse implements ModeSettings {
  id: number;

  @ApiProperty({ enum: GAME_MODES })
  mode: GameMode;

  settings: GameSettingsResponse;
  since: string;

  @ApiProperty({ type: 'string', nullable: true, description: 'Username' })
  savedBy: string | null;
}
