// src/aim.ts
var STRAIGHT_UP = 9e4;
function angleAt(aim, rules, handling, t) {
  const direction = Number(aim.left) - Number(aim.right);
  const speed = aim.toggle ? handling.toggleAimSpeed : handling.aimSpeed;
  const angle = aim.angle + direction * speed * (t - aim.since);
  return Math.min(rules.maxAngle * 1e3, Math.max(rules.minAngle * 1e3, angle));
}
function settleAim(aim, rules, handling, t) {
  aim.angle = angleAt(aim, rules, handling, t);
  aim.since = t;
}
function sinCos(x) {
  let sinTerm = x;
  let cosTerm = 1;
  let sin = sinTerm;
  let cos = cosTerm;
  for (let n = 1; n <= 9; n++) {
    sinTerm *= -x * x / (2 * n * (2 * n + 1));
    cosTerm *= -x * x / ((2 * n - 1) * (2 * n));
    sin += sinTerm;
    cos += cosTerm;
  }
  return { sin, cos };
}
function shotDirection(angle) {
  const fromUp = (angle - STRAIGHT_UP) / 1e3 * Math.PI / 180;
  const { sin, cos } = sinCos(fromUp);
  return { x: -sin, y: -cos };
}

// src/board.ts
var RAINBOW = -1;
var ROW_HEIGHT = Math.sqrt(3);
function totalRows(rules) {
  return rules.rows + rules.deathRows;
}
function isSmallRow(board, row) {
  return board.topRowSmall !== (row % 2 === 1);
}
function rowLength(rules, small) {
  return small ? rules.columns - 1 : rules.columns;
}
function emptyBoard(rules) {
  const board = { topRowSmall: false, rows: [] };
  for (let row = 0; row < totalRows(rules); row++) {
    board.rows.push(Array.from({ length: rowLength(rules, isSmallRow(board, row)) }, () => null));
  }
  return board;
}
function cellCenter(board, { row, col }) {
  return { x: 2 * col + (isSmallRow(board, row) ? 2 : 1), y: 1 + row * ROW_HEIGHT };
}
function cellAt(board, { row, col }) {
  return board.rows[row]?.[col] ?? null;
}
function setCell(board, { row, col }, cell) {
  const cells = board.rows[row];
  if (cells === void 0 || col < 0 || col >= cells.length) {
    throw new RangeError(`No cell at row ${row}, column ${col}`);
  }
  cells[col] = cell;
}
function verticalNeighborColumns(col, small) {
  return small ? [col, col + 1] : [col - 1, col];
}
function neighbors(board, cell) {
  const result = [];
  const add = (row, col) => {
    const cells = board.rows[row];
    if (cells !== void 0 && col >= 0 && col < cells.length) result.push({ row, col });
  };
  add(cell.row, cell.col - 1);
  add(cell.row, cell.col + 1);
  for (const col of verticalNeighborColumns(cell.col, isSmallRow(board, cell.row))) {
    add(cell.row - 1, col);
    add(cell.row + 1, col);
  }
  return result;
}
function connectedCells(board, starts, matches) {
  const seen = /* @__PURE__ */ new Set();
  const found = [];
  const stack = starts.filter((start) => matches(cellAt(board, start)));
  while (stack.length > 0) {
    const cell = stack.pop();
    if (cell === void 0) break;
    const key = `${cell.row},${cell.col}`;
    if (seen.has(key)) continue;
    seen.add(key);
    found.push(cell);
    for (const next of neighbors(board, cell)) {
      if (matches(cellAt(board, next))) stack.push(next);
    }
  }
  return found;
}
function clearedCells(board, target, color, clearSize) {
  const groupOf = (of) => connectedCells(board, [target], (cell) => cell === of || cell === RAINBOW);
  const colors = color === RAINBOW ? new Set(
    groupOf(RAINBOW).flatMap((cell) => neighbors(board, cell).map((next) => cellAt(board, next))).filter((cell) => cell !== null && cell !== RAINBOW)
  ) : [color];
  const cleared = /* @__PURE__ */ new Map();
  for (const of of colors) {
    const group = groupOf(of);
    if (group.length < clearSize) continue;
    for (const cell of group) cleared.set(`${cell.row},${cell.col}`, cell);
  }
  return [...cleared.values()];
}
function allCells(board) {
  return board.rows.flatMap((cells, row) => cells.map((_, col) => ({ row, col })));
}
function floatingCells(board) {
  const topRow = (board.rows[0] ?? []).map((_, col) => ({ row: 0, col }));
  const anchored = new Set(
    connectedCells(board, topRow, (cell) => cell !== null).map(({ row, col }) => `${row},${col}`)
  );
  return allCells(board).filter(
    (cell) => cellAt(board, cell) !== null && !anchored.has(`${cell.row},${cell.col}`)
  );
}
function isBoardEmpty(board) {
  return board.rows.every((cells) => cells.every((cell) => cell === null));
}
function reachesDeathRows(board, rules) {
  return board.rows.slice(rules.rows).some((cells) => cells.some((cell) => cell !== null));
}
function pushRow(board, cells) {
  const small = !board.topRowSmall;
  const expected = board.rows[1]?.length;
  if (expected !== void 0 && cells.length !== expected) {
    throw new RangeError(`A ${small ? "small" : "full"} row has ${expected} cells`);
  }
  board.rows.unshift([...cells]);
  board.rows.pop();
  board.topRowSmall = small;
}

