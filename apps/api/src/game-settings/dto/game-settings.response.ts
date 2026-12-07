import {
  FLOATING,
  HOLD,
  LEVEL_BY,
  MESSINESS,
  type AttackRow,
  type AttackTable,
  type BurningSettings,
  type Floating,
  type GameRules,
  type GameSettings,
  type Hold,
  type Level,
  type LevelBy,
  type Messiness,
  type MessinessLevel,
  type MessinessTable,
  type MessinessWeights,
  type ModTable,
  type PointsRow,
  type RainbowSettings,
  type ScoreTable,
} from '@blubbio/game';
import { GAME_MODES, type GameMode, type ModeSettings, type Variant } from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';
import { VARIANTS } from './game-mode.param';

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

// % of the prefilled rows, adding up to 100
class MessinessWeightsResponse implements MessinessWeights {
  copyClean: number;
  clean: number;
  regular: number;
  bad: number;
  worst: number;
  v1: number;
}

class AttackRowResponse implements AttackRow {
  rows: number;

  @ApiProperty({ description: '% of the combo before the clear added in rows, rounded down' })
  perCombo: number;

  @ApiProperty({ enum: MESSINESS })
  messiness: Messiness;

  @ApiProperty({ enum: MESSINESS, description: 'When the clear also dropped floating bubbles' })
  droppedMessiness: Messiness;
}

class AttackTableResponse implements AttackTable {
  @ApiProperty({
    type: [AttackRowResponse],
    description: 'By clear size from clearSize; the last for anything bigger',
  })
  bySize: AttackRowResponse[];

  @ApiProperty({
    type: [AttackRowResponse],
    description: "In place of bySize for a burning bubble's clear off a wall",
  })
  burningBySize: AttackRowResponse[];

  @ApiProperty({ description: 'Rows a perfect clear adds' })
  perfectClear: number;

  @ApiProperty({ description: 'The most rows one clear sends, combo and perfect clear included' })
  maxRows: number;
}

class PointsRowResponse implements PointsRow {
  points: number;

  @ApiProperty({ description: 'Points per combo before the clear' })
  perCombo: number;
}

class ScoreTableResponse implements ScoreTable {
  @ApiProperty({
    type: [PointsRowResponse],
    description: 'By clear size from clearSize; the last for anything bigger',
  })
  bySize: PointsRowResponse[];

  @ApiProperty({
    type: [PointsRowResponse],
    description: "In place of bySize for a burning bubble's clear off a wall",
  })
  burningBySize: PointsRowResponse[];

  perfectClear: number;
  perBubble: number;
  perDropped: number;
  bounceClear: number;
}

class BurningResponse implements BurningSettings {
  @ApiProperty({ description: 'Burning bubbles in a bag that has any; 0: none' })
  perBag: number;

  @ApiProperty({ description: '1: every bag, 2: every second bag, …' })
  everyBags: number;

  @ApiProperty({ description: 'The first bag (from 1) with burning bubbles' })
  fromBag: number;
}

// In tenths of the meter
class RainbowResponse implements RainbowSettings {
  full: number;

  @ApiProperty({ type: [Number], description: 'By bubbles past clearSize; the last for bigger' })
  byExtraBubbles: number[];

  @ApiProperty({ type: [Number], description: 'By the combo after the clear; the last for more' })
  byCombo: number[];

  @ApiProperty({ description: 'A shot that clears nothing' })
  perMiss: number;

  @ApiProperty({ description: '% of the fill a rainbow clear gives' })
  fromRainbow: number;

  @ApiProperty({ description: 'The meter at the start of a game' })
  start: number;

  @ApiProperty({ description: "% of a round's meter carried into the next" })
  carried: number;
}

class LevelResponse implements Level {
  @ApiProperty({ description: 'ms, or bubbles cleared and dropped, per levelBy' })
  from: number;

  @ApiProperty({ enum: MESSINESS })
  messiness: Messiness;

