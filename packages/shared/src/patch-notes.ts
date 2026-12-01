/** One release, as players see it in the game */
export interface PatchNote {
  /** `1.2.0` */
  version: string;
  /** `2026-12-01`, or `null` when the changelog has none */
  date: string | null;
  sections: PatchNoteSection[];
}

export interface PatchNoteSection {
  title: string;
  entries: string[];
}

/** release-please's sections that players care about, under friendlier titles. Others are left out. */
const SECTION_TITLES: Readonly<Record<string, string>> = {
  Features: 'New',
  'Bug Fixes': 'Fixed',
  Performance: 'Faster',
};

/** `## 1.0.0 (2026-12-01)` or `## [1.1.0](compare-url) (2026-12-02)` */
const VERSION_LINE =
  /^##\s+\[?(\d+\.\d+\.\d+[^\]\s]*)\]?(?:\([^)]*\))?\s*(?:\((\d{4}-\d{2}-\d{2})\))?/;
const SECTION_LINE = /^###\s+(.+)$/;
const ENTRY_LINE = /^\*\s+(.+)$/;

/**
 * `* **api:** redirect the bare domain ([#117](…)) ([0f94cca](…))` → `Redirect the bare domain`:
 * without the scope and the links to issues and commits.
 */
function cleanEntry(text: string): string {
  const plain = text
    .replace(/^\*\*[^*]+:\*\*\s*/, '')
    .replace(/\s*\(\[[^\]]*\]\([^)]*\)\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .trim();
  return plain.charAt(0).toUpperCase() + plain.slice(1);
}

/**
 * The patch notes in release-please's `CHANGELOG.md`, newest first. Versions without anything for
 * players (only refactoring, say) are left out.
 */
export function parseChangelog(markdown: string): PatchNote[] {
  const notes: PatchNote[] = [];
  let note: PatchNote | null = null;
  let section: PatchNoteSection | null = null;

  for (const raw of markdown.split('\n')) {
    const line = raw.trim();

    const version = VERSION_LINE.exec(line);
    if (version) {
      note = { version: version[1] ?? '', date: version[2] ?? null, sections: [] };
      notes.push(note);
      section = null;
      continue;
    }

    const heading = SECTION_LINE.exec(line);
    if (heading) {
      const title = SECTION_TITLES[(heading[1] ?? '').trim()];
      section = note && title ? { title, entries: [] } : null;
      if (note && section) note.sections.push(section);
      continue;
    }

    const entry = ENTRY_LINE.exec(line);
    if (entry && section) section.entries.push(cleanEntry(entry[1] ?? ''));
  }

  return notes
    .map((parsed) => ({
      ...parsed,
      sections: parsed.sections.filter((part) => part.entries.length > 0),
    }))
    .filter((parsed) => parsed.sections.length > 0);
}