// src/settings.ts
var MESSINESS = ["copyClean", "clean", "regular", "bad", "worst", "v1"];
var DEFAULT_MESSINESS = {
  copyClean: { colors: 4, pairs: 3 },
  clean: { colors: 4, pairs: 3 },
  regular: { colors: 5, pairs: 1 },
  bad: { colors: 5, pairs: 0 },
  worst: { colors: 7, pairs: 0 },
  v1: { colors: 7, pairs: 1 }
};
var FLOATING = ["stay", "drop", "count"];
var DEFAULT_ATTACK = {
  byExtraBubbles: [
    { flat: 0, perCombo: 0, perHalfCombo: 1 },
    { flat: 2, perCombo: 1, perHalfCombo: 1 },
    { flat: 2, perCombo: 1, perHalfCombo: 0 }
  ],
  perfectClear: 7,
  burningClear: 200
};
var DEFAULT_SCORE = {
  byExtraBubbles: [
    { flat: 30, perCombo: 10, perHalfCombo: 0 },
    { flat: 100, perCombo: 20, perHalfCombo: 0 },
    { flat: 250, perCombo: 30, perHalfCombo: 0 }
  ],
  perfectClear: 1e3,
  burningClear: 200,
  perBubble: 10,
  perDropped: 20,
  bounceClear: 50
};
var LEVEL_BY = ["time", "cleared"];
var FIRST_LEVEL = {
  from: 0,
  messiness: "v1",
  garbageDelay: 1e3,
  pushEvery: null,
  pushRows: 1,
  aimLine: 100,
  landing: 100,
  scoreMultiplier: 100
};
var MOD_IDS = [
  "noLanding",
  "noAimLine",
  "messy",
  "easy",
  "rush",
  "pressure",
  "noHold",
  "shortQueue"
];
var MOD_CONFLICTS = [["messy", "easy"]];
var NO_MODS = {
  noLanding: null,
  noAimLine: null,
  messy: null,
  easy: null,
  rush: null,
  pressure: null,
  noHold: null,
  shortQueue: null
};
var DEFAULT_MODS = {
  noLanding: { multiplier: 106 },
  noAimLine: { multiplier: 112 },
  messy: { multiplier: 115, messiness: "worst" },
  easy: { multiplier: 60, messiness: "clean" },
  rush: { multiplier: 110, garbageDelay: 500 },
  pressure: { multiplier: 120, pushEvery: 1e4, pushRows: 1 },
  noHold: { multiplier: 108 },
  shortQueue: { multiplier: 105, previewSize: 1 }
};
var DEFAULT_RAINBOW = {
  full: 200,
  byExtraBubbles: [10, 20, 30, 40],
  byCombo: [0, 10, 20, 30, 30, 50],
  perMiss: 5,
  fromRainbow: 100,
  start: 0,
  carried: 0
};
var HOLD = ["off", "once", "infinite"];
var DEFAULT_RULES = {
  columns: 8,
  rows: 15,
  deathRows: 3,
  colors: 7,
  minAngle: 12,
  maxAngle: 168,
  flightHitbox: 0.35,
  bagSize: 10,
  clearSize: 3
};
var ONLY_V1 = { copyClean: 0, clean: 0, regular: 0, bad: 0, worst: 0, v1: 100 };
var SPRINT_SETTINGS = {
  rules: DEFAULT_RULES,
  previewSize: 5,
  floating: "count",
  prefillRows: 7,
  prefillMessiness: ONLY_V1,
  refillRows: 2,
  messiness: DEFAULT_MESSINESS,
  attack: DEFAULT_ATTACK,
  maxGarbageAtOnce: 3,
  perfectClearRows: 0,
  clearTarget: 100,
  timeLimit: null,
  score: null,
  hold: "once",
  aimLength: 50,
  landingBubble: 0,
  burning: { perBag: 1, everyBags: 1, fromBag: 1 },
  rainbow: DEFAULT_RAINBOW,
  levelBy: "time",
  levels: [FIRST_LEVEL],
  mods: NO_MODS,
  headStarts: []
};
var VERSUS_SETTINGS = {
  ...SPRINT_SETTINGS,
  floating: "drop",
  prefillMessiness: { copyClean: 60, clean: 10, regular: 10, bad: 10, worst: 10, v1: 0 },
  refillRows: 0,
  perfectClearRows: 1,
  clearTarget: null
};
var DEFAULT_HANDLING = {
  aimSpeed: 60,
  toggleAimSpeed: 1
};

// src/rng.ts
var MAX_SEED = 4294967295;
function seedStreams(seed) {
  return { bubbles: { state: seed >>> 0 }, garbage: { state: (seed ^ 2654435769) >>> 0 } };
}
function nextUint32(rng) {
  const a = rng.state + 1831565813 | 0;
  rng.state = a >>> 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return (t ^ t >>> 14) >>> 0;
}
function randomInt(rng, max) {
  return Math.floor(nextUint32(rng) / 4294967296 * max);
}
function takeRandom(rng, items) {
  const [item] = items.splice(randomInt(rng, items.length), 1);
  if (item === void 0) throw new RangeError("No items to take from");
  return item;
}

// src/garbage.ts
function rowBelowFromBoard(board, row) {
  const cells = board.rows[row] ?? [];
  const group = cells.map(() => -1);
  const size = cells.map(() => 0);
  cells.forEach((color, col) => {
    if (color === null || group[col] !== -1) return;
    const members = connectedCells(board, [{ row, col }], (cell) => cell === color);
    for (const member of members) {
      if (member.row !== row) continue;
      group[member.col] = col;
      size[member.col] = members.length;
    }
  });
  return { cells, small: isSmallRow(board, row), group, size };
}
function rowBelowFromGarbage(garbage, columns) {
  const group = garbage.cells.map((_, col) => col);
  garbage.cells.forEach((color, col) => {
    if (garbage.cells[col - 1] === color) group[col] = group[col - 1] ?? col;
  });
  return {
    cells: garbage.cells,
    small: garbage.cells.length < columns,
    group,
    size: garbage.groupSizes
  };
}
function generateGarbageRow(below, messiness, level, colorCount, rng) {
  const small = !below.small;
  const length = small ? below.cells.length - 1 : below.cells.length + 1;
  const { colors, pairs } = level;
  const allColors = Array.from({ length: colorCount }, (_, color) => color);
  if (messiness === "v1") return v1GarbageRow(length, allColors.slice(0, colors), rng);
  const belowColors = allColors.filter((color) => below.cells.includes(color));
  const pool = messiness === "copyClean" && belowColors.length > 0 ? belowColors : [...allColors];
  const drawn = [];
  while (drawn.length < colors && pool.length > 0) drawn.push(takeRandom(rng, pool));
  const chosen = drawn.toSorted((a, b) => a - b);
  let palette = [...chosen];
  const cells = Array.from({ length }, () => null);
  const group = Array.from({ length }, () => -1);
  const belowGroup = [...below.group];
  const sizes = /* @__PURE__ */ new Map();
  belowGroup.forEach((id, col) => sizes.set(id, below.size[col] ?? 0));
  let nextGroup = Math.max(-1, ...belowGroup) + 1;
  const touchedGroups = (col, color) => {
    const touched = /* @__PURE__ */ new Set();
    for (const side of [col - 1, col + 1]) {
      if (cells[side] === color) touched.add(group[side] ?? -1);
    }
    for (const under of verticalNeighborColumns(col, small)) {
      if (below.cells[under] === color) touched.add(belowGroup[under] ?? -1);
    }
    return touched;
  };
  const groupSize = (col, color) => 1 + [...touchedGroups(col, color)].reduce((sum, id) => sum + (sizes.get(id) ?? 0), 0);
  const pick = (col, wanted) => {
    for (const candidates of [palette, chosen, allColors]) {
      const fitting = candidates.filter((color) => groupSize(col, color) === wanted);
      if (fitting.length > 0) return takeRandom(rng, fitting);
    }
    return null;
  };
  const positions = Array.from({ length }, (_, col) => col);
  for (let placed = 0; placed < length; placed++) {
    const col = takeRandom(rng, positions);
    const wantsPair = placed >= length - pairs;
    const color = (wantsPair ? pick(col, 2) : null) ?? pick(col, 1) ?? smallestGroupColor(allColors, (option) => groupSize(col, option));
    const touched = touchedGroups(col, color);
    const size = groupSize(col, color);
    const id = nextGroup++;
    cells[col] = color;
    group[col] = id;
    for (const ids of [group, belowGroup]) {
      ids.forEach((old, i) => {
        if (touched.has(old)) ids[i] = id;
      });
    }
    sizes.set(id, size);
    palette = palette.filter((option) => option !== color);
    if (palette.length === 0) palette = [...chosen];
  }
  return {
    cells: cells.map((cell) => cell ?? 0),
    groupSizes: group.map((id) => sizes.get(id) ?? 1)
  };
}
function v1GarbageRow(length, colors, rng) {
  const others = [...colors];
  const pairColor = takeRandom(rng, others);
  const pairAt = randomInt(rng, length - 1);
  const cells = Array.from(
    { length },
    (_, col) => col === pairAt || col === pairAt + 1 ? pairColor : others[randomInt(rng, others.length)] ?? 0
  );
  return { cells, groupSizes: runLengths(cells) };
}
function runLengths(cells) {
  const sizes = [];
  let start = 0;
  cells.forEach((color, col) => {
    if (cells[col + 1] === color) return;
    sizes.push(...Array.from({ length: col - start + 1 }, () => col - start + 1));
    start = col + 1;
  });
  return sizes;
}
function smallestGroupColor(colors, sizeOf) {
  return colors.reduce((best, color) => sizeOf(color) < sizeOf(best) ? color : best);
}
function prefillBoard(board, settings, rng) {
  const rows = Math.min(settings.prefillRows, board.rows.length - 1);
  for (let row = rows - 1; row >= 0; row--) {
    const below = rowBelowFromBoard(board, row + 1);
    const messiness = weightedMessiness(settings.prefillMessiness, rng);
    board.rows[row] = generateGarbageRow(
      below,
      messiness,
      settings.messiness[messiness],
      settings.rules.colors,
      rng
    ).cells;
  }
}
function weightedMessiness(weights, rng) {
  let roll = randomInt(
    rng,
    MESSINESS.reduce((total, level) => total + weights[level], 0)
  );
  for (const level of MESSINESS) {
    roll -= weights[level];
    if (roll < 0) return level;
  }
  throw new Error("The messiness weights add up to nothing");
}

