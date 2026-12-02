import {
  type Color,
  type GameEvent,
  type GameState,
  type Point,
  ROW_HEIGHT,
  angleAt,
  cellCenter,
  previewShot,
} from '@blubbio/shared';
import type { Application, Container, Graphics, Text } from 'pixi.js';

/** Bubble color names in the engine's order: color 0 is `bubble.red` */
const BUBBLE_TOKENS = ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'magenta'] as const;
/** Bubbles drawn a little smaller than they are, so neighbors don't merge into one blob */
const BUBBLE_SIZE = 0.92;
/** Width of the hold and queue columns beside the board, in bubble radii */
const SIDE = 4;
const GAP = 1;
/** Room above the board for the garbage about to land */
const TOP = 2;
/** Pixi renders text at this size, then scales it to bubble radii, so it stays sharp */
const TEXT_PX = 64;
const EFFECT_MS = 200;

interface Palette {
  bubbles: string[];
  board: string;
  line: string;
  aim: string;
  danger: string;
  text: string;
  font: string;
}

/** A cleared or dropped bubble fading out */
interface Effect {
  at: Point;
  color: Color;
  start: number;
  falls: boolean;
}

/** Colors come from the design tokens, read from their CSS variables. */
function readPalette(element: HTMLElement): Palette {
  const style = getComputedStyle(element);
  const read = (name: string): string => style.getPropertyValue(`--colors-${name}`).trim();
  return {
    bubbles: BUBBLE_TOKENS.map((name) => read(`bubble-${name}`)),
    board: read('bg-surface'),
    line: read('border-subtle'),
    aim: read('fg-muted'),
    danger: read('status-error'),
    text: read('fg-default'),
    font: style.getPropertyValue('--fonts-body').trim(),
  };
}

/**
 * Draws a player's game with Pixi, from the state alone: any state can be drawn at any time, which
 * replays need. Events only add effects on top. Everything is in bubble radii, scaled to fit.
 */
export class BoardRenderer {
  private readonly effects: Effect[] = [];

  private constructor(
    private readonly app: Application,
    /** Everything, in bubble radii with the board's top left corner at the origin */
    private readonly world: Container,
    private readonly graphics: Graphics,
    private readonly garbageCount: Text,
    private readonly palette: Palette,
  ) {}

  static async create(host: HTMLElement): Promise<BoardRenderer> {
    // Loaded with the first game, so Pixi isn't part of the app's first download.
    const { Application, Container, Graphics, Text } = await import('pixi.js');
    const app = new Application();
    await app.init({
      resizeTo: host,
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      resolution: window.devicePixelRatio,
      autoStart: false,
    });
    host.append(app.canvas);
    const palette = readPalette(host);
    const world = new Container();
    const graphics = new Graphics();
    const garbageCount = new Text({
      style: { fontFamily: palette.font, fontSize: TEXT_PX, fontWeight: '900', fill: palette.text },
      anchor: 0.5,
      scale: 1.2 / TEXT_PX,
    });
    world.addChild(graphics, garbageCount);
    app.stage.addChild(world);
    return new BoardRenderer(app, world, graphics, garbageCount, palette);
  }

  /** Draws `state` at game time `t`; `now` times the effects. */
  render(state: GameState, t: number, now: number, events: GameEvent[]): void {
    this.collectEffects(state, events, now);
    const { columns } = state.settings.rules;
    const boardWidth = 2 * columns;
    const boardHeight = state.board.rows.length * ROW_HEIGHT + 2;
    const width = SIDE + GAP + boardWidth + GAP + SIDE;
    const height = TOP + boardHeight;
    const { screen } = this.app;
    const scale = Math.min(screen.width / width, screen.height / height);
    this.world.scale.set(scale);
    this.world.position.set(
      (screen.width - width * scale) / 2 + (SIDE + GAP) * scale,
      (screen.height - height * scale) / 2 + TOP * scale,
    );
    this.graphics.clear();

    this.drawHold(state, -(SIDE + GAP));
    this.drawBoard(state, boardWidth, boardHeight, t);
    this.drawIncoming(state, boardWidth, t);
    this.drawEffects(now);
    this.drawQueue(state, boardWidth + GAP);
    this.app.render();
  }

  destroy(): void {
    this.app.destroy(true, { children: true });
  }

  private bubble(at: Point, color: Color, alpha = 1, size = BUBBLE_SIZE): void {
    const fill = { color: this.palette.bubbles[color] ?? this.palette.aim, alpha };
    // Graphics.fill, not Array.fill: the rule can't tell them apart.
    // oxlint-disable-next-line unicorn/no-array-fill-with-reference-type
    this.graphics.circle(at.x, at.y, size).fill(fill);
  }

