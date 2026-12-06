import type { GameSettings } from '@blubbio/game';
import { type SettingKey, SETTING_FIELDS, settingValue } from './game-settings';
import { GAME_MODES, type GameMode, type Variant, defaultVariant, isVariantOf } from './games';
import { isOneOf } from './guards';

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

// A setting a page shows as it is now: `{mode.key}` (the mode's default variant) or
// `{mode/variant.key}`, filled in from the live settings, so the page never goes stale.
const PLACEHOLDER = /\{(\w+)(?:\/(\w+))?\.(\w+)\}/g;

export interface WikiSetting {
  mode: GameMode;
  variant: Variant;
  key: SettingKey;
}

export function wikiSetting(placeholder: string): WikiSetting | null {
  const [, mode, variant, key] = new RegExp(PLACEHOLDER.source).exec(placeholder) ?? [];
  if (!isOneOf(GAME_MODES, mode)) return null;
  const chosen = variant ?? defaultVariant(mode);
  if (!isVariantOf(mode, chosen) || !SETTING_FIELDS.some((field) => field.key === key)) return null;
  return { mode, variant: chosen, key: key as SettingKey };
}

export function wikiSettings(markdown: string): WikiSetting[] {
  return [...markdown.matchAll(PLACEHOLDER)]
    .map(([placeholder]) => wikiSetting(placeholder))
    .filter((setting) => setting !== null);
}

// `settingsOf` gives a variant's settings, or null while they aren't known: those show as "…".
export function fillWiki(
  markdown: string,
  settingsOf: (mode: GameMode, variant: Variant) => GameSettings | null,
): string {
  return markdown.replace(PLACEHOLDER, (placeholder) => {
    const setting = wikiSetting(placeholder);
    if (!setting) return placeholder;
    const settings = settingsOf(setting.mode, setting.variant);
    return settings ? settingText(setting.key, settingValue(settings, setting.key)) : '…';
  });
}

function clock(ms: number): string {
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function duration(ms: number): string {
  const seconds = Math.round(ms / 1000);
  if (seconds % 60 !== 0) return `${seconds} seconds`;
  return seconds === 60 ? '1 minute' : `${seconds / 60} minutes`;
}

function settingText(key: SettingKey, value: unknown): string {
  if (key === 'timeLimit' && typeof value === 'number') return duration(value);
  if (key === 'headStarts' && Array.isArray(value)) {
    const times = value.map((at: number) => clock(at));
    return times.length > 1
      ? `${times.slice(0, -1).join(', ')} or ${times.at(-1)}`
      : (times[0] ?? '');
  }
  return String(value);
}