// src/shot.ts
function dot(a, b) {
  return a.x * b.x + a.y * b.y;
}
function timeToTouch(from, direction, center, reach) {
  const offset = { x: from.x - center.x, y: from.y - center.y };
  const c = dot(offset, offset) - reach * reach;
  if (c <= 0) return 0;
  const b = dot(offset, direction);
  const discriminant = b * b - dot(direction, direction) * c;
  if (discriminant < 0) return Infinity;
  const t = (-b - Math.sqrt(discriminant)) / dot(direction, direction);
  return t >= 0 ? t : Infinity;
}
function traceShot(board, rules, angle) {
  const hitbox = rules.flightHitbox;
  const leftWall = hitbox;
  const rightWall = 2 * rules.columns - hitbox;
  const ceiling = hitbox;
  const contact = 1 + hitbox;
  const bubbles = allCells(board).filter((cell) => cellAt(board, cell) !== null).map((cell) => cellCenter(board, cell));
  const direction = shotDirection(angle);
  let position = { x: rules.columns, y: board.rows.length * ROW_HEIGHT - 1 };
  const points = [position];
  let bounces = 0;
  for (; ; ) {
    const from = position;
    const toBubble = Math.min(
      ...bubbles.map((center) => timeToTouch(from, direction, center, contact))
    );
    const toCeiling = (from.y - ceiling) / -direction.y;
    const toWall = direction.x > 0 ? (rightWall - from.x) / direction.x : direction.x < 0 ? (leftWall - from.x) / direction.x : Infinity;
    const travel = Math.min(toBubble, toCeiling, toWall);
    position = { x: from.x + direction.x * travel, y: from.y + direction.y * travel };
    points.push(position);
    if (travel === toBubble || travel === toCeiling) break;
    direction.x = -direction.x;
    bounces++;
  }
  return { points, bounces, target: snapToCell(board, position) };
}
function snapToCell(board, point) {
  let best = null;
  let bestDistance = Infinity;
  for (const cell of allCells(board)) {
    if (cellAt(board, cell) !== null) continue;
    const attached = cell.row === 0 || neighbors(board, cell).some((next) => cellAt(board, next) !== null);
    if (!attached) continue;
    const center = cellCenter(board, cell);
    const offset = { x: center.x - point.x, y: center.y - point.y };
    const distance = dot(offset, offset);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = cell;
    }
  }
  if (best === null) throw new RangeError("The board has no free cell");
  return best;
}

