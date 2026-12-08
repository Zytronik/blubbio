import path from 'node:path';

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

function layerOf(file) {
  const parts = file.split(path.sep);
  const app = parts.lastIndexOf('app');
  if (app === -1 || parts[app - 1] !== 'src') return null;
  const [kind, name, inner] = parts.slice(app + 1);
  return ['core', 'ui', 'features', 'pages'].includes(kind) ? { kind, name, inner } : null;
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
        } else if (to.kind === 'features' && to.inner === 'ui' && from.name !== to.name) {
          message = `The UI inside feature ${to.name} is only for it: move it to ui/ once another uses it.`;
        }
        if (message) context.report({ node, message });
      },
    };
  },
};

const WEB_TIMERS =
  'use frameLoop, repeat, ticker, Delay or afterOtherListeners (core/time/timers.ts), which stop with their component. A workaround timer usually patches over a missing signal or input: fix that instead.';

const noRawTimers = {
  meta: {
    type: 'problem',
    schema: [
      {
        type: 'object',
        properties: { where: { type: 'string' }, instead: { type: 'string' } },
        additionalProperties: false,
      },
    ],
  },
  create(context) {
    const { where = 'ui, features and pages', instead = WEB_TIMERS } = context.options[0] ?? {};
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
          message: `No ${name} in ${where}: ${instead}`,
        });
      },
    };
  },
};

const homeOf = (context, home) => home.test(context.filename.replaceAll('\\', '/'));

const STORAGES = new Set(['localStorage', 'sessionStorage']);
const STORAGE_HOME = /core\/storage\/storage\.ts$/;

const noRawStorage = {
  meta: { type: 'problem' },
  create(context) {
    if (homeOf(context, STORAGE_HOME)) return {};
    return {
      Identifier(node) {
        if (!STORAGES.has(node.name)) return;
        const { parent } = node;
        if (parent.type === 'MemberExpression' && parent.property === node && !parent.computed) {
          if (parent.object.type !== 'Identifier' || parent.object.name !== 'window') return;
        }
        context.report({
          node,
          message: `No ${node.name} outside core/storage/storage.ts: use readText, writeText, readJson, writeJson or removeStored, which cope with storage being off.`,
        });
      },
    };
  },
};

const noRawSocketListeners = {
  meta: { type: 'problem' },
  create(context) {
    return {
      CallExpression(node) {
        const { callee } = node;
        if (callee.type !== 'MemberExpression' || callee.computed) return;
        if (!['on', 'off', 'once'].includes(callee.property.name)) return;
        const object = callee.object;
        const name =
          object.type === 'Identifier'
            ? object.name
            : object.type === 'MemberExpression' && !object.computed
              ? object.property.name
              : '';
        if (!/socket$/i.test(name)) return;
        context.report({
          node,
          message: `No socket.${callee.property.name} in ui, features and pages: a store in core/ listens for the app, and a page watching a game passes its listeners to keepWatching (core/rooms/keep-watching.ts), which removes them with the page.`,
        });
      },
    };
  },
};

const noDisableComments = {
  meta: { type: 'problem' },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (/\b(oxlint|eslint)-disable/.test(comment.value)) {
            context.report({
              loc: comment.loc,
              message:
                'No lint-disable comments: fix the cause, or turn the rule off for the package in its .oxlintrc.json if it never fits there.',
            });
          }
        }
      },
    };
  },
};

const EXCUSES =
  /\b(todo|fixme|hack|hacky|xxx|kludge|workaround|work around|for now|temporar(?:y|ily)|shortcut|first guess|quick fix)\b/i;
const HOLDERS = [
  'ExpressionStatement',
  'VariableDeclaration',
  'ReturnStatement',
  'ThrowStatement',
  'IfStatement',
  'PropertyDefinition',
  'Property',
];

