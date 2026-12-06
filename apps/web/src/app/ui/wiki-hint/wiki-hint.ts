import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { type SettingKey, glossaryEntry } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { wikiPage } from '../../core/wiki/wiki-pages';
import { WikiSettingsStore } from '../../core/wiki/wiki-settings.store';

interface HintTarget {
  page: string;
  anchor: string | undefined;
  title: string;
  summary: string;
}

let hints = 0;

// A ? linking to a wiki page, or to a setting's glossary entry, with its short form on hover or
// focus.
@Component({
  selector: 'app-wiki-hint',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink],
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
  readonly page = input<string>();
  readonly setting = input<SettingKey>();

  private readonly settings = inject(WikiSettingsStore);
  protected readonly shown = signal(false);
  protected readonly tipId = `wiki-hint-${++hints}`;

  protected readonly target = computed<HintTarget | null>(() => {
    const setting = this.setting();
    if (setting !== undefined) {
      const glossary = wikiPage('glossary');
      const entry = glossary ? glossaryEntry(glossary.markdown, setting) : null;
      return entry && { page: 'glossary', ...entry, summary: this.settings.fill(entry.summary) };
    }
    const page = wikiPage(this.page() ?? '');
    return page
      ? { ...page, page: page.slug, anchor: undefined, summary: this.settings.fill(page.summary) }
      : null;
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
    // Beside the ?, where it sits in the line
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