// src/game.ts
var GAME_OUTCOMES = ["won", "lost"];
function createGame(settings, handling, seed, rainbow = settings.rainbow?.start ?? 0) {
  const state = {
    settings,
    handling,
    t: 0,
    status: "playing",
    endedAt: null,
    board: emptyBoard(settings.rules),
    current: { color: 0, burning: false },
    hold: null,
    held: false,
    queue: [],
    bags: 0,
    bagBurning: null,
    rng: seedStreams(seed),
    aim: { angle: STRAIGHT_UP, since: 0, left: false, right: false, toggle: false },
    incoming: [],
    combo: 0,
    rainbow,
    level: 0,
    levelFrom: 0,
    pushFrom: 0,
    stats: {
      shots: 0,
      cleared: 0,
      dropped: 0,
      wallBounceClears: 0,
      perfectClears: 0,
      maxCombo: 0,
      attack: 0,
      garbageReceived: 0,
      score: 0,
      level: 1
    }
  };
  prefillBoard(state.board, settings, state.rng.garbage);
  takeNextBubble(state);
  return state;
}
function step(state, input) {
  const { state: next, events } = advance(state, input.t);
  if (next.status !== "playing") return { state: next, events };
  settleAim(next.aim, next.settings.rules, next.handling, input.t);
  switch (input.type) {
    case "press":
    case "release":
      next.aim[input.control] = input.type === "press";
      break;
    case "center":
      next.aim.angle = STRAIGHT_UP;
      break;
    case "mirror":
      next.aim.angle = 2 * STRAIGHT_UP - next.aim.angle;
      break;
    case "hold":
      if (!canHold(next)) break;
      swapHold(next);
      events.push({ type: "hold" });
      break;
    case "shoot":
      shoot(next, events);
      break;
    case "rainbow":
      if (!canUseRainbow(next)) break;
      next.current = { ...next.current, color: RAINBOW };
      next.rainbow = 0;
      events.push({ type: "rainbow" });
      break;
    case "garbage":
      receiveGarbage(next, input.rows, events);
      break;
  }
  return { state: next, events };
}
function advance(state, t) {
  if (!Number.isInteger(t) || t < state.t) {
    throw new RangeError(`Game time ${t} ms comes before ${state.t} ms`);
  }
  if (state.status !== "playing") return { state, events: [] };
  const next = cloneState(state);
  const events = [];
  for (let due = nextDue(next, t); due !== null; due = nextDue(next, t)) {
    next.t = due.at;
    happen(next, due, events);
    if (next.status !== "playing") break;
  }
  next.t = t;
  return { state: next, events };
}
function currentLevel({ settings, level }) {
  const current = settings.levels[level];
  if (!current) throw new RangeError(`These settings have no level ${level + 1}`);
  return current;
}
function timeLeft({ settings, endedAt }, t) {
  if (settings.timeLimit === null) return null;
  return Math.max(0, settings.timeLimit - (endedAt ?? t));
}
function aimGuideAt(state, t) {
  const level = currentLevel(state);
  const next = state.settings.levels[state.level + 1] ?? level;
  const span = next.from - level.from;
  const progress = state.settings.levelBy === "time" && span > 0 ? Math.min(1, Math.max(0, (t - level.from) / span)) : 0;
  const mix = (from, to) => (from + (to - from) * progress) / 100;
  return { line: mix(level.aimLine, next.aimLine), landing: mix(level.landing, next.landing) };
}
function bubblesLeft({ settings, stats }) {
  if (settings.clearTarget === null) return null;
  const counted = stats.cleared + (settings.floating === "count" ? stats.dropped : 0);
  return Math.max(0, settings.clearTarget - counted);
}
function canUseRainbow({ settings, rainbow, current }) {
  return settings.rainbow !== null && rainbow >= settings.rainbow.full && current.color !== RAINBOW;
}
function previewShot(state, t) {
  const angle = angleAt(state.aim, state.settings.rules, state.handling, t);
  return traceShot(state.board, state.settings.rules, angle);
}
function cloneState(state) {
  return {
    ...state,
    board: { topRowSmall: state.board.topRowSmall, rows: state.board.rows.map((row) => [...row]) },
    queue: [...state.queue],
    rng: { bubbles: { ...state.rng.bubbles }, garbage: { ...state.rng.garbage } },
    aim: { ...state.aim },
    incoming: state.incoming.map((row) => ({
      ...row,
      cells: [...row.cells],
      groupSizes: [...row.groupSizes]
    })),
    stats: { ...state.stats }
  };
}
function takeNextBubble(state) {
  const { previewSize, rules } = state.settings;
  while (state.queue.length <= previewSize) dealBag(state);
  const next = state.queue.shift();
  if (next === void 0) return;
  state.current = next;
  const left = state.queue.length % rules.bagSize;
  if (left === rules.bagSize - 1) {
    const bag = [next, ...state.queue.slice(0, left)];
    state.bagBurning = bag.find(({ burning }) => burning)?.color ?? null;
  }
}
function dealBag(state) {
  const { rules, burning } = state.settings;
  const { colors, bagSize } = rules;
  const bag = [];
  let left = [];
  for (let dealt = 0; dealt < bagSize; dealt++) {
    if (left.length === 0) left = Array.from({ length: colors }, (_, color) => color);
    bag.push(takeRandom(state.rng.bubbles, left));
  }
  const burns = /* @__PURE__ */ new Set();
  const sinceFirst = state.bags + 1 - burning.fromBag;
  if (burning.perBag > 0 && sinceFirst >= 0 && sinceFirst % burning.everyBags === 0) {
    const places = bag.map((_, place) => place);
    for (let lit = 0; lit < Math.min(burning.perBag, bagSize); lit++) {
      burns.add(takeRandom(state.rng.bubbles, places));
    }
  }
  state.queue.push(...bag.map((color, place) => ({ color, burning: burns.has(place) })));
  state.bags++;
}
function canHold({ settings, held, current }) {
  if (settings.hold === "off" || current.color === RAINBOW) return false;
  return settings.hold === "infinite" || !held;
}
function swapHold(state) {
  const held = state.hold;
  state.held = true;
  state.hold = state.current;
  if (held === null) takeNextBubble(state);
  else state.current = held;
}
function removeBubbles(board, cells) {
  return cells.map((cell) => {
    const color = cellAt(board, cell) ?? 0;
    setCell(board, cell, null);
    return { ...cell, color };
  });
}
function nextPushAt(state) {
  const { pushEvery } = currentLevel(state);
  if (pushEvery === null || pushEvery < 1) return null;
  return Math.max(state.pushFrom + pushEvery, state.levelFrom);
}
function nextDue(state, t) {
  const { timeLimit, levelBy, levels } = state.settings;
  const times = [
    ["limit", timeLimit],
    ["landing", state.incoming[0]?.landsAt],
    ["level", levelBy === "time" ? levels[state.level + 1]?.from : void 0],
    ["push", nextPushAt(state)]
  ];
  let due = null;
  for (const [what, at] of times) {
    if (at === null || at === void 0 || at > t) continue;
    if (due === null || at < due.at) due = { at, what };
  }
  return due;
}
function happen(state, { at, what }, events) {
  switch (what) {
    case "limit":
      end(state, "won", at, events);
      break;
    case "landing":
      landRow(state, events);
      break;
    case "level":
      levelUp(state, at);
      break;
    case "push":
      state.pushFrom = at;
      queueGarbage(state, currentLevel(state).pushRows, events);
      break;
  }
}
function levelUp(state, at) {
  if (currentLevel(state).pushEvery === null) state.pushFrom = at;
  state.level++;
  state.levelFrom = at;
  state.stats.level = Math.max(state.stats.level, state.level + 1);
}
function attackFor(table, extra, combo, perfect) {
  const { byExtraBubbles: rules, perfectClear } = table;
  const rule = rules[Math.min(extra, rules.length - 1)];
  const rows = rule ? rule.flat + rule.perCombo * combo + rule.perHalfCombo * Math.floor(combo / 2) : 0;
  return perfect ? rows + perfectClear : rows;
}
function pointsFor(table, clear, combo, multiplier) {
  const { extra, cleared, dropped, bounced, perfect } = clear;
  const base = attackFor(table, extra, combo, perfect) + table.perBubble * cleared + table.perDropped * dropped + (bounced ? table.bounceClear : 0);
  return Math.floor(base * multiplier / 1e4);
}
function end(state, status, at, events) {
  state.status = status;
  state.endedAt = at;
  events.push({ type: "ended", status });
}
function shoot(state, events) {
  const { settings, board, stats } = state;
  const { rules } = settings;
  const path = traceShot(board, rules, state.aim.angle);
  const { color, burning } = state.current;
  setCell(board, path.target, color);
  events.push({
    type: "shot",
    color,
    burning,
    path: path.points,
    target: path.target,
    bounces: path.bounces
  });
  stats.shots++;
  const cleared = removeBubbles(board, clearedCells(board, path.target, color, rules.clearSize));
  const dropped = cleared.length > 0 && settings.floating !== "stay" ? removeBubbles(board, floatingCells(board)) : [];
  const burned = burning && path.bounces > 0 && cleared.length > 0;
  if (cleared.length > 0) events.push({ type: "cleared", bubbles: cleared, burned });
  if (dropped.length > 0) events.push({ type: "dropped", bubbles: dropped });
  stats.cleared += cleared.length;
  stats.dropped += dropped.length;
  if (cleared.length > 0) {
    const perfect = isBoardEmpty(board);
    const extra = cleared.length - rules.clearSize;
    const attack = Math.floor(
      attackFor(settings.attack, extra, state.combo, perfect) * (burned ? settings.attack.burningClear : 100) / 100
    );
    if (settings.score) {
      const clear = {
        extra,
        cleared: cleared.length,
        dropped: dropped.length,
        bounced: path.bounces > 0,
        perfect
      };
      stats.score += pointsFor(
        settings.score,
        clear,
        state.combo,
        currentLevel(state).scoreMultiplier * (burned ? settings.score.burningClear : 100)
      );
    }
    state.combo++;
    stats.maxCombo = Math.max(stats.maxCombo, state.combo);
    if (settings.rainbow) {
      const { byExtraBubbles, byCombo, fromRainbow } = settings.rainbow;
      const gain = upTo(byExtraBubbles, extra) + upTo(byCombo, state.combo);
      fillRainbow(state, color === RAINBOW ? Math.floor(gain * fromRainbow / 100) : gain);
    }
    if (path.bounces > 0) stats.wallBounceClears++;
    if (perfect) stats.perfectClears++;
    stats.attack += attack;
    const cancelled = Math.min(attack, state.incoming.length);
    state.incoming.splice(state.incoming.length - cancelled, cancelled);
    if (attack > cancelled) events.push({ type: "attack", rows: attack - cancelled });
    if (bubblesLeft(state) === 0) {
      end(state, "won", state.t, events);
      return;
    }
    if (perfect && settings.perfectClearRows > 0) {
      queueGarbage(state, settings.perfectClearRows, events);
    }
    if (settings.levelBy === "cleared") {
      const counted = stats.cleared + stats.dropped;
      while ((settings.levels[state.level + 1]?.from ?? Infinity) <= counted) {
        levelUp(state, state.t);
      }
    }
  } else {
    state.combo = 0;
    fillRainbow(state, settings.rainbow?.perMiss ?? 0);
    if (path.target.row >= rules.rows) {
      end(state, "lost", state.t, events);
      return;
    }
  }
  refill(state, events);
  state.held = false;
  takeNextBubble(state);
}
function upTo(list, index) {
  return list[Math.min(index, list.length - 1)] ?? 0;
}
function fillRainbow(state, tenths) {
  const full = state.settings.rainbow?.full ?? 0;
  state.rainbow = Math.min(full, state.rainbow + tenths);
}
function refill(state, events) {
  const { refillRows } = state.settings;
  const firstGap = state.board.rows.slice(0, refillRows).findIndex((cells) => cells.some((cell) => cell === null));
  if (firstGap === -1) return;
  const missing = refillRows - firstGap - state.incoming.length;
  if (missing > 0) queueGarbage(state, missing, events);
}
function receiveGarbage(state, rows, events) {
  if (!Number.isInteger(rows) || rows < 1) {
    throw new RangeError(`Garbage comes in whole rows, not ${rows}`);
  }
  state.stats.garbageReceived += rows;
  queueGarbage(state, rows, events);
}
function nextLanding(state) {
  const { maxGarbageAtOnce } = state.settings;
  const { garbageDelay } = currentLevel(state);
  const last = state.incoming.at(-1);
  if (last === void 0) return state.t + garbageDelay;
  const sharing = state.incoming.filter((row) => row.landsAt === last.landsAt).length;
  return sharing < maxGarbageAtOnce ? last.landsAt : last.landsAt + garbageDelay;
}
function landRow(state, events) {
  const row = state.incoming.shift();
  if (row === void 0) return;
  pushRow(state.board, row.cells);
  events.push({ type: "garbageLanded", at: row.landsAt });
  if (reachesDeathRows(state.board, state.settings.rules)) end(state, "lost", row.landsAt, events);
}
function queueGarbage(state, rows, events) {
  const { messiness } = currentLevel(state);
  for (let added = 0; added < rows; added++) {
    const last = state.incoming.at(-1);
    const below = last ? rowBelowFromGarbage(last, state.settings.rules.columns) : rowBelowFromBoard(state.board, 0);
    state.incoming.push({
      ...generateGarbageRow(
        below,
        messiness,
        state.settings.messiness[messiness],
        state.settings.rules.colors,
        state.rng.garbage
      ),
      landsAt: nextLanding(state)
    });
  }
  events.push({ type: "garbageQueued", rows });
}

