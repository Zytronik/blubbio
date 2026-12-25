/// <reference types="vite/client" />
import { SPRINT_SETTINGS } from '@blubbio/game';
import { describe, expect, it } from 'vitest';
import { SETTING_FIELDS } from './game-settings';
import { fillWiki, glossaryEntry, slug, wikiSettings, wikiSummary, wikiTitle } from './wiki';

const files = import.meta.glob<string>('../../../wiki/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const pages = new Map(
  Object.entries(files).map(([path, markdown]) => [
    path.slice(path.lastIndexOf('/') + 1),
    markdown,
  ]),
);
const glossary = pages.get('glossary.md') ?? '';
const WITHOUT_DESIGN = ['glossary.md', 'history.md'];

function anchors(markdown: string): string[] {
  return [...markdown.matchAll(/^#+ (.+)$/gm)].map(([, heading]) => slug(heading ?? ''));
}

describe('wiki', () => {
  it('says nothing about admins or their tools, which only the repo docs describe', () => {
    for (const [page, markdown] of pages) {
      expect(markdown, page).not.toMatch(/\badmins?\b|devtools|\/admin/i);
    }
  });

  it('reads a page’s title, short form and a glossary entry', () => {
    const page = '# Hold\n\nPut a [bubble](queue.md) **aside**,\nfor later.\n\n## More\n';
    expect(wikiTitle(page)).toBe('Hold');
    expect(wikiSummary(page)).toBe('Put a bubble aside, for later.');
    const entries = '### Bag size\n\nBubbles per bag: `bagSize`.\n\n### Hold\n\n`hold`.\n';
    expect(glossaryEntry(entries, 'bagSize')).toEqual({
      anchor: 'bag-size',
      title: 'Bag size',
      summary: 'Bubbles per bag: bagSize.',
    });
    expect(glossaryEntry(entries, 'colors')).toBeNull();
    expect(glossaryEntry(`${entries}### Twice\n\n\`hold\`\n`, 'hold')).toBeNull();
    expect(slug('The death line and the death rows')).toBe('the-death-line-and-the-death-rows');
  });

  it('has a title, a short form and a design section on every page', () => {
    for (const [file, markdown] of pages) {
      expect(wikiTitle(markdown), file).not.toBe('');
      expect(wikiSummary(markdown), file).not.toBe('');
      if (!WITHOUT_DESIGN.includes(file)) expect(markdown, file).toMatch(/^## Game design$/m);
    }
  });

  it('has one glossary entry for every game setting', () => {
    const missing = SETTING_FIELDS.filter(({ key }) => glossaryEntry(glossary, key) === null);
    expect(missing.map(({ key }) => key)).toEqual([]);
  });

  it('links only to pages and headings that exist', () => {
    for (const [file, markdown] of pages) {
      for (const [, target = file, anchor] of markdown.matchAll(
        /\]\(([\w-]+\.md)?(?:#([\w-]+))?\)/g,
      )) {
        const linked = pages.get(target);
        expect(linked, `${file} → ${target}`).toBeDefined();
        if (anchor)
          expect(anchors(linked ?? ''), `${file} → ${target}#${anchor}`).toContain(anchor);
      }
    }
  });

  it('fills in settings as they are now', () => {
    const settings = {
      ...SPRINT_SETTINGS,
      timeLimit: 120_000,
      headStarts: [60_000, 90_000, 180_000],
    };
    const page = 'Clear {sprint.clearTarget} in {highscore.timeLimit}, from {survival.headStarts}.';
    expect(fillWiki(page, () => settings)).toBe('Clear 100 in 2 minutes, from 1:00, 1:30 or 3:00.');
    expect(fillWiki(page, () => null)).toBe('Clear … in …, from ….');
    expect(fillWiki('{sprint.nothing} and {chess.clearTarget}', () => settings)).toBe(
      '{sprint.nothing} and {chess.clearTarget}',
    );
  });

  it('only names settings that exist', () => {
    for (const [file, markdown] of pages) {
      const placeholders = markdown.match(/\{[^}\s]+\}/g) ?? [];
      expect(wikiSettings(markdown), file).toHaveLength(placeholders.length);
    }
  });
});
