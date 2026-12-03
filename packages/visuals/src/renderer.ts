import type { GameEvent, GameState } from '@blubbio/game';
import type { Application, Container, Text } from 'pixi.js';
import { drawAim } from './aim';
import { drawBoard } from './board';
import type { Draw } from './draw';
import { type Effect, drawEffects, updateEffects } from './effects';
import { drawIncoming } from './incoming';
import { GAP, SIDE, TEXT_PX, TOP, layoutOf } from './layout';
import type { Palette } from './palette';
import { drawHold, drawQueue } from './side';

/**
 * Draws a player's game with Pixi, from the state alone: any state can be drawn at any time, which
 * replays need. Events only add effects on top. Everything is in bubble radii, scaled to fit.
 */
export class BoardRenderer {
  private effects: Effect[] = [];

  private constructor(
    private readonly app: Application,
    /** Everything, in bubble radii with the board's top left corner at the origin */
    private readonly world: Container,
    private readonly draw: Draw,
    private readonly garbageCount: Text,
  ) {}

  static async create(host: HTMLElement, palette: Palette): Promise<BoardRenderer> {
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
    const world = new Container();
    const graphics = new Graphics();
    const garbageCount = new Text({
      style: { fontFamily: palette.font, fontSize: TEXT_PX, fontWeight: '900', fill: palette.text },
      anchor: 0.5,
      scale: 1.2 / TEXT_PX,
    });
    world.addChild(graphics, garbageCount);
    app.stage.addChild(world);
    return new BoardRenderer(app, world, { graphics, palette }, garbageCount);
  }

  /** Draws `state` at game time `t`; `now` times the effects. */
  render(state: GameState, t: number, now: number, events: GameEvent[]): void {
    this.effects = updateEffects(this.effects, state, events, now);
    const layout = layoutOf(state);
    const { screen } = this.app;
    const scale = Math.min(screen.width / layout.width, screen.height / layout.height);
    this.world.scale.set(scale);
    this.world.position.set(
      (screen.width - layout.width * scale) / 2 + (SIDE + GAP) * scale,
      (screen.height - layout.height * scale) / 2 + TOP * scale,
    );
    this.draw.graphics.clear();

    drawHold(this.draw, state);
    drawBoard(this.draw, state, layout);
    drawAim(this.draw, state, layout, t);
    drawIncoming(this.draw, this.garbageCount, state, layout, t);
    drawEffects(this.draw, this.effects, now);
    drawQueue(this.draw, state, layout);
    this.app.render();
  }

  destroy(): void {
    this.app.destroy(true, { children: true });
  }
}
