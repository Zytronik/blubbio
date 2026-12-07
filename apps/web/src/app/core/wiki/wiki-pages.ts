import { wikiBody, wikiSummary, wikiTitle } from '@blubbio/shared';
import aiming from '../../../../../../wiki/aiming.md';
import board from '../../../../../../wiki/board.md';
import burningBubbles from '../../../../../../wiki/burning-bubbles.md';
import clearing from '../../../../../../wiki/clearing.md';
import combo from '../../../../../../wiki/combo.md';
import garbage from '../../../../../../wiki/garbage.md';
import glossary from '../../../../../../wiki/glossary.md';
import highscore from '../../../../../../wiki/highscore.md';
import history from '../../../../../../wiki/history.md';
import messiness from '../../../../../../wiki/messiness.md';
import queue from '../../../../../../wiki/queue.md';
import rainbowMeter from '../../../../../../wiki/rainbow-meter.md';
import sprint from '../../../../../../wiki/sprint.md';
import survival from '../../../../../../wiki/survival.md';
import versus from '../../../../../../wiki/versus.md';

export const WIKI_GROUPS = ['Basics', 'Garbage', 'Mechanics', 'Modes', 'Reference'] as const;
type WikiGroup = (typeof WIKI_GROUPS)[number];

export interface WikiPage {
  slug: string;
  group: WikiGroup;
  title: string;
  summary: string;
  markdown: string;
  body: string;
}

function page(slug: string, group: WikiGroup, markdown: string): WikiPage {
  return {
    slug,
    group,
    title: wikiTitle(markdown),
    summary: wikiSummary(markdown),
    markdown,
    body: wikiBody(markdown),
  };
}

export const WIKI_PAGES: readonly WikiPage[] = [
  page('board', 'Basics', board),
  page('aiming', 'Basics', aiming),
  page('clearing', 'Basics', clearing),
  page('queue', 'Basics', queue),
  page('garbage', 'Garbage', garbage),
  page('combo', 'Garbage', combo),
  page('messiness', 'Garbage', messiness),
  page('burning-bubbles', 'Mechanics', burningBubbles),
  page('rainbow-meter', 'Mechanics', rainbowMeter),
  page('sprint', 'Modes', sprint),
  page('highscore', 'Modes', highscore),
  page('survival', 'Modes', survival),
  page('versus', 'Modes', versus),
  page('glossary', 'Reference', glossary),
  page('history', 'Reference', history),
];

export function wikiPage(slug: string): WikiPage | undefined {
  return WIKI_PAGES.find((entry) => entry.slug === slug);
}
