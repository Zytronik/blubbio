// Keeps the engine and renderer of the current rules version, so replays played under them stay
// watchable after GAME_RULES_VERSION goes up. Run it before raising the version.
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');
const engines = join(root, 'apps/web/src/replay-engines');

const replaySource = readFileSync(join(root, 'packages/game/src/replay.ts'), 'utf8');
const version = Number(/GAME_RULES_VERSION = (\d+)/.exec(replaySource)?.[1]);
if (!Number.isInteger(version)) throw new Error('GAME_RULES_VERSION not found');
const target = join(engines, `v${version}`);
if (existsSync(target)) throw new Error(`Rules version ${version} is already frozen`);

execSync('npm run build -w @blubbio/game -w @blubbio/visuals', { cwd: root, stdio: 'inherit' });

// The renderer imports the engine of its own version, not today's.
const copy = (from, to) => {
  const text = readFileSync(join(root, from), 'utf8')
    .replaceAll(/(["'])@blubbio\/game\1/g, "'./game.mjs'")
    .replace(/\n\/\/# sourceMappingURL=.*\n?$/, '\n');
  writeFileSync(join(target, to), text);
};
mkdirSync(target);
copy('packages/game/dist/index.mjs', 'game.mjs');
copy('packages/game/dist/index.d.mts', 'game.d.mts');
copy('packages/visuals/dist/index.mjs', 'visuals.mjs');
copy('packages/visuals/dist/index.d.mts', 'visuals.d.mts');
writeFileSync(
  join(target, 'engine.ts'),
  `import type { ReplayEngine } from '../../app/core/replays/replay-engines';
import { createPlayback, playForward, playbackAt, statsAt } from './game.mjs';
import { BoardRenderer } from './visuals.mjs';

// Rules version ${version}. Its types may differ from today's; replays only use what all share.
export const engine = {
  createPlayback,
  playbackAt,
  playForward,
  statsAt,
  BoardRenderer,
} as unknown as ReplayEngine;
`,
);

const versions = readdirSync(engines)
  .map((name) => /^v(\d+)$/.exec(name)?.[1])
  .filter((found) => found !== undefined)
  .map(Number)
  .toSorted((a, b) => a - b);
writeFileSync(
  join(engines, 'index.ts'),
  `// Written by \`npm run game:freeze\`: the engines of earlier rules versions, loaded only to watch
// replays played under them.
import type { ReplayEngine } from '../app/core/replays/replay-engines';

export const FROZEN_ENGINES: Partial<Record<number, () => Promise<ReplayEngine>>> = {
${versions.map((v) => `  ${v}: () => import('./v${v}/engine').then((module) => module.engine),`).join('\n')}
};
`,
);
console.log(`Froze rules version ${version} in apps/web/src/replay-engines/v${version}.`);
