import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { link } from 'styled-system/recipes';
import { MenuSound } from '../../core/audio/menu-sound';
import { WIKI_GROUPS, WIKI_PAGES } from '../../core/wiki/wiki-pages';
import { WikiSettingsStore } from '../../core/wiki/wiki-settings.store';

const GROUPS = WIKI_GROUPS.map((name) => ({
  name,
  pages: WIKI_PAGES.filter((page) => page.group === name),
}));

@Component({
  selector: 'app-wiki-index-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MenuSound],
  template: `
    <main [class]="styles.main">
      <h1 [class]="styles.title">Wiki</h1>
      <p [class]="styles.muted">
        How blubb.io plays: its modes, its mechanics and every word it uses, with why we made it
        this way.
      </p>
      @for (group of groups; track group.name) {
        <section [class]="styles.group" [attr.aria-label]="group.name">
          <h2 [class]="styles.heading">{{ group.name }}</h2>
          <ul [class]="styles.list">
            @for (page of group.pages; track page.slug) {
              <li [class]="styles.entry">
                <a [routerLink]="['/wiki', page.slug]" appMenuSound [class]="styles.link">{{
                  page.title
                }}</a>
                <span [class]="styles.muted">{{ settings.fill(page.summary) }}</span>
              </li>
            }
          </ul>
        </section>
      }
      <a routerLink="/" appMenuSound="back" [class]="styles.link">Back</a>
    </main>
  `,
})
export class WikiIndexPage {
  protected readonly settings = inject(WikiSettingsStore);
  protected readonly groups = GROUPS;

  protected readonly styles = {
    main: css({
      display: 'flex',
      flexDir: 'column',
      gap: 'section',
      maxW: 'settings',
      minH: 'screen',
      p: 'section',
    }),
    title: css({ textStyle: 'heading.screen' }),
    heading: css({ textStyle: 'heading.sub' }),
    group: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    list: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    entry: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    muted: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    link: link(),
  };
}
