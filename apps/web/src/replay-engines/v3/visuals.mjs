// src/aim.ts
import {
  aimGuideAt,
  angleAt,
  cellCenter,
  previewShot
} from './game.mjs';

// src/draw.ts
import { RAINBOW } from './game.mjs';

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
var SEGMENTS_PER_TURN = 64;
var DEG = Math.PI / 180;
var RIM = 0.06;
var SHINE = { radius: 0.72, from: -67 * DEG, to: -28 * DEG, width: 0.1, alpha: 0.88 };
var SHADE = {
  alpha: 0.2,
  outer: { from: 25.5 * DEG, to: 194.4 * DEG },
  cut: { x: 0.52, y: -1.43, radius: 1.9, from: 141.6 * DEG, to: 78.4 * DEG }
};
function arcPoints(at, radius, from, to) {
  const steps = Math.max(2, Math.ceil(Math.abs(to - from) / (2 * Math.PI) * SEGMENTS_PER_TURN));
  return Array.from({ length: steps + 1 }, (_, step) => {
    const angle = from + (to - from) * step / steps;
    return [at.x + Math.cos(angle) * radius, at.y + Math.sin(angle) * radius];
  }).flat();
}
function shadePoints(at, radius) {
  const { outer, cut } = SHADE;
  const cutAt = { x: at.x + cut.x * radius, y: at.y + cut.y * radius };
  return [
    ...arcPoints(at, radius, outer.from, outer.to),
    ...arcPoints(cutAt, cut.radius * radius, cut.from, cut.to)
  ];
}
function bubble({ graphics, palette }, at, color, alpha = 1, size = BUBBLE_SIZE) {
  if (color === RAINBOW) {
    const turn = 2 * Math.PI / palette.bubbles.length;
    palette.bubbles.forEach((wedge, index) => {
      const points = arcPoints(at, size, index * turn, (index + 1) * turn);
      graphics.setFillStyle({ color: wedge, alpha }).poly([at.x, at.y, ...points]).fill();
    });
  } else {
    graphics.setFillStyle({ color: palette.bubbles[color] ?? palette.aim, alpha }).poly(arcPoints(at, size, 0, 2 * Math.PI)).fill();
  }
  graphics.setFillStyle({ color: palette.shade, alpha: alpha * SHADE.alpha }).poly(shadePoints(at, size)).fill();
  graphics.poly(arcPoints(at, size * SHINE.radius, SHINE.from, SHINE.to), false).stroke({
    width: size * SHINE.width,
    color: palette.rim,
    alpha: alpha * SHINE.alpha,
    cap: "round"
  });
  graphics.poly(arcPoints(at, size * (1 - RIM / 2), 0, 2 * Math.PI)).stroke({
    width: size * RIM,
    color: palette.rim,
    alpha
  });
}
function dealtBubble(draw, at, { color, burning }, alpha = 1, size = BUBBLE_SIZE) {
  bubble(draw, at, color, alpha, size);
  if (!burning) return;
  draw.graphics.poly(arcPoints(at, size + 0.12, 0, 2 * Math.PI)).stroke({ width: 0.24, color: draw.palette.burning, alpha });
}

// src/aim.ts
var GUIDE_PIECE = 0.2;
function pointAlong(points, distance) {
  let left = distance;
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1];
    const to = points[i];
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    if (left <= length && length > 0) {
      const share = left / length;
      return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
    }
    left -= length;
  }
  return points.at(-1);
}
function drawGuide(draw, points, share, alpha) {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1];
    const to = points[i];
    total += Math.hypot(to.x - from.x, to.y - from.y);
  }
  const shown = total * share;
  for (let at = 0; at < shown; at += GUIDE_PIECE) {
    const from = pointAlong(points, at);
    const to = pointAlong(points, Math.min(shown, at + GUIDE_PIECE));
    draw.graphics.moveTo(from.x, from.y).lineTo(to.x, to.y).stroke({ width: 0.08, color: draw.palette.aim, alpha: alpha * (1 - at / shown) });
  }
}
function drawAim(draw, state, { boardWidth, boardHeight }, t) {
  if (state.status !== "playing") return;
  const { graphics, palette } = draw;
  const { board, settings } = state;
  const shot = previewShot(state, t);
  const guide = aimGuideAt(state, t);
  const [start] = shot.points;
  if (start !== void 0 && guide.line > 0) {
    drawGuide(draw, shot.points, settings.aimLength / 100, 0.5 * guide.line);
  }
  const landing = guide.landing * (settings.landingBubble / 100);
  if (start !== void 0 && landing > 0) {
    dealtBubble(draw, cellCenter(board, shot.target), state.current, 0.3 * landing);
  }
  const launcher = shot.points[0] ?? { x: boardWidth / 2, y: boardHeight - 1 };
  const angle = angleAt(state.aim, settings.rules, state.handling, t) / 1e3 * (Math.PI / 180);
  graphics.moveTo(launcher.x, launcher.y).lineTo(launcher.x + Math.cos(angle) * 3, launcher.y - Math.sin(angle) * 3).stroke({ width: 0.25, color: palette.aim });
  dealtBubble(draw, launcher, state.current);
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
      bubble: { color: cell.color, burning: event.type === "cleared" && event.burned },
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
    dealtBubble(draw, at, effect.bubble, 1 - progress, BUBBLE_SIZE * (1 + progress * 0.4));
  }
}

