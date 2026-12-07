import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { type SettingKey, glossaryEntry } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { wikiPage } from '../../../../core/wiki/wiki-pages';
import { WikiSettingsStore } from '../../../../core/wiki/wiki-settings.store';
import { MenuSound } from '../../../../core/audio/menu-sound';

interface HintTarget {
  page: string;
  anchor: string;
  title: string;
  summary: string;
}

let hints = 0;

@Component({
  selector: 'app-wiki-hint',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MenuSound, RouterLink],
  host: {
    '[class]': 'styles.root',
    '(mouseenter)': 'shown.set(true)',
    '(mouseleave)': 'shown.set(false)',
    '(focusin)': 'shown.set(true)',
    '(focusout)': 'shown.set(false)',
  },
  template: `
    @if (target(); as target) {
      <a
        appMenuSound
        [routerLink]="['/wiki', target.page]"
        [fragment]="target.anchor"
        [attr.aria-label]="'About ' + target.title"
        [attr.aria-describedby]="tipId"
        [class]="styles.mark"
        >?</a
      >
      <span role="tooltip" [id]="tipId" [class]="shown() ? styles.tip : styles.hidden">{{
        target.summary
      }}</span>
    }
  `,
})
export class WikiHint {
  readonly setting = input.required<SettingKey>();

  private readonly settings = inject(WikiSettingsStore);
  protected readonly shown = signal(false);
  protected readonly tipId = `wiki-hint-${++hints}`;

  protected readonly target = computed<HintTarget | null>(() => {
    const glossary = wikiPage('glossary');
    const entry = glossary ? glossaryEntry(glossary.markdown, this.setting()) : null;
    return entry && { page: 'glossary', ...entry, summary: this.settings.fill(entry.summary) };
  });

  protected readonly styles = {
    root: css({ pos: 'relative', display: 'inline-block' }),
    mark: css({
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      w: 'icon',
      h: 'icon',
      rounded: 'full',
      borderWidth: 'thin',
      borderColor: 'border.strong',
      textStyle: 'body.small',
      color: 'fg.muted',
      _hover: { color: 'fg.default', borderColor: 'accent.default' },
      _focusVisible: { layerStyle: 'focusRing' },
    }),
    hidden: css({ display: 'none' }),
    tip: css({
      pos: 'absolute',
      zIndex: 'overlay',
      w: 'max-content',
      maxW: 'panel',
      p: 'field',
      rounded: 'md',
      bg: 'bg.raised',
      shadow: 'raised',
      textStyle: 'body.small',
      color: 'fg.default',
    }),
  };
}
