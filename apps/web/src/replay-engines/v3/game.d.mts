declare const MESSINESS: readonly ["copyClean", "clean", "regular", "bad", "worst", "v1"];
type Messiness = (typeof MESSINESS)[number];
interface MessinessLevel {
    colors: number;
    pairs: number;
}
type MessinessTable = Readonly<Record<Messiness, MessinessLevel>>;
declare const FLOATING: readonly ["stay", "drop", "count"];
type Floating = (typeof FLOATING)[number];
interface AttackRule {
    flat: number;
    perCombo: number;
    perHalfCombo: number;
}
interface AttackTable {
    byExtraBubbles: AttackRule[];
    perfectClear: number;
    burningClear: number;
}
interface ScoreTable extends AttackTable {
    perBubble: number;
    perDropped: number;
    bounceClear: number;
}
declare const DEFAULT_SCORE: ScoreTable;
declare const LEVEL_BY: readonly ["time", "cleared"];
type LevelBy = (typeof LEVEL_BY)[number];
interface Level {
    from: number;
    messiness: Messiness;
    garbageDelay: number;
    pushEvery: number | null;
    pushRows: number;
    aimLine: number;
    landing: number;
    scoreMultiplier: number;
}
declare const MOD_IDS: readonly ["noLanding", "noAimLine", "messy", "easy", "rush", "pressure", "noHold", "shortQueue"];
type ModId = (typeof MOD_IDS)[number];
interface Mod {
    multiplier: number;
}
interface ModTable {
    noLanding: Mod | null;
    noAimLine: Mod | null;
    messy: (Mod & {
        messiness: Messiness;
    }) | null;
    easy: (Mod & {
        messiness: Messiness;
    }) | null;
    rush: (Mod & {
        garbageDelay: number;
    }) | null;
    pressure: (Mod & {
        pushEvery: number;
        pushRows: number;
    }) | null;
    noHold: Mod | null;
    shortQueue: (Mod & {
        previewSize: number;
    }) | null;
}
declare const MOD_CONFLICTS: readonly (readonly [ModId, ModId])[];
declare const DEFAULT_MODS: {
    readonly [K in ModId]: NonNullable<ModTable[K]>;
};
interface BurningSettings {
    perBag: number;
    everyBags: number;
    fromBag: number;
}
interface RainbowSettings {
    full: number;
    byExtraBubbles: number[];
    byCombo: number[];
    perMiss: number;
    fromRainbow: number;
    start: number;
    carried: number;
}
declare const DEFAULT_RAINBOW: RainbowSettings;
declare const HOLD: readonly ["off", "once", "infinite"];
type Hold = (typeof HOLD)[number];
interface GameRules {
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
type MessinessWeights = Record<Messiness, number>;
interface GameSettings {
    rules: GameRules;
    previewSize: number;
    floating: Floating;
    prefillRows: number;
    prefillMessiness: MessinessWeights;
    refillRows: number;
    messiness: MessinessTable;
    attack: AttackTable;
    maxGarbageAtOnce: number;
    perfectClearRows: number;
    clearTarget: number | null;
    timeLimit: number | null;
    score: ScoreTable | null;
    hold: Hold;
    aimLength: number;
    landingBubble: number;
    burning: BurningSettings;
    rainbow: RainbowSettings | null;
    levelBy: LevelBy;
    levels: Level[];
    mods: ModTable;
    headStarts: number[];
}
declare const SPRINT_SETTINGS: GameSettings;
declare const VERSUS_SETTINGS: GameSettings;
interface HandlingSettings {
    aimSpeed: number;
    toggleAimSpeed: number;
}
declare const DEFAULT_HANDLING: HandlingSettings;

type Color = number;
declare const RAINBOW: Color;
type Cell = Color | null;
interface Board {
    topRowSmall: boolean;
    rows: Cell[][];
}
interface CellRef {
    row: number;
    col: number;
}
interface Point {
    x: number;
    y: number;
}
declare const ROW_HEIGHT: number;
declare function cellCenter(board: Board, { row, col }: CellRef): Point;

interface Aim {
    angle: number;
    since: number;
    left: boolean;
    right: boolean;
    toggle: boolean;
}
declare function angleAt(aim: Aim, rules: GameRules, handling: HandlingSettings, t: number): number;

declare const MAX_SEED = 4294967295;
interface Rng {
    state: number;
}

interface GarbageRow {
    cells: Color[];
    groupSizes: number[];
}

interface ShotPath {
    points: Point[];
    bounces: number;
    target: CellRef;
}

declare const GAME_OUTCOMES: readonly ["won", "lost"];
type GameOutcome = (typeof GAME_OUTCOMES)[number];
interface GameState {
    settings: GameSettings;
    handling: HandlingSettings;
    t: number;
    status: 'playing' | GameOutcome;
    endedAt: number | null;
    board: Board;
    current: Bubble;
    hold: Bubble | null;
    held: boolean;
    queue: Bubble[];
    bags: number;
    bagBurning: Color | null;
    rng: {
        bubbles: Rng;
        garbage: Rng;
    };
    aim: Aim;
    incoming: IncomingGarbage[];
    combo: number;
    rainbow: number;
    level: number;
    levelFrom: number;
    pushFrom: number;
    stats: GameStats;
}
interface Bubble {
    color: Color;
    burning: boolean;
}
interface IncomingGarbage extends GarbageRow {
    landsAt: number;
}
interface GameStats {
    shots: number;
    cleared: number;
    dropped: number;
    wallBounceClears: number;
    perfectClears: number;
    maxCombo: number;
    attack: number;
    garbageReceived: number;
    score: number;
    level: number;
}
type AimControl = 'left' | 'right' | 'toggle';
type PlayerInput = {
    t: number;
    type: 'press' | 'release';
    control: AimControl;
} | {
    t: number;
    type: 'center' | 'mirror' | 'shoot' | 'hold' | 'rainbow';
};
type GameInput = PlayerInput | {
    t: number;
    type: 'garbage';
    rows: number;
};
interface RemovedBubble extends CellRef {
    color: Color;
}
type GameEvent = {
    type: 'shot';
    color: Color;
    burning: boolean;
    path: Point[];
    target: CellRef;
    bounces: number;
} | {
    type: 'cleared';
    bubbles: RemovedBubble[];
    burned: boolean;
} | {
    type: 'dropped';
    bubbles: RemovedBubble[];
} | {
    type: 'attack';
    rows: number;
} | {
    type: 'garbageQueued';
    rows: number;
} | {
    type: 'garbageLanded';
    at: number;
} | {
    type: 'hold';
} | {
    type: 'rainbow';
} | {
    type: 'ended';
    status: GameOutcome;
};
interface StepResult {
    state: GameState;
    events: GameEvent[];
}
declare function createGame(settings: GameSettings, handling: HandlingSettings, seed: number, rainbow?: number): GameState;
declare function step(state: GameState, input: GameInput): StepResult;
declare function advance(state: GameState, t: number): StepResult;
declare function currentLevel({ settings, level }: GameState): Level;
declare function timeLeft({ settings, endedAt }: GameState, t: number): number | null;
declare function aimGuideAt(state: GameState, t: number): {
    line: number;
    landing: number;
};
declare function bubblesLeft({ settings, stats }: GameState): number | null;
declare function previewShot(state: GameState, t: number): ShotPath;
declare function canHold({ settings, held, current }: GameState): boolean;

declare const GAME_RULES_VERSION = 3;
interface Replay<Input extends GameInput = GameInput> {
    rulesVersion: number;
    settings: GameSettings;
    handling: HandlingSettings;
    seed: number;
    inputs: Input[];
    duration: number;
    rainbow?: number;
}

interface SeatedInput {
    seat: number;
    input: PlayerInput;
}
interface MatchState {
    t: number;
    boards: GameState[];
}
interface MatchStep {
    state: MatchState;
    events: GameEvent[][];
}
interface MatchResult {
    winner: number | null;
    endedAt: number;
}
interface MatchReplay {
    rulesVersion: number;
    settings: GameSettings;
    handlings: HandlingSettings[];
    seed: number;
    inputs: SeatedInput[];
    duration: number;
    rainbows?: number[];
}
interface MatchTimeline {
    inputs: SeatedInput[];
    states: MatchState[];
}
declare function createMatch(settings: GameSettings, handlings: HandlingSettings[], seed: number, rainbows?: number[]): MatchState;
declare function nextRoundRainbow(settings: GameSettings, meter: number): number;
declare function matchResult({ boards }: MatchState): MatchResult | null;
declare function advanceMatch(match: MatchState, t: number): MatchStep;
declare function stepMatch(match: MatchState, input: SeatedInput): MatchStep;
declare function boardReplays(replay: MatchReplay): Replay[];
declare function createTimeline(match: MatchState): MatchTimeline;
declare function insertInOrder(inputs: SeatedInput[], input: SeatedInput): SeatedInput[];
declare function insertInput(timeline: MatchTimeline, input: SeatedInput): {
    timeline: MatchTimeline;
    events: GameEvent[][];
};
declare function removeInput(timeline: MatchTimeline, input: SeatedInput): MatchTimeline;
declare function latestState({ states }: MatchTimeline): MatchState;
declare function settleTimeline(timeline: MatchTimeline, t: number): MatchTimeline;
declare function hashMatch({ t, boards }: MatchState): number;

interface ClearCounts {
    three: number;
    four: number;
    fiveOrMore: number;
}
interface PlayStats extends GameStats {
    shotsPerSecond: number;
    wallBounces: number;
    largestClear: number;
    clears: ClearCounts;
    bounceClears: ClearCounts;
}
interface GameSummary {
    status: GameState['status'];
    duration: number;
    stats: PlayStats;
}
type ShotCounts = Pick<PlayStats, 'wallBounces' | 'largestClear' | 'clears' | 'bounceClears'>;
declare function shotsPerSecond(shots: number, duration: number): number;
declare function summarizeReplay(replay: Replay): GameSummary;
declare function summarizeMatch(replay: MatchReplay): GameSummary[];
declare function combineStats(games: PlayStats[], duration: number): PlayStats;
declare function isPlayerInput(value: unknown): value is PlayerInput;
declare function parseInputs(value: unknown, max: number): PlayerInput[] | null;

declare function encodeInputs(inputs: GameInput[]): string;
declare function decodeInputs(text: string, max: number): GameInput[] | null;
interface Playback {
    replay: Replay;
    keyframes: GameState[];
    shots: number[];
    landings: number[];
    cleared: number[];
    counts: ShotCounts[];
}
interface PlaybackPosition {
    state: GameState;
    next: number;
}
declare function createPlayback(replay: Replay): Playback;
declare function playbackAt(playback: Playback, t: number): PlaybackPosition;
declare function playForward(playback: Playback, from: PlaybackPosition, t: number): {
    position: PlaybackPosition;
    events: GameEvent[];
};
declare function statsAt(playback: Playback, state: GameState, t: number): PlayStats;
declare function rateAt(times: number[], duration: number, t: number, window: number, amounts?: number[]): number;
declare function rateGraph(times: number[], duration: number, { window, sampleMs, amounts }: {
    window: number;
    sampleMs: number;
    amounts?: number[];
}): number[];

declare function applyHeadStart(settings: GameSettings, at: number): GameSettings;

declare function applyMods(settings: GameSettings, mods: readonly ModId[]): GameSettings;

interface SoloOptions {
    mods: ModId[];
    headStart: number;
}
declare const NO_OPTIONS: SoloOptions;
declare function applyOptions(settings: GameSettings, { mods, headStart }: SoloOptions): GameSettings;

export { DEFAULT_HANDLING, DEFAULT_MODS, DEFAULT_RAINBOW, DEFAULT_SCORE, FLOATING, GAME_OUTCOMES, GAME_RULES_VERSION, HOLD, LEVEL_BY, MAX_SEED, MESSINESS, MOD_CONFLICTS, MOD_IDS, NO_OPTIONS, RAINBOW, ROW_HEIGHT, SPRINT_SETTINGS, VERSUS_SETTINGS, advance, advanceMatch, aimGuideAt, angleAt, applyHeadStart, applyMods, applyOptions, boardReplays, bubblesLeft, canHold, cellCenter, combineStats, createGame, createMatch, createPlayback, createTimeline, currentLevel, decodeInputs, encodeInputs, hashMatch, insertInOrder, insertInput, isPlayerInput, latestState, matchResult, nextRoundRainbow, parseInputs, playForward, playbackAt, previewShot, rateAt, rateGraph, removeInput, settleTimeline, shotsPerSecond, statsAt, step, stepMatch, summarizeMatch, summarizeReplay, timeLeft };
export type { Aim, AimControl, AttackRule, AttackTable, Bubble, BurningSettings, ClearCounts, Color, Floating, GameEvent, GameInput, GameOutcome, GameRules, GameSettings, GameState, GameSummary, HandlingSettings, Hold, Level, LevelBy, MatchReplay, MatchResult, MatchState, MatchTimeline, Messiness, MessinessLevel, MessinessTable, MessinessWeights, ModId, ModTable, PlayStats, Playback, PlaybackPosition, PlayerInput, Point, RainbowSettings, Replay, ScoreTable, SeatedInput, SoloOptions };
