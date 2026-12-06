// The wiki's pages are markdown (`wiki/` at the repo root): a `#` title, a first paragraph that is
// the page's short form, then the rest. Glossary entries are `###` headings.

export interface WikiEntry {
  anchor: string;
  title: string;
  summary: string;
}

// GitHub's heading anchors, so links between pages work on GitHub and in the game alike
export function slug(heading: string): string {
  return heading
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N} -]/gu, '')
    .replaceAll(' ', '-');
}

export function wikiTitle(markdown: string): string {
  return /^# (.+)$/m.exec(markdown)?.[1]?.trim() ?? '';
}

export function wikiSummary(markdown: string): string {
  return firstParagraph(markdown.replace(/^# .+$/m, ''));
}

// The glossary entry naming a setting's key in code style; null unless exactly one does
export function glossaryEntry(glossary: string, key: string): WikiEntry | null {
  const naming = glossary
    .split(/^### /m)
    .slice(1)
    .filter((entry) => entry.includes(`\`${key}\``));
  const [entry] = naming;
  if (naming.length !== 1 || entry === undefined) return null;
  const [heading = '', ...body] = entry.split('\n');
  return { anchor: slug(heading), title: heading.trim(), summary: firstParagraph(body.join('\n')) };
}

// As plain text: links keep their words, emphasis and code marks go
function firstParagraph(markdown: string): string {
  const paragraph = markdown
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .find((block) => block !== '' && !block.startsWith('#'));
  return (paragraph ?? '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*`]/g, '')
    .replace(/\s+/g, ' ');
}