// src/replay.ts
var GAME_RULES_VERSION = 3;
function checkRulesVersion({ rulesVersion }) {
  if (rulesVersion !== GAME_RULES_VERSION) {
    throw new RangeError(
      `This replay needs rules version ${rulesVersion}, not ${GAME_RULES_VERSION}`
    );
  }
}

// src/match.ts
function createMatch(settings, handlings, seed, rainbows) {
  if (handlings.length < 2) throw new RangeError("A match needs at least two players");
  return {
    t: 0,
    boards: handlings.map(
      (handling, seat) => createGame(settings, handling, seed, rainbows?.[seat])
    )
  };
}
function nextRoundRainbow(settings, meter) {
  if (!settings.rainbow) return 0;
  const { full, start, carried } = settings.rainbow;
  return Math.min(full, start + Math.floor(meter * carried / 100));
}
function decidedAt(boards) {
  const ends = boards.map((board) => board.endedAt).filter((endedAt) => endedAt !== null).toSorted((a, b) => a - b);
  const knockout = ends[boards.length - 2] ?? null;
  const won = boards.filter((board) => board.status === "won").map((board) => board.endedAt ?? 0);
  return won.length > 0 ? Math.min(...won, knockout ?? Infinity) : knockout;
}
function bestOf(boards, seats) {
  const points = seats.map((seat) => boards[seat]?.stats.score ?? 0);
  const best = Math.max(...points);
  const top = seats.filter((_, i) => points[i] === best);
  return top.length === 1 ? top[0] ?? null : null;
}
function matchResult({ boards }) {
  const endedAt = decidedAt(boards);
  if (endedAt === null) return null;
  const won = boards.flatMap(
    (board, seat) => board.status === "won" && board.endedAt === endedAt ? [seat] : []
  );
  if (won.length > 0) return { winner: bestOf(boards, won), endedAt };
  const winner = boards.findIndex((board) => (board.endedAt ?? Infinity) > endedAt);
  return { winner: winner === -1 ? null : winner, endedAt };
}
function advanceMatch(match, t) {
  if (matchResult(match) !== null) return { state: match, events: match.boards.map(() => []) };
  const results = match.boards.map((board) => advance(board, t));
  const end2 = decidedAt(results.map((result) => result.state));
  if (end2 !== null && end2 < t) return advanceMatch(match, end2);
  return {
    state: { t, boards: results.map((result) => result.state) },
    events: results.map((result) => result.events)
  };
}
function stepMatch(match, input) {
  const { state, events } = playMatchInput(match, input);
  return { state, events };
}
function playMatchInput(match, { seat, input }) {
  const advanced = advanceMatch(match, input.t);
  const applied = match.boards.map(() => []);
  const shooter = advanced.state.boards[seat];
  if (shooter === void 0) throw new RangeError(`There is no seat ${seat}`);
  if (matchResult(advanced.state) !== null) return { ...advanced, applied };
  const boards = [...advanced.state.boards];
  const { events } = advanced;
  const played = step(shooter, input);
  boards[seat] = played.state;
  events[seat]?.push(...played.events);
  applied[seat]?.push(input);
  for (const event of played.events) {
    if (event.type !== "attack") continue;
    boards.forEach((target, i) => {
      if (i === seat || target.status !== "playing") return;
      const garbage = { t: input.t, type: "garbage", rows: event.rows };
      const hit = step(target, garbage);
      boards[i] = hit.state;
      events[i]?.push(...hit.events);
      applied[i]?.push(garbage);
    });
  }
  return { state: { t: input.t, boards }, events, applied };
}
function boardReplays(replay) {
  checkRulesVersion(replay);
  let match = createMatch(replay.settings, replay.handlings, replay.seed, replay.rainbows);
  const applied = replay.handlings.map(() => []);
  for (const input of replay.inputs) {
    const played = playMatchInput(match, input);
    match = played.state;
    played.applied.forEach((inputs, seat) => applied[seat]?.push(...inputs));
  }
  const duration = matchResult(match)?.endedAt ?? replay.duration;
  const { rulesVersion, settings, seed } = replay;
  return replay.handlings.map((handling, seat) => ({
    rulesVersion,
    settings,
    handling,
    seed,
    inputs: applied[seat] ?? [],
    duration,
    rainbow: replay.rainbows?.[seat]
  }));
}
function createTimeline(match) {
  return { inputs: [], states: [match] };
}
function comesAfter(a, b) {
  return (a.input.t - b.input.t || a.seat - b.seat) > 0;
}
function orderIndex(inputs, input) {
  let at = inputs.length;
  while (at > 0 && comesAfter(inputs[at - 1], input)) at--;
  return at;
}
function insertInOrder(inputs, input) {
  return inputs.toSpliced(orderIndex(inputs, input), 0, input);
}
function replayFrom(timeline, inputs, from) {
  const states = timeline.states.slice(0, from + 1);
  let events = [];
  inputs.slice(from).forEach((input, i) => {
    const before = states[from + i];
    if (!before) throw new RangeError(`The timeline has no state before input ${from + i}`);
    const result = stepMatch(i === 0 ? advanceMatch(before, input.input.t).state : before, input);
    states.push(result.state);
    if (i === 0) events = result.events;
  });
  return { timeline: { inputs, states }, events };
}
function insertInput(timeline, input) {
  const at = orderIndex(timeline.inputs, input);
  return replayFrom(timeline, timeline.inputs.toSpliced(at, 0, input), at);
}
function removeInput(timeline, input) {
  const at = timeline.inputs.indexOf(input);
  if (at === -1) return timeline;
  return replayFrom(timeline, timeline.inputs.toSpliced(at, 1), at).timeline;
}
function latestState({ states }) {
  const last = states.at(-1);
  if (!last) throw new RangeError("The timeline has no states");
  return last;
}
function settleTimeline(timeline, t) {
  const at = timeline.inputs.findIndex(({ input }) => input.t >= t);
  const settled = at === -1 ? timeline.inputs.length : at;
  const before = timeline.states[settled];
  if (!before) throw new RangeError(`The timeline has no state before input ${settled}`);
  return {
    inputs: timeline.inputs.slice(settled),
    states: [advanceMatch(before, t).state, ...timeline.states.slice(settled + 1)]
  };
}
function hashMatch({ t, boards }) {
  const text = JSON.stringify([
    t,
    boards.map((board) => [
      board.t,
      board.status,
      board.endedAt,
      board.board.topRowSmall,
      board.board.rows,
      board.current,
      board.hold,
      board.held,
      board.queue,
      board.bags,
      board.rng.bubbles.state,
      board.rng.garbage.state,
      board.aim.angle,
      board.aim.since,
      board.aim.left,
      board.aim.right,
      board.aim.toggle,
      board.incoming.map((row) => [row.landsAt, row.cells]),
      board.combo,
      board.rainbow,
      Object.values(board.stats)
    ])
  ]);
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return hash >>> 0;
}

