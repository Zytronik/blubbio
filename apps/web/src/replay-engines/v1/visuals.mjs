// src/aim.ts
import { angleAt, cellCenter, previewShot } from './game.mjs';

// src/layout.ts
import { ROW_HEIGHT } from './game.mjs';
var BUBBLE_SIZE = 0.92;
var SIDE = 4;
var GAP = 1;
var TOP = 2;
var TEXT_PX = 64;
function layoutOf(state) {
  const boardWidth = 2 * state.settings.rules.columns;
  const boardHeight = state.board.rows.length * ROW_HEIGHT + 2;
  return {
    boardWidth,
    boardHeight,
    width: SIDE + GAP + boardWidth + GAP + SIDE,
    height: TOP + boardHeight
  };
}

// src/draw.ts
function bubble({ graphics, palette }, at, color, alpha = 1, size = BUBBLE_SIZE) {
  const fill = { color: palette.bubbles[color] ?? palette.aim, alpha };
  graphics.circle(at.x, at.y, size).fill(fill);
}

// src/aim.ts
function drawAim(draw, state, { boardWidth, boardHeight }, t) {
  if (state.status !== "playing") return;
  const { graphics, palette } = draw;
  const { board, settings } = state;
  const shot = previewShot(state, t);
  const [start, ...rest] = shot.points;
  if (start !== void 0) {
    graphics.moveTo(start.x, start.y);
    for (const point of rest) graphics.lineTo(point.x, point.y);
    graphics.stroke({ width: 0.08, color: palette.aim, alpha: 0.5 });
    bubble(draw, cellCenter(board, shot.target), state.current, 0.3);
  }
  const launcher = shot.points[0] ?? { x: boardWidth / 2, y: boardHeight - 1 };
  const angle = angleAt(state.aim, settings.rules, state.handling, t) / 1e3 * (Math.PI / 180);
  graphics.moveTo(launcher.x, launcher.y).lineTo(launcher.x + Math.cos(angle) * 3, launcher.y - Math.sin(angle) * 3).stroke({ width: 0.25, color: palette.aim });
  bubble(draw, launcher, state.current);
}

// src/board.ts
import { ROW_HEIGHT as ROW_HEIGHT2, cellCenter as cellCenter2 } from './game.mjs';
function drawBoard(draw, state, { boardWidth, boardHeight }) {
  const { board } = state;
  const { graphics, palette } = draw;
  graphics.rect(0, 0, boardWidth, boardHeight).fill(palette.board);
  const deathLine = 1 + (state.settings.rules.rows - 0.5) * ROW_HEIGHT2;
  graphics.moveTo(0, deathLine).lineTo(boardWidth, deathLine).stroke({
    width: 0.1,
    color: palette.danger,
    alpha: 0.6
  });
  board.rows.forEach((cells, row) => {
    cells.forEach((color, col) => {
      if (color !== null) bubble(draw, cellCenter2(board, { row, col }), color);
    });
  });
}

// src/effects.ts
import { cellCenter as cellCenter3 } from './game.mjs';
var EFFECT_MS = 200;
function updateEffects(effects, state, events, now) {
  const added = events.flatMap(
    (event) => event.type === "cleared" || event.type === "dropped" ? event.bubbles.map((cell) => ({
      at: cellCenter3(state.board, cell),
      color: cell.color,
      start: now,
      falls: event.type === "dropped"
    })) : []
  );
  return [...effects, ...added].filter((effect) => now - effect.start < EFFECT_MS);
}
function drawEffects(draw, effects, now) {
  for (const effect of effects) {
    const progress = (now - effect.start) / EFFECT_MS;
    const at = effect.falls ? { x: effect.at.x, y: effect.at.y + progress * progress * 6 } : effect.at;
    bubble(draw, at, effect.color, 1 - progress, BUBBLE_SIZE * (1 + progress * 0.4));
  }
}

// src/incoming.ts
import { cellCenter as cellCenter4 } from './game.mjs';
function drawIncoming({ graphics, palette }, count, state, { boardWidth }, t) {
  const { board, settings, incoming } = state;
  const next = incoming[0];
  count.visible = next !== void 0;
  if (next === void 0) return;
  const progress = 1 - (next.landsAt - t) / settings.garbageDelay;
  const pushed = { topRowSmall: !board.topRowSmall, rows: [] };
  next.cells.forEach((color, col) => {
    const { x } = cellCenter4(pushed, { row: 0, col });
    graphics.moveTo(x + BUBBLE_SIZE, -BUBBLE_SIZE).arc(x, -BUBBLE_SIZE, BUBBLE_SIZE, 0, Math.PI).stroke({
      width: 0.25,
      color: palette.bubbles[color] ?? palette.aim,
      alpha: Math.min(1, Math.max(0.3, progress))
    });
  });
  count.text = String(incoming.length);
  count.position.set(boardWidth / 2, -TOP / 2 - 0.2);
}

// src/side.ts
function drawHold(draw, state) {
  const left = -(SIDE + GAP);
  draw.graphics.roundRect(left, 0, SIDE, SIDE, 0.5).stroke({ width: 0.1, color: draw.palette.line });
  if (state.hold !== null) bubble(draw, { x: left + SIDE / 2, y: SIDE / 2 }, state.hold, 1, 1.2);
}
function drawQueue(draw, state, { boardWidth }) {
  const left = boardWidth + GAP;
  const { previewSize } = state.settings;
  draw.graphics.roundRect(left, 0, SIDE, previewSize * 2.6 + 0.6, 0.5).stroke({ width: 0.1, color: draw.palette.line });
  state.queue.slice(0, previewSize).forEach((color, index) => {
    bubble(draw, { x: left + SIDE / 2, y: 1.6 + index * 2.6 }, color, 1, 1.1);
  });
}

// src/renderer.ts
var liveRenderers = 0;
var BoardRenderer = class _BoardRenderer {
  constructor(app, world, draw, garbageCount) {
    this.app = app;
    this.world = world;
    this.draw = draw;
    this.garbageCount = garbageCount;
  }
  app;
  world;
  draw;
  garbageCount;
  effects = [];
  static async create(host, palette) {
    const { Application, Container, Graphics, Text } = await import("pixi.js");
    liveRenderers += 1;
    const app = new Application();
    await app.init({
      resizeTo: host,
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      resolution: window.devicePixelRatio,
      autoStart: false
    });
    host.append(app.canvas);
    const world = new Container();
    const graphics = new Graphics();
    const garbageCount = new Text({
      style: { fontFamily: palette.font, fontSize: TEXT_PX, fontWeight: "900", fill: palette.text },
      anchor: 0.5,
      scale: 1.2 / TEXT_PX
    });
    world.addChild(graphics, garbageCount);
    app.stage.addChild(world);
    return new _BoardRenderer(app, world, { graphics, palette }, garbageCount);
  }
  render(state, t, now, events) {
    this.effects = updateEffects(this.effects, state, events, now);
    const layout = layoutOf(state);
    const { screen } = this.app;
    const scale = Math.min(screen.width / layout.width, screen.height / layout.height);
    this.world.scale.set(scale);
    this.world.position.set(
      (screen.width - layout.width * scale) / 2 + (SIDE + GAP) * scale,
      (screen.height - layout.height * scale) / 2 + TOP * scale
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
  destroy() {
    liveRenderers -= 1;
    this.app.destroy(
      { removeView: true, releaseGlobalResources: liveRenderers === 0 },
      { children: true }
    );
  }
};
export {
  BoardRenderer
};
