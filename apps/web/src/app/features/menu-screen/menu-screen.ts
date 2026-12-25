import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { link } from 'styled-system/recipes';
import { MenuSound } from '../../core/audio/menu-sound';
import { wikiPage } from '../../core/wiki/wiki-pages';
import { WikiSettingsStore } from '../../core/wiki/wiki-settings.store';
import { type PageMode, Screen } from '../../ui/screen/screen';

export interface MenuLink {
  label: string;
  path: string;
  text?: string;
  wiki?: string;
  back?: boolean;
}

type ShownEntry = MenuLink & { about: string | null };

@Component({
  selector: 'app-menu-screen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MenuSound, Screen],
  host: { '[attr.title]': 'null' },
  template: `
    <app-screen [title]="title()" [mode]="mode()" [backKey]="backTarget()">
      @if (shown().length > 0) {
        <nav [class]="styles.links" aria-label="Go to">
          @for (link of shown(); track link.path) {
            <div [class]="styles.entry">
              <a
                [routerLink]="link.path"
                [class]="styles.link"
                [appMenuSound]="link.back ? 'back' : 'front'"
                >{{ link.label }}</a
              >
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
  readonly links = input<MenuLink[]>([]);

  private readonly wiki = inject(WikiSettingsStore);

  protected readonly shown = computed((): ShownEntry[] =>
    this.links().map((entry) => ({ ...entry, about: this.aboutOf(entry) })),
  );
  protected readonly backTarget = computed(
    () => this.links().find((item) => item.back)?.path ?? null,
  );

  protected readonly styles = {
    links: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    entry: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    about: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    link: link(),
  };

  private aboutOf({ text, wiki }: MenuLink): string | null {
    const page = wiki === undefined ? undefined : wikiPage(wiki);
    return page ? this.wiki.fill(page.summary) : (text ?? null);
  }
}