// src/summary.ts
function twoDecimals(value) {
  return Math.round(value * 100) / 100;
}
function shotsPerSecond(shots, duration) {
  return duration > 0 ? twoDecimals(shots * 1e3 / duration) : 0;
}
function emptyCounts() {
  return { three: 0, four: 0, fiveOrMore: 0 };
}
function emptyShotCounts() {
  return { wallBounces: 0, largestClear: 0, clears: emptyCounts(), bounceClears: emptyCounts() };
}
function countClear(counts, size) {
  if (size >= 5) counts.fiveOrMore++;
  else if (size === 4) counts.four++;
  else if (size === 3) counts.three++;
}
function countShots(counts, events) {
  let bounces = 0;
  for (const event of events) {
    if (event.type === "shot") {
      bounces = event.bounces;
      counts.wallBounces += bounces;
    } else if (event.type === "cleared") {
      const size = event.bubbles.length;
      counts.largestClear = Math.max(counts.largestClear, size);
      countClear(bounces > 0 ? counts.bounceClears : counts.clears, size);
    }
  }
}
function summarize(state, duration, counts) {
  return {
    status: state.status,
    duration,
    stats: {
      ...state.stats,
      shotsPerSecond: shotsPerSecond(state.stats.shots, duration),
      ...counts
    }
  };
}
function summarizeReplay(replay) {
  checkRulesVersion(replay);
  let state = createGame(replay.settings, replay.handling, replay.seed, replay.rainbow);
  const counts = emptyShotCounts();
  for (const input of replay.inputs) {
    const result = step(state, input);
    state = result.state;
    countShots(counts, result.events);
  }
  state = advance(state, Math.max(state.t, replay.duration)).state;
  return summarize(state, state.endedAt ?? replay.duration, counts);
}
function summarizeMatch(replay) {
  checkRulesVersion(replay);
  let match = createMatch(replay.settings, replay.handlings, replay.seed);
  const counts = replay.handlings.map(emptyShotCounts);
  for (const input of replay.inputs) {
    const result = stepMatch(match, input);
    match = result.state;
    result.events.forEach((events, seat) => {
      const seatCounts = counts[seat];
      if (seatCounts) countShots(seatCounts, events);
    });
  }
  const end2 = matchResult(match)?.endedAt ?? replay.duration;
  return match.boards.map(
    (board, seat) => summarize(board, board.endedAt ?? end2, counts[seat] ?? emptyShotCounts())
  );
}
function addCounts(a, b) {
  return {
    three: a.three + b.three,
    four: a.four + b.four,
    fiveOrMore: a.fiveOrMore + b.fiveOrMore
  };
}
function combineStats(games, duration) {
  const total = games.reduce(
    (sum, stats) => ({
      shots: sum.shots + stats.shots,
      cleared: sum.cleared + stats.cleared,
      dropped: sum.dropped + stats.dropped,
      wallBounceClears: sum.wallBounceClears + stats.wallBounceClears,
      perfectClears: sum.perfectClears + stats.perfectClears,
      maxCombo: Math.max(sum.maxCombo, stats.maxCombo),
      attack: sum.attack + stats.attack,
      garbageReceived: sum.garbageReceived + stats.garbageReceived,
      score: sum.score + stats.score,
      level: Math.max(sum.level, stats.level),
      shotsPerSecond: 0,
      wallBounces: sum.wallBounces + stats.wallBounces,
      largestClear: Math.max(sum.largestClear, stats.largestClear),
      clears: addCounts(sum.clears, stats.clears),
      bounceClears: addCounts(sum.bounceClears, stats.bounceClears)
    }),
    {
      shots: 0,
      cleared: 0,
      dropped: 0,
      wallBounceClears: 0,
      perfectClears: 0,
      maxCombo: 0,
      attack: 0,
      garbageReceived: 0,
      score: 0,
      level: 1,
      shotsPerSecond: 0,
      ...emptyShotCounts()
    }
  );
  return { ...total, shotsPerSecond: shotsPerSecond(total.shots, duration) };
}
var AIM_CONTROLS = /* @__PURE__ */ new Set(["left", "right", "toggle"]);
var BUTTONS = /* @__PURE__ */ new Set(["center", "mirror", "shoot", "hold", "rainbow"]);
function isPlayerInput(value) {
  if (typeof value !== "object" || value === null) return false;
  const input = value;
  const { t, type } = input;
  if (typeof t !== "number" || !Number.isInteger(t) || t < 0) return false;
  if (type === "press" || type === "release") {
    return typeof input["control"] === "string" && AIM_CONTROLS.has(input["control"]);
  }
  return typeof type === "string" && BUTTONS.has(type);
}
function parseInputs(value, max) {
  if (!Array.isArray(value) || value.length > max) return null;
  let last = 0;
  for (const input of value) {
    if (!isPlayerInput(input) || input.t < last) return null;
    last = input.t;
  }
  return value;
}