  garbageDelay: number;

  @ApiProperty({ type: 'integer', nullable: true, description: 'ms; null: no rows pushed' })
  pushEvery: number | null;

  pushRows: number;

  @ApiProperty({ description: '%' })
  aimLine: number;

  @ApiProperty({ description: '%' })
  landing: number;

  @ApiProperty({ description: '%' })
  scoreMultiplier: number;
}

class ModResponse {
  @ApiProperty({ description: '% of the points' })
  multiplier: number;
}

class MessinessModResponse extends ModResponse {
  @ApiProperty({ enum: MESSINESS })
  messiness: Messiness;
}

class RushModResponse extends ModResponse {
  garbageDelay: number;
}

class PressureModResponse extends ModResponse {
  pushEvery: number;
  pushRows: number;
}

class ShortQueueModResponse extends ModResponse {
  previewSize: number;
}

// null: not offered
class ModTableResponse implements ModTable {
  @ApiProperty({ type: ModResponse, nullable: true })
  noLanding: ModResponse | null;

  @ApiProperty({ type: ModResponse, nullable: true })
  noAimLine: ModResponse | null;

  @ApiProperty({ type: MessinessModResponse, nullable: true })
  messy: MessinessModResponse | null;

  @ApiProperty({ type: MessinessModResponse, nullable: true })
  easy: MessinessModResponse | null;

  @ApiProperty({ type: RushModResponse, nullable: true })
  rush: RushModResponse | null;

  @ApiProperty({ type: PressureModResponse, nullable: true })
  pressure: PressureModResponse | null;

  @ApiProperty({ type: ModResponse, nullable: true })
  noHold: ModResponse | null;

  @ApiProperty({ type: ShortQueueModResponse, nullable: true })
  shortQueue: ShortQueueModResponse | null;
}

export class GameSettingsResponse implements GameSettings {
  rules: GameRulesResponse;

  previewSize: number;

  @ApiProperty({ enum: HOLD, description: 'Holding before the next shot: never, once or always' })
  hold: Hold;

  @ApiProperty({ description: "% of the shot's path the aim line covers; only drawn" })
  aimLength: number;

  @ApiProperty({ description: '% of the landing bubble the levels show; only drawn' })
  landingBubble: number;

  burning: BurningResponse;

  @ApiProperty({ type: RainbowResponse, nullable: true, description: 'null: no rainbow meter' })
  rainbow: RainbowResponse | null;

  @ApiProperty({ enum: FLOATING })
  floating: Floating;

  prefillRows: number;

  prefillMessiness: MessinessWeightsResponse;

  refillRows: number;
  messiness: MessinessTableResponse;
  attack: AttackTableResponse;
  maxGarbageAtOnce: number;

  @ApiProperty({ description: 'Garbage rows queued on a board after its own perfect clear' })
  perfectClearRows: number;

  @ApiProperty({ type: 'integer', nullable: true })
  clearTarget: number | null;

  @ApiProperty({ type: 'integer', nullable: true, description: 'ms; null: none' })
  timeLimit: number | null;

  @ApiProperty({ type: ScoreTableResponse, nullable: true, description: 'null: no points' })
  score: ScoreTableResponse | null;

  @ApiProperty({ enum: LEVEL_BY })
  levelBy: LevelBy;

  levels: LevelResponse[];

  @ApiProperty({
    type: [Number],
    description: 'Where on the levels (ms, each a level start) a run may start; empty: only at 0',
  })
  headStarts: number[];

  mods: ModTableResponse;
}

export class ModeSettingsResponse implements ModeSettings {
  id: number;

  @ApiProperty({ enum: GAME_MODES })
  mode: GameMode;

  @ApiProperty({ enum: VARIANTS })
  variant: Variant;

  settings: GameSettingsResponse;
  since: string;

  @ApiProperty({ type: 'string', nullable: true, description: 'Username' })
  savedBy: string | null;
}
