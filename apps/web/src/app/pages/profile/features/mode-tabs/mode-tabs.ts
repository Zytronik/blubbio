import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { SOLO_MODES } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { MenuSound } from '../../../../core/audio/menu-sound';
import { PLANET_COLORS } from '../../../../core/galaxy/galaxy-page';
import { LandsFrom } from '../../../../core/profiles/lands-from';
import type { Departure } from '../../../../core/profiles/profile-flight';
import { Planet } from '../../../../features/planet/planet';
import { type Ranking, RankingPlaces } from '../../../../ui/ranking-places/ranking-places';
import { CHAPTER_NAMES, type ChapterMode } from '../mode-chapter/mode-chapter';

const MODES: readonly ChapterMode[] = ['ranked', ...SOLO_MODES];

const tab = css.raw({
  pos: 'relative',
  display: 'flex',
  flexDir: { base: 'column', _wide: 'row' },
  alignItems: 'center',
  stageGap: { base: 10, _wide: 26 },
  minW: '0',
  stagePt: { base: 12, _wide: 10 },
  stagePb: { base: 12, _wide: 10 },
  stagePs: { base: 4, _wide: 28 },
  stagePe: { base: 4, _wide: 8 },
  cursor: 'pointer',
  _before: {
    content: '""',
    pos: 'absolute',
    inset: '0',
    rounded: 'mode',
    borderWidth: 'thick',
    borderStyle: 'solid',
    borderColor: 'border.subtle',
    transitionProperty: 'background-color, border-color',
    transitionDuration: 'fast',
  },
  _hover: { _before: { borderColor: 'fg.default' } },
  _selected: {
    _before: { bg: 'bg.surface', borderColor: '[var(--planet)]' },
    _hover: { _before: { borderColor: '[var(--planet)]' } },
  },
});
const words = css.raw({
  pos: 'relative',
  display: 'flex',
  flexDir: 'column',
  alignItems: { base: 'center', _wide: 'flex-start' },
  stageGap: 2,
  minW: '0',
  whiteSpace: 'nowrap',
});

@Component({
  selector: 'app-mode-tabs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [LandsFrom, MenuSound, Planet, RankingPlaces],
  host: { role: 'tablist', 'aria-label': 'Game modes', '[class]': 'styles.root' },
  template: `
    @for (mode of modes; track mode; let index = $index) {
      <button
        type="button"
        role="tab"
        appMenuSound
        [id]="'mode-tab-' + mode"
        [attr.aria-selected]="mode === selected()"
        [tabIndex]="mode === (selected() ?? modes[0]) ? 0 : -1"
        [class]="colors[mode] + ' ' + (arrivesFrom() ? styles.arrivingTab : styles.tab)"
        (click)="selected.set(mode)"
        (keydown.arrowRight)="pick(index + 1)"
        (keydown.arrowLeft)="pick(index - 1)"
      >
        <span [appLandsFrom]="arrivesFrom()?.get(mode) ?? null" [depth]="1" [class]="styles.planet"
          ><app-planet [name]="mode"
        /></span>
        <span [class]="arrivesFrom() ? styles.arrivingWords : styles.words">
          <span [class]="styles.name">{{ names[mode] }}</span>
          <span [class]="styles.place">
            @if (rankings(); as places) {
              @if (places[mode]; as ranking) {
                @if (ranking.globalPlace === null) {
                  Unranked
                } @else {
                  <app-ranking-places [ranking]="ranking" [compact]="true" />
                }
              } @else {
                Not played
              }
            } @else {
              &nbsp;
            }
          </span>
        </span>
      </button>
    }
  `,
})
export class ModeTabs {
  readonly rankings = input.required<Readonly<Record<ChapterMode, Ranking | null>> | null>();
  readonly arrivesFrom = input<Departure['from'] | null>(null);
  readonly selected = model.required<ChapterMode | null>();

  protected readonly modes = MODES;
  protected readonly names = CHAPTER_NAMES;
  protected readonly colors = PLANET_COLORS;

  protected readonly styles = {
    root: css({
      display: 'grid',
      gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
      stageGap: { base: 8, _wide: 20 },
    }),
    tab: css(tab),
    arrivingTab: css(tab, { _before: { animationStyle: 'fadeInLater' } }),
    planet: css({
      pos: 'relative',
      flexShrink: '0',
      stageW: { base: 28, _wide: 34 },
      stageH: { base: 28, _wide: 34 },
    }),
    words: css(words),
    arrivingWords: css(words, { animationStyle: 'fadeInLater' }),
    name: css({
      textStyle: 'galaxy.action',
      fontSize: { base: 'stageDetail', sm: 'stageLabel', _wide: 'stageAction' },
    }),
    place: css({
      textStyle: 'galaxy.label',
      fontSize: { base: 'stageDetail', _wide: 'stageLabel' },
      fontVariantNumeric: 'tabular-nums',
      color: 'fg.muted',
    }),
  };

  protected pick(index: number): void {
    const mode = MODES.at(index % MODES.length);
    if (!mode) return;
    this.selected.set(mode);
    document.getElementById(`mode-tab-${mode}`)?.focus();
  }
}
