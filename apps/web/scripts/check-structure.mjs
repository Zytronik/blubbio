// The web app's folders and Storybook's sidebar follow one plan (AGENTS.md, Web):
//   pages/<page>/            the page and its story ("Pages/<Page>/Page")
//   pages/<page>/features/   feature components only this page uses
//   pages/<page>/ui/         UI components only this page uses
//   features/<name>/         feature components two or more pages use,
//     ui/<name>/             with the UI components only that feature uses
//   ui/<name>/               UI components two or more feature components or pages use
// The app shell (app.ts) is on every page: what it uses counts as used on two or more pages.
// A feature component renders other components; a UI component renders none (directives
// such as appButton don't count). Each component sits in exactly one place, with its stories next
// to it under the title its folder gives. This checks all of that and prints where things belong.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const APP = path.resolve(import.meta.dirname, '../src/app');

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const rel = (file) => path.relative(APP, file).split(path.sep).join('/');
const files = walk(APP).filter((file) => file.endsWith('.ts') && !file.endsWith('.stories.ts'));
const source = new Map(files.map((file) => [rel(file), readFileSync(file, 'utf8')]));
const isComponent = (file) => /@Component\(/.test(source.get(file));
const declarations = [...source.keys()].filter(
  (file) =>
    /^(ui|features|pages)\//.test(file) && /@(Component|Directive)\(/.test(source.get(file)),
);
const pages = declarations.filter((file) => file.endsWith('-page.ts'));
const parts = declarations.filter((file) => !pages.includes(file));

function importsOf(file) {
  const found = [];
  for (const [, spec] of source.get(file).matchAll(/from '(\.[^']+)'/g)) {
    const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), spec)) + '.ts';
    if (declarations.includes(target)) found.push(target);
  }
  return found;
}

const users = new Map(declarations.map((file) => [file, new Set()]));
for (const file of [...declarations, 'app.ts']) {
  for (const target of importsOf(file)) users.get(target).add(file);
}

const pageName = (file) => file.split('/')[1];
// The pages a component ends up on; the app shell counts as one of its own
function pagesOf(file, seen = new Set()) {
  const found = new Set();
  for (const user of users.get(file)) {
    if (seen.has(user)) continue;
    seen.add(user);
    if (user === 'app.ts') found.add('app shell');
    else if (pages.includes(user)) found.add(pageName(user));
    else for (const page of pagesOf(user, seen)) found.add(page);
  }
  return found;
}

const kindOf = (file) => (importsOf(file).some(isComponent) ? 'feature' : 'ui');
const name = (file) => path.posix.basename(file, '.ts');
const place = new Map();
for (const file of parts.filter((part) => kindOf(part) === 'feature')) {
  const on = [...pagesOf(file)];
  place.set(
    file,
    on.length === 1 && on[0] !== 'app shell'
      ? `pages/${on[0]}/features/${name(file)}`
      : `features/${name(file)}`,
  );
}
for (const file of parts.filter((part) => kindOf(part) === 'ui')) {
  const by = [...users.get(file)];
  const on = [...pagesOf(file)];
  const owner = by.length === 1 ? place.get(by[0]) : undefined;
  if (owner?.startsWith('features/')) place.set(file, `${owner}/ui/${name(file)}`);
  else if (by.length === 1 && on.length === 1 && on[0] !== 'app shell') {
    place.set(file, `pages/${on[0]}/ui/${name(file)}`);
  } else place.set(file, `ui/${name(file)}`);
}

const words = (kebab) => kebab.replaceAll('-', ' ').replace(/^./, (first) => first.toUpperCase());
function titleOf(dir) {
  const segments = dir.split('/');
  const out = [];
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    if (segment === 'pages') out.push('Pages');
    else if (segment === 'features') out.push('Features');
    else if (segment === 'ui') out.push('UI');
    else out.push(words(segment));
  }
  return out.join('/');
}

const problems = [];
const unused = parts.filter((file) => users.get(file).size === 0);
for (const file of unused) problems.push(`${file}: nothing uses it; delete it.`);
for (const [file, dir] of place) {
  if (unused.includes(file)) continue;
  const at = path.posix.dirname(file);
  if (at !== dir) {
    problems.push(
      `${file}: a ${kindOf(file)} component used on ${[...pagesOf(file)].join(', ')} belongs in ${dir}/.`,
    );
  }
}
for (const file of declarations) {
  const story = file.replace(/\.ts$/, '.stories.ts');
  if (!existsSync(path.join(APP, story))) {
    problems.push(`${file}: no ${path.posix.basename(story)} next to it: one story per state.`);
    continue;
  }
  const title = readFileSync(path.join(APP, story), 'utf8').match(/title: '([^']+)'/)?.[1];
  const dir = path.posix.dirname(file);
  const expected = pages.includes(file) ? `${titleOf(dir)}/Page` : titleOf(dir);
  if (title?.toLowerCase() !== expected.toLowerCase()) {
    problems.push(`${story}: its title is '${title}', the folder makes it '${expected}'.`);
  }
}
if (existsSync(path.join(APP, 'components'))) {
  problems.push('components/: components live in ui/, features/ or their page.');
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} problem(s) with the web app's structure.`);
  process.exit(1);
}
console.log('Web structure: every component in its place, with its stories.');
