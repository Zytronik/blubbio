/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';
import { SETTING_FIELDS } from './game-settings';
import { glossaryEntry, slug, wikiSummary, wikiTitle } from './wiki';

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
// Reference pages, with no design of their own
const WITHOUT_DESIGN = ['glossary.md', 'history.md'];

function anchors(markdown: string): string[] {
  return [...markdown.matchAll(/^#+ (.+)$/gm)].map(([, heading]) => slug(heading ?? ''));
}

describe('wiki', () => {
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
      for (const [, target = '', anchor] of markdown.matchAll(
        /\]\(([\w-]+\.md)(?:#([\w-]+))?\)/g,
      )) {
        const linked = pages.get(target);
        expect(linked, `${file} → ${target}`).toBeDefined();
        if (anchor)
          expect(anchors(linked ?? ''), `${file} → ${target}#${anchor}`).toContain(anchor);
      }
    }
  });
});