// src/playback.ts
var CODES = {
  "press left": "A",
  "release left": "B",
  "press right": "C",
  "release right": "D",
  "press toggle": "E",
  "release toggle": "F",
  center: "G",
  mirror: "H",
  shoot: "I",
  hold: "J",
  garbage: "K",
  rainbow: "L"
};
var INPUTS_BY_CODE = new Map(
  Object.entries(CODES).map(([key, code]) => [code, key])
);
var TOKEN = /([0-9a-z]+)([A-L])(?:([0-9a-z]+)\.)?/y;
function codeKey(input) {
  return input.type === "press" || input.type === "release" ? `${input.type} ${input.control}` : input.type;
}
function encodeInputs(inputs) {
  let last = 0;
  return inputs.map((input) => {
    const delta = (input.t - last).toString(36);
    last = input.t;
    const rows = input.type === "garbage" ? `${input.rows.toString(36)}.` : "";
    return `${delta}${CODES[codeKey(input)]}${rows}`;
  }).join("");
}
function inputOf(key, t, rows) {
  if (key === "garbage") return rows !== null && rows > 0 ? { t, type: "garbage", rows } : null;
  if (rows !== null) return null;
  const [type, control] = key.split(" ");
  if (type === "press" || type === "release") {
    if (control === "left" || control === "right" || control === "toggle") {
      return { t, type, control };
    }
    return null;
  }
  return type === "center" || type === "mirror" || type === "shoot" || type === "hold" || type === "rainbow" ? { t, type } : null;
}
function decodeInputs(text, max) {
  const inputs = [];
  let t = 0;
  TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < text.length) {
    const match = TOKEN.exec(text);
    const key = match ? INPUTS_BY_CODE.get(match[2] ?? "") : void 0;
    if (!match || key === void 0 || inputs.length >= max) return null;
    t += parseInt(match[1] ?? "", 36);
    const input = inputOf(key, t, match[3] === void 0 ? null : parseInt(match[3], 36));
    if (input === null || !Number.isSafeInteger(t)) return null;
    inputs.push(input);
  }
  return inputs;
}
var KEYFRAME_EVERY = 50;
function createPlayback(replay) {
  checkRulesVersion(replay);
  let state = createGame(replay.settings, replay.handling, replay.seed, replay.rainbow);
  const playback = {
    replay,
    keyframes: [state],
    shots: [],
    landings: [],
    cleared: [],
    counts: [emptyShotCounts()]
  };
  const note = (events, t) => {
    for (const event of events) {
      if (event.type === "shot") {
        playback.shots.push(t);
        playback.cleared.push(0);
      }
      if (event.type === "garbageLanded") playback.landings.push(event.at);
      if (event.type === "cleared" || event.type === "dropped") {
        const last2 = playback.cleared.length - 1;
        playback.cleared[last2] = (playback.cleared[last2] ?? 0) + event.bubbles.length;
      }
    }
    if (playback.counts.length > playback.shots.length) return;
    const last = playback.counts.at(-1) ?? emptyShotCounts();
    const counts = { ...last, clears: { ...last.clears }, bounceClears: { ...last.bounceClears } };
    countShots(counts, events);
    playback.counts.push(counts);
  };
  replay.inputs.forEach((input, i) => {
    const played = step(state, input);
    state = played.state;
    note(played.events, input.t);
    if ((i + 1) % KEYFRAME_EVERY === 0) playback.keyframes.push(state);
  });
  if (replay.duration > state.t) note(advance(state, replay.duration).events, replay.duration);
  return playback;
}
function playbackAt(playback, t) {
  const { inputs, duration } = playback.replay;
  const at = Math.round(Math.min(Math.max(t, 0), duration));
  const next = partition(inputs.length, (i) => (inputs[i]?.t ?? Infinity) <= at);
  const keyframe = Math.floor(next / KEYFRAME_EVERY);
  let state = playback.keyframes[keyframe] ?? playback.keyframes[0];
  if (!state) throw new RangeError("A playback always has its first state");
  for (let i = keyframe * KEYFRAME_EVERY; i < next; i++) {
    const input = inputs[i];
    if (input) state = step(state, input).state;
  }
  return { state: advance(state, Math.max(at, state.t)).state, next };
}
function playForward(playback, from, t) {
  const { inputs, duration } = playback.replay;
  const at = Math.round(Math.min(t, duration));
  let { state, next } = from;
  const events = [];
  for (let input = inputs[next]; input && input.t <= at; input = inputs[++next]) {
    const played = step(state, input);
    state = played.state;
    events.push(...played.events);
  }
  if (at > state.t) {
    const advanced = advance(state, at);
    state = advanced.state;
    events.push(...advanced.events);
  }
  return { position: { state, next }, events };
}
function statsAt(playback, state, t) {
  const counts = playback.counts[state.stats.shots] ?? playback.counts.at(-1) ?? emptyShotCounts();
  const time = Math.min(t, state.endedAt ?? t);
  return { ...state.stats, shotsPerSecond: shotsPerSecond(state.stats.shots, time), ...counts };
}
function partition(length, passes) {
  let low = 0;
  let high = length;
  while (low < high) {
    const middle = low + high >> 1;
    if (passes(middle)) low = middle + 1;
    else high = middle;
  }
  return low;
}
function biweightArea(u) {
  const u3 = u * u * u;
  return u - 2 * u3 / 3 + u3 * u * u / 5;
}
function rateAt(times, duration, t, window, amounts) {
  const from = Math.max(0, t - window);
  const to = Math.min(duration, t + window);
  const area = window * (biweightArea((to - t) / window) - biweightArea((from - t) / window));
  if (!(area > 0)) return 0;
  let weight = 0;
  for (let i = partition(times.length, (j) => (times[j] ?? Infinity) < from); ; i++) {
    const at = times[i];
    if (at === void 0 || at > to) break;
    const d = (at - t) / window;
    weight += (1 - d * d) * (1 - d * d) * (amounts?.[i] ?? 1);
  }
  return weight * 1e3 / area;
}
function rateGraph(times, duration, { window, sampleMs, amounts }) {
  const samples = [];
  for (let t = 0; t <= duration; t += sampleMs) {
    samples.push(rateAt(times, duration, t, window, amounts));
  }
  return samples;
}

