import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { css, cx } from 'styled-system/css';
import { link } from 'styled-system/recipes';
import { MenuSound } from '../../core/audio/menu-sound';
import type { BackTarget } from '../../core/navigation/back-key';
import { wikiPage } from '../../core/wiki/wiki-pages';
import { WikiSettingsStore } from '../../core/wiki/wiki-settings.store';
import { type PageMode, Screen } from '../../ui/screen/screen';

interface MenuText {
  label: string;
  text?: string;
  wiki?: string;
  back?: boolean;
}

export interface MenuLink extends MenuText {
  path: string;
  action?: never;
}

interface MenuAction extends MenuText {
  action: () => void;
  path?: never;
}

export type MenuEntry = MenuLink | MenuAction;

type ShownEntry = MenuEntry & { about: string | null };

@Component({
  selector: 'app-menu-screen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MenuSound, Screen],
  host: { '[attr.title]': 'null' },
  template: `
    <app-screen [title]="title()" [mode]="mode()" [backKey]="backTarget()">
      @if (shown().length > 0) {
        <nav [class]="styles.links" aria-label="Go to">
          @for (link of shown(); track link.path ?? link.label) {
            <div [class]="styles.entry">
              @if (link.action) {
                <button
                  type="button"
                  [appMenuSound]="link.back ? 'back' : 'front'"
                  [class]="styles.action"
                  (click)="link.action()"
                >
                  {{ link.label }}
                </button>
              } @else {
                <a
                  [routerLink]="link.path"
                  [class]="styles.link"
                  [appMenuSound]="link.back ? 'back' : 'front'"
                  >{{ link.label }}</a
                >
              }
              @if (link.about; as about) {
                <p [class]="styles.about">{{ about }}</p>
              }
            </div>
          }
        </nav>
      }
    </app-screen>
  `,
})
export class MenuScreen {
  readonly title = input.required<string>();
  readonly mode = input<PageMode>('menu');
  readonly links = input<MenuEntry[]>([]);

  private readonly wiki = inject(WikiSettingsStore);

  protected readonly shown = computed((): ShownEntry[] =>
    this.links().map((entry) => ({ ...entry, about: this.aboutOf(entry) })),
  );
  protected readonly backTarget = computed((): BackTarget | null => {
    const entry = this.links().find((item) => item.back);
    return entry?.path ?? entry?.action ?? null;
  });

  protected readonly styles = {
    links: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    entry: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    about: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    link: link(),
    action: cx(link(), css({ alignSelf: 'flex-start' })),
  };

  private aboutOf({ text, wiki }: MenuEntry): string | null {
    const page = wiki === undefined ? undefined : wikiPage(wiki);
    return page ? this.wiki.fill(page.summary) : (text ?? null);
  }
}