const noExcuseComments = {
  meta: { type: 'problem' },
  create(context) {
    const holders = [];
    const castLines = [];
    const holder = (node) => holders.push({ start: node.loc.start.line, end: node.loc.end.line });
    const cast = (node) => castLines.push(node.loc.start.line);
    const innermost = (line) =>
      holders
        .filter((entry) => entry.start <= line && line <= entry.end)
        .reduce((best, entry) => (best === null || entry.start > best.start ? entry : best), null);
    const visitors = Object.fromEntries(HOLDERS.map((type) => [type, holder]));
    return {
      ...visitors,
      TSAsExpression(node) {
        const type = node.typeAnnotation;
        const isConst =
          type.type === 'TSTypeReference' &&
          type.typeName.type === 'Identifier' &&
          type.typeName.name === 'const';
        if (!isConst) cast(node);
      },
      TSTypeAssertion: cast,
      TSNonNullExpression: cast,
      'Program:exit'() {
        const comments = context.sourceCode.getAllComments();
        const reported = new Set();
        const report = (comment, message) => {
          if (reported.has(comment)) return;
          reported.add(comment);
          context.report({ loc: comment.loc, message });
        };
        for (const comment of comments) {
          if (EXCUSES.test(comment.value)) {
            report(
              comment,
              "No comment excuses code (a TODO, a workaround, something temporary): fix the code, or say plainly what it does if that's what it should do.",
            );
          }
        }
        for (const line of castLines) {
          const statement = innermost(line);
          const above = statement === null ? line - 1 : statement.start - 1;
          for (const comment of comments) {
            if (comment.loc.end.line === above || comment.loc.start.line === line) {
              report(
                comment,
                'No comment explains a cast: make the types say it, or parse the value (parserFrom). If TypeScript truly cannot express it, keep the cast in one small function named for what it vouches for.',
              );
            }
          }
        }
      },
    };
  },
};

const RELEASE_PLEASE_MARKER = 'x-release-please-version';

const noComments = {
  meta: { type: 'suggestion' },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (comment.value.startsWith('/ <reference')) continue;
          if (comment.value.trim() === RELEASE_PLEASE_MARKER) continue;
          context.report({
            loc: comment.loc,
            message:
              'No comments here: say it in a name, a type (Ms, BySeat, IsoTime), a test, or docs/ for the why of a design.',
          });
        }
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

const LOOKUPS = /^(find|exist|count)/;

const onePlayerLookup = {
  meta: { type: 'problem' },
  create(context) {
    if (homeOf(context, /users\/players\.ts$/)) return {};
    return {
      Property(node) {
        if (node.key.type !== 'Identifier' || node.key.name !== 'usernameKey') return;
        const call = node.parent.parent;
        if (call?.type !== 'CallExpression' || call.callee.type !== 'MemberExpression') return;
        if (!LOOKUPS.test(call.callee.property.name ?? '')) return;
        context.report({
          node,
          message:
            "Look players up by name through Players (users/players.ts): player() leaves banned ones out and says there's no such player, named() finds any account.",
        });
      },
    };
  },
};

const pendingAction = {
  meta: { type: 'problem' },
  create(context) {
    if (homeOf(context, /core\/pending\/pending\.ts$/)) return {};
    return {
      TryStatement(node) {
        if (!node.finalizer) return;
        context.report({
          node: node.finalizer,
          message:
            'No finally here: toasts.attempt(mark, work, failed) shows a pending state and the error toast, whilePending(mark, work) only the pending state (flag(signal) or keyed(signal, key), core/pending/pending.ts).',
        });
      },
    };
  },
};

const socketAsk = {
  meta: { type: 'problem' },
  create(context) {
    if (homeOf(context, /core\/rooms\/socket\.service\.ts$/)) return {};
    return {
      CallExpression(node) {
        const { callee } = node;
        if (callee.type !== 'MemberExpression' || callee.computed) return;
        if (callee.property.name !== 'emitWithAck') return;
        context.report({
          node,
          message:
            "Ask the server with SocketService.ask(event, ...args): it waits for the answer as long as every request does, and rejects when there's none (NO_ANSWER).",
        });
      },
    };
  },
};

const returnsNull = (type) =>
  type?.type === 'TSUnionType' && type.types.some((member) => member.type === 'TSNullKeyword');

const parsedResult = {
  meta: { type: 'problem' },
  create(context) {
    return {
      ExportNamedDeclaration(node) {
        const fn = node.declaration;
        if (fn?.type !== 'FunctionDeclaration' || !/^parse[A-Z]/.test(fn.id?.name ?? '')) return;
        const input = fn.params[0]?.typeAnnotation?.typeAnnotation;
        if (input?.type !== 'TSUnknownKeyword') return;
        if (!returnsNull(fn.returnType?.typeAnnotation)) return;
        context.report({
          node: fn.id,
          message: `${fn.id.name} is a parser others call: return Parsed<T> (ok and the value, or the error saying what's wrong), not T | null.`,
        });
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
    'no-raw-socket-listeners': noRawSocketListeners,
    'no-disable-comments': noDisableComments,
    'no-excuse-comments': noExcuseComments,
    'no-comments': noComments,
    'no-raw-storage': noRawStorage,
    'one-player-lookup': onePlayerLookup,
    'pending-action': pendingAction,
    'socket-ask': socketAsk,
    'parsed-result': parsedResult,
  },
};