// src/head-start.ts
function applyHeadStart(settings, at) {
  if (at === 0) return settings;
  const first = settings.levels.findIndex((level) => level.from === at);
  if (!settings.headStarts.includes(at) || settings.levelBy !== "time" || first === -1) {
    throw new RangeError(`A head start at ${at} ms isn't offered`);
  }
  return {
    ...settings,
    levels: settings.levels.slice(first).map((level) => ({ ...level, from: level.from - at })),
    headStarts: []
  };
}

// src/mods.ts
function withLevels(settings, change) {
  return { ...settings, levels: settings.levels.map((level) => ({ ...level, ...change })) };
}
function withEffect(settings, offered, id) {
  const { messy, easy, rush, pressure, shortQueue } = offered;
  switch (id) {
    case "noLanding":
      return withLevels(settings, { landing: 0 });
    case "noAimLine":
      return withLevels(settings, { aimLine: 0 });
    case "messy":
      return messy ? withLevels(settings, { messiness: messy.messiness }) : settings;
    case "easy":
      return easy ? withLevels(settings, { messiness: easy.messiness }) : settings;
    case "rush":
      return rush ? withLevels(settings, { garbageDelay: rush.garbageDelay }) : settings;
    case "pressure":
      return pressure ? withLevels(settings, { pushEvery: pressure.pushEvery, pushRows: pressure.pushRows }) : settings;
    case "noHold":
      return { ...settings, hold: "off" };
    case "shortQueue":
      return shortQueue ? { ...settings, previewSize: Math.min(settings.previewSize, shortQueue.previewSize) } : settings;
  }
}
function applyMods(settings, mods) {
  const conflict = MOD_CONFLICTS.find(([a, b]) => mods.includes(a) && mods.includes(b));
  if (conflict) throw new RangeError(`The mods ${conflict[0]} and ${conflict[1]} conflict`);
  let applied = settings;
  for (const id of MOD_IDS.filter((mod) => mods.includes(mod))) {
    const multiplier = settings.mods[id]?.multiplier;
    if (multiplier === void 0) throw new RangeError(`The mod ${id} isn't offered`);
    applied = withEffect(applied, settings.mods, id);
    applied = {
      ...applied,
      levels: applied.levels.map((level) => ({
        ...level,
        scoreMultiplier: Math.floor(level.scoreMultiplier * multiplier / 100)
      }))
    };
  }
  return applied;
}

// src/options.ts
var NO_OPTIONS = { mods: [], headStart: 0 };
function applyOptions(settings, { mods, headStart }) {
  return applyHeadStart(applyMods(settings, mods), headStart);
}
export {
  DEFAULT_HANDLING,
  DEFAULT_MODS,
  DEFAULT_RAINBOW,
  DEFAULT_SCORE,
  FLOATING,
  GAME_OUTCOMES,
  GAME_RULES_VERSION,
  HOLD,
  LEVEL_BY,
  MAX_SEED,
  MESSINESS,
  MOD_CONFLICTS,
  MOD_IDS,
  NO_OPTIONS,
  RAINBOW,
  ROW_HEIGHT,
  SPRINT_SETTINGS,
  VERSUS_SETTINGS,
  advance,
  advanceMatch,
  aimGuideAt,
  angleAt,
  applyHeadStart,
  applyMods,
  applyOptions,
  boardReplays,
  bubblesLeft,
  canHold,
  cellCenter,
  combineStats,
  createGame,
  createMatch,
  createPlayback,
  createTimeline,
  currentLevel,
  decodeInputs,
  encodeInputs,
  hashMatch,
  insertInOrder,
  insertInput,
  isPlayerInput,
  latestState,
  matchResult,
  nextRoundRainbow,
  parseInputs,
  playForward,
  playbackAt,
  previewShot,
  rateAt,
  rateGraph,
  removeInput,
  settleTimeline,
  shotsPerSecond,
  statsAt,
  step,
  stepMatch,
  summarizeMatch,
  summarizeReplay,
  timeLeft
};
