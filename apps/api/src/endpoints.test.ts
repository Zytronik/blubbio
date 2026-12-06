import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { httpRoutes, socketEvents, sourceFiles } from './testing/routes';

// Every route and socket event has its own tests: a `describe('GET /channel/stats')` or
// `describe('socket room:create')` in some test file. New ones fail here until they do.

// Titles from describe('…'), and from describe(`…${kind}`) as patterns
function describedInTests(): RegExp[] {
  const titles: RegExp[] = [];
  for (const file of sourceFiles('.test.ts')) {
    for (const [, quoted, template] of readFileSync(file, 'utf8').matchAll(
      /describe\(\s*(?:'([^']+)'|`([^`]+)`)/g,
    )) {
      const title = quoted ?? template;
      if (title === undefined) continue;
      const pattern = title
        .split(/\$\{[^}]+\}/)
        .map((part) => part.replace(/[.*+?^()|[\]\\{}$]/g, '\\$&'))
        .join('[^ /]+');
      titles.push(new RegExp(`^${pattern}$`));
    }
  }
  return titles;
}

describe('API endpoints', () => {
  it('finds the routes and socket events', async () => {
    expect((await httpRoutes()).map((route) => route.name)).toContain('GET /health');
    expect(await socketEvents()).toContain('socket room:create');
  });

  it('has tests for every route and socket event', async () => {
    const described = describedInTests();
    const endpoints = [
      ...(await httpRoutes()).map((route) => route.name),
      ...(await socketEvents()),
    ];
    const untested = endpoints.filter(
      (endpoint) => !described.some((title) => title.test(endpoint)),
    );
    expect(untested, "No describe('<endpoint>') in any test file for these").toEqual([]);
  });
});