  private drawBoard(state: GameState, width: number, height: number, t: number): void {
    const { board } = state;
    const { rules } = state.settings;
    const g = this.graphics;
    g.rect(0, 0, width, height).fill(this.palette.board);

    const deathLine = 1 + (rules.rows - 0.5) * ROW_HEIGHT;
    g.moveTo(0, deathLine).lineTo(width, deathLine).stroke({
      width: 0.1,
      color: this.palette.danger,
      alpha: 0.6,
    });

    board.rows.forEach((cells, row) => {
      cells.forEach((color, col) => {
        if (color !== null) this.bubble(cellCenter(board, { row, col }), color);
      });
    });

    if (state.status !== 'playing') return;
    const shot = previewShot(state, t);
    const [start, ...rest] = shot.points;
    if (start !== undefined) {
      g.moveTo(start.x, start.y);
      for (const point of rest) g.lineTo(point.x, point.y);
      g.stroke({ width: 0.08, color: this.palette.aim, alpha: 0.5 });
      this.bubble(cellCenter(board, shot.target), state.current, 0.3);
    }

    const launcher = shot.points[0] ?? { x: width / 2, y: height - 1 };
    const angle = (angleAt(state.aim, rules, state.handling, t) / 1000) * (Math.PI / 180);
    g.moveTo(launcher.x, launcher.y)
      .lineTo(launcher.x + Math.cos(angle) * 3, launcher.y - Math.sin(angle) * 3)
      .stroke({ width: 0.25, color: this.palette.aim });
    this.bubble(launcher, state.current);
  }

  /**
   * Garbage about to land, above the board so it never covers play: the lower arcs of the row
   * that lands first (it ends up nearest the bubbles below) and how many rows are waiting.
   */
  private drawIncoming(state: GameState, width: number, t: number): void {
    const { board, settings, incoming } = state;
    const next = incoming[0];
    this.garbageCount.visible = next !== undefined;
    if (next === undefined) return;

    const progress = 1 - (next.landsAt - t) / settings.garbageDelay;
    const pushed = { topRowSmall: !board.topRowSmall, rows: [] };
    next.cells.forEach((color, col) => {
      const { x } = cellCenter(pushed, { row: 0, col });
      this.graphics
        .moveTo(x + BUBBLE_SIZE, -BUBBLE_SIZE)
        .arc(x, -BUBBLE_SIZE, BUBBLE_SIZE, 0, Math.PI)
        .stroke({
          width: 0.25,
          color: this.palette.bubbles[color] ?? this.palette.aim,
          alpha: Math.min(1, Math.max(0.3, progress)),
        });
    });
    this.garbageCount.text = String(incoming.length);
    this.garbageCount.position.set(width / 2, -TOP / 2 - 0.2);
  }

  private drawHold(state: GameState, left: number): void {
    this.graphics
      .roundRect(left, 0, SIDE, SIDE, 0.5)
      .stroke({ width: 0.1, color: this.palette.line });
    if (state.hold !== null) this.bubble({ x: left + SIDE / 2, y: SIDE / 2 }, state.hold, 1, 1.2);
  }

  private drawQueue(state: GameState, left: number): void {
    const { previewSize } = state.settings;
    this.graphics
      .roundRect(left, 0, SIDE, previewSize * 2.6 + 0.6, 0.5)
      .stroke({ width: 0.1, color: this.palette.line });
    state.queue.slice(0, previewSize).forEach((color, index) => {
      this.bubble({ x: left + SIDE / 2, y: 1.6 + index * 2.6 }, color, 1, 1.1);
    });
  }

  private collectEffects(state: GameState, events: GameEvent[], now: number): void {
    for (const event of events) {
      if (event.type !== 'cleared' && event.type !== 'dropped') continue;
      for (const bubble of event.bubbles) {
        this.effects.push({
          at: cellCenter(state.board, bubble),
          color: bubble.color,
          start: now,
          falls: event.type === 'dropped',
        });
      }
    }
    const alive = this.effects.filter((effect) => now - effect.start < EFFECT_MS);
    this.effects.splice(0, this.effects.length, ...alive);
  }

  private drawEffects(now: number): void {
    for (const effect of this.effects) {
      const progress = (now - effect.start) / EFFECT_MS;
      const at = effect.falls
        ? { x: effect.at.x, y: effect.at.y + progress * progress * 6 }
        : effect.at;
      this.bubble(at, effect.color, 1 - progress, BUBBLE_SIZE * (1 + progress * 0.4));
    }
  }
}
