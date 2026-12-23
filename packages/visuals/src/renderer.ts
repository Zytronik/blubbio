import type { GameEvent, GameState } from '@blubbio/game';
import type { Application, Container, Text } from 'pixi.js';
import { drawAim } from './aim';
import { drawBoard } from './board';
import { type ComboShown, type CountText, comboShown, drawCombo, drawLevel } from './combo';
import type { Draw } from './draw';
import { type Effect, drawEffects, flyingTo, updateEffects } from './effects';
import { drawIncoming } from './incoming';
import { GAP, SIDE, TEXT_PX, TOP, layoutOf } from './layout';
import type { Palette } from './palette';
import { drawHold, drawQueue, drawRainbowMeter } from './side';

let liveRenderers = 0;

export class BoardRenderer {
  private effects: Effect[] = [];
  private combo: ComboShown = { combo: 0, since: 0 };

  private constructor(
    private readonly app: Application,
    private readonly world: Container,
    private readonly draw: Draw,
    private readonly garbageCount: Text,
    private readonly comboText: CountText,
    private readonly levelText: CountText,
    private readonly hostSize: ResizeObserver,
  ) {}

  static async preload(): Promise<void> {
    const { autoDetectRenderer } = await import('pixi.js');
    const renderer = await autoDetectRenderer({ width: 1, height: 1 });
    renderer.destroy();
  }

  static async create(host: HTMLElement, palette: Palette): Promise<BoardRenderer> {
    const { Application, Container, Graphics, Text } = await import('pixi.js');
    liveRenderers += 1;
    const app = new Application();
    await app.init({
      width: host.clientWidth,
      height: host.clientHeight,
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      resolution: window.devicePixelRatio,
      autoStart: false,
    });
    app.canvas.style.position = 'absolute';
    app.canvas.style.inset = '0';
    host.prepend(app.canvas);
    const hostSize = new ResizeObserver(() => {
      app.renderer.resize(host.clientWidth, host.clientHeight);
    });
    hostSize.observe(host);
    const world = new Container();
    const graphics = new Graphics();
    const bold = {
      fontFamily: palette.font,
      fontSize: TEXT_PX,
      fontWeight: '900',
      fill: palette.text,
    } as const;
    const garbageCount = new Text({ style: bold, anchor: 0.5, scale: 1.2 / TEXT_PX });
    const countText = (label: string): CountText => ({
      count: new Text({ style: bold, anchor: 0.5, visible: false }),
      label: new Text({
        text: label,
        style: bold,
        anchor: 0.5,
        scale: 0.7 / TEXT_PX,
        visible: false,
      }),
    });
    const comboText = countText('combo');
    const levelText = countText('level');
    world.addChild(graphics, garbageCount, comboText.count, comboText.label);
    world.addChild(levelText.count, levelText.label);
    app.stage.addChild(world);
    return new BoardRenderer(
      app,
      world,
      { graphics, palette },
      garbageCount,
      comboText,
      levelText,
      hostSize,
    );
  }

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
    drawRainbowMeter(this.draw, state);
    this.combo = comboShown(this.combo, state.combo, now);
    drawCombo(this.comboText, this.combo, now);
    drawLevel(this.levelText, state);
    drawBoard(this.draw, state, layout, flyingTo(this.effects, now));
    drawAim(this.draw, state, layout, t);
    drawIncoming(this.draw, this.garbageCount, state, layout, t);
    drawEffects(this.draw, this.effects, now);
    drawQueue(this.draw, state, layout);
    this.app.render();
  }

  recolor(bubbles: string[]): void {
    this.draw.palette = { ...this.draw.palette, bubbles };
  }

  destroy(): void {
    this.hostSize.disconnect();
    liveRenderers -= 1;
    this.app.destroy(
      { removeView: true, releaseGlobalResources: liveRenderers === 0 },
      { children: true },
    );
  }
}
