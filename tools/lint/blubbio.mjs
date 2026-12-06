// Rules AGENTS.md used to ask for in prose, as lint rules oxlint runs everywhere (jsPlugins).
import path from 'node:path';

// Engines may round these differently, so a replay could play out differently elsewhere.
const UNSTABLE_MATH = new Set([
  'random',
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'atan2',
  'sinh',
  'cosh',
  'tanh',
  'asinh',
  'acosh',
  'atanh',
  'exp',
  'expm1',
  'log',
  'log1p',
  'log2',
  'log10',
  'pow',
  'cbrt',
  'hypot',
]);
const CLOCKS = new Set(['Date', 'performance', 'crypto']);
const TIMERS = new Set([
  'setTimeout',
  'setInterval',
  'requestAnimationFrame',
  'requestIdleCallback',
  'queueMicrotask',
]);
const VIEW_TIMERS = new Set([
  'setTimeout',
  'setInterval',
  'requestAnimationFrame',
  'requestIdleCallback',
]);

const deterministic = {
  meta: { type: 'problem' },
  create(context) {
    const report = (node, what) =>
      context.report({
        node,
        message: `${what} isn't deterministic on every JS engine: the game's rules get time as an argument and use whole numbers, Math.floor/min/max/sqrt and the seeded random.`,
      });
    return {
      MemberExpression(node) {
        if (node.object.type !== 'Identifier' || node.computed) return;
        const object = node.object.name;
        const property = node.property.name;
        if (object === 'Math' && UNSTABLE_MATH.has(property)) report(node, `Math.${property}`);
        if (CLOCKS.has(object)) report(node, object);
      },
      NewExpression(node) {
        if (node.callee.type === 'Identifier' && node.callee.name === 'Date')
          report(node, 'new Date');
      },
      CallExpression(node) {
        if (node.callee.type === 'Identifier' && TIMERS.has(node.callee.name)) {
          report(node, node.callee.name);
        }
      },
    };
  },
};

// Options: [{ forbidden: ['^@angular/', ...], reason: '…' }]
const noImports = {
  meta: {
    type: 'problem',
    schema: [
      {
        type: 'object',
        properties: {
          forbidden: { type: 'array', items: { type: 'string' } },
          reason: { type: 'string' },
        },
        additionalProperties: false,
      },
    ],
  },
  create(context) {
    const { forbidden = [], reason = '' } = context.options[0] ?? {};
    const patterns = forbidden.map((pattern) => new RegExp(pattern));
    return {
      ImportDeclaration(node) {
        const source = node.source.value;
        if (patterns.some((pattern) => pattern.test(source))) {
          context.report({ node, message: `Don't import ${source} here. ${reason}` });
        }
      },
    };
  },
};

// apps/web/src/app: core/ < ui/ < features/ < pages/. A page keeps its features and UI, and a
// feature its UI (scripts/check-structure.mjs puts each component in its place).
function layerOf(file) {
  const parts = file.split(path.sep);
  const app = parts.lastIndexOf('app');
  if (app === -1 || parts[app - 1] !== 'src') return null;
  const [kind, name] = parts.slice(app + 1);
  return ['core', 'ui', 'features', 'pages'].includes(kind) ? { kind, name } : null;
}

const RANK = { core: 0, ui: 1, features: 2, pages: 3 };

const layers = {
  meta: { type: 'problem' },
  create(context) {
    const file = context.filename;
    const from = layerOf(file);
    if (!from) return {};
    return {
      ImportDeclaration(node) {
        const source = node.source.value;
        if (!source.startsWith('.')) return;
        const to = layerOf(path.resolve(path.dirname(file), source));
        if (!to) return;
        let message = null;
        if (RANK[to.kind] > RANK[from.kind]) {
          message = `${from.kind}/ can't import from ${to.kind}/: move what it needs down to ${from.kind === 'core' ? 'core/' : 'core/ or ui/'}.`;
        } else if (to.kind === 'pages' && from.name !== to.name) {
          message = `Page ${from.name} can't import from page ${to.name}: a part two pages use moves to features/ or ui/.`;
        } else if (to.kind === 'features' && from.kind === 'features' && from.name !== to.name) {
          const inner = path.resolve(path.dirname(file), source).split(path.sep);
          if (inner.includes('ui') && inner.indexOf('ui') > inner.lastIndexOf('features')) {
            message = `The UI inside feature ${to.name} is only for it: move it to ui/ once another uses it.`;
          }
        }
        if (message) context.report({ node, message });
      },
    };
  },
};

const noRawTimers = {
  meta: { type: 'problem' },
  create(context) {
    return {
      CallExpression(node) {
        const { callee } = node;
        const name =
          callee.type === 'Identifier'
            ? callee.name
            : callee.type === 'MemberExpression' && !callee.computed
              ? callee.property.name
              : null;
        if (!name || !VIEW_TIMERS.has(name)) return;
        if (callee.type === 'MemberExpression' && callee.object.name !== 'window') return;
        context.report({
          node,
          message: `No ${name} in ui, features and pages: use frameLoop, repeat, ticker, Delay or afterOtherListeners (core/time/timers.ts), which stop with their component. A workaround timer usually patches over a missing signal or input: fix that instead.`,
        });
      },
    };
  },
};

const isRegistered = {
  meta: { type: 'problem' },
  create(context) {
    const isRole = (node) =>
      node.type === 'MemberExpression' && !node.computed && node.property.name === 'role';
    const isUser = (node) => node.type === 'Literal' && node.value === 'user';
    return {
      BinaryExpression(node) {
        if (!['===', '!==', '==', '!='].includes(node.operator)) return;
        if (
          (isRole(node.left) && isUser(node.right)) ||
          (isUser(node.left) && isRole(node.right))
        ) {
          context.report({
            node,
            message: "Admins have accounts too: ask isRegistered(), not role === 'user'.",
          });
        }
      },
    };
  },
};

const noJsdoc = {
  meta: { type: 'suggestion' },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (comment.type === 'Block' && comment.value.startsWith('*')) {
            context.report({
              loc: comment.loc,
              message:
                "No JSDoc: types and names say what a thing is; a // comment says why, if the code can't.",
            });
          }
        }
      },
    };
  },
};

export default {
  meta: { name: 'blubbio' },
  rules: {
    deterministic,
    'no-imports': noImports,
    layers,
    'no-raw-timers': noRawTimers,
    'is-registered': isRegistered,
    'no-jsdoc': noJsdoc,
  },
};