// src/incoming.ts
import { cellCenter as cellCenter4, currentLevel } from './game.mjs';
function drawIncoming({ graphics, palette }, count, state, { boardWidth }, t) {
  const { board, incoming } = state;
  const next = incoming[0];
  count.visible = next !== void 0;
  if (next === void 0) return;
  const progress = 1 - (next.landsAt - t) / Math.max(1, currentLevel(state).garbageDelay);
  const pushed = { topRowSmall: !board.topRowSmall, rows: [] };
  next.cells.forEach((color, col) => {
    const { x } = cellCenter4(pushed, { row: 0, col });
    graphics.poly(arcPoints({ x, y: -BUBBLE_SIZE }, BUBBLE_SIZE, 0, Math.PI), false).stroke({
      width: 0.25,
      color: palette.bubbles[color] ?? palette.aim,
      alpha: Math.min(1, Math.max(0.3, progress))
    });
  });
  count.text = String(incoming.length);
  count.position.set(boardWidth / 2, -TOP / 2 - 0.2);
}

// src/side.ts
import { canHold } from './game.mjs';
function drawHold(draw, state) {
  const left = -(SIDE + GAP);
  const alpha = canHold(state) ? 1 : 0.3;
  draw.graphics.roundRect(left, 0, SIDE, SIDE, 0.5).stroke({ width: 0.1, color: draw.palette.line, alpha });
  if (state.hold !== null) {
    dealtBubble(draw, { x: left + SIDE / 2, y: SIDE / 2 }, state.hold, alpha, 1.2);
  }
}
var METER = { width: 1.4, height: 10 };
function drawRainbowMeter(draw, { settings, rainbow }) {
  if (!settings.rainbow) return;
  const { graphics, palette } = draw;
  const left = -(SIDE + GAP) + (SIDE - METER.width) / 2;
  const top = SIDE + GAP;
  const filled = METER.height * rainbow / settings.rainbow.full;
  const full = rainbow >= settings.rainbow.full;
  const stripe = METER.height / palette.bubbles.length;
  palette.bubbles.forEach((color, index) => {
    const from = Math.max(top + index * stripe, top + METER.height - filled);
    const to = top + (index + 1) * stripe;
    if (to <= from) return;
    graphics.setFillStyle({ color, alpha: full ? 1 : 0.5 }).rect(left, from, METER.width, to - from).fill();
  });
  graphics.roundRect(left, top, METER.width, METER.height, 0.3).stroke({ width: 0.1, color: palette.line });
}
function drawQueue(draw, state, { boardWidth }) {
  const left = boardWidth + GAP;
  const { previewSize, rules } = state.settings;
  const { graphics, palette } = draw;
  const { bagBurning } = state;
  graphics.roundRect(left, 0, SIDE, previewSize * 2.6 + 0.6, 0.5).stroke(
    bagBurning !== null ? { width: 0.25, color: palette.bubbles[bagBurning] ?? palette.burning } : { width: 0.1, color: palette.line }
  );
  state.queue.slice(0, previewSize).forEach((queued, index) => {
    dealtBubble(draw, { x: left + SIDE / 2, y: 1.6 + index * 2.6 }, queued, 1, 1.1);
    if (index > 0 && (state.queue.length - index) % rules.bagSize === 0) {
      const y = 0.3 + index * 2.6;
      graphics.moveTo(left + 0.5, y).lineTo(left + SIDE - 0.5, y).stroke({ width: 0.12, color: palette.text, alpha: 0.5 });
    }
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
  // Pixi's code, before a board needs it
  static async preload() {
    await import("pixi.js");
  }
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
    drawRainbowMeter(this.draw, state);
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
