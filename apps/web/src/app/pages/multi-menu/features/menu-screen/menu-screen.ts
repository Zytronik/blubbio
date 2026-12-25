import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { link } from 'styled-system/recipes';
import { MenuSound } from '../../../../core/audio/menu-sound';
import { type PageMode, Screen } from '../../../../ui/screen/screen';

export interface MenuLink {
  label: string;
  path: string;
  text?: string;
  back?: boolean;
}

@Component({
  selector: 'app-menu-screen',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MenuSound, Screen],
  host: { '[attr.title]': 'null' },
  template: `
    <app-screen [title]="title()" [mode]="mode()" [backKey]="backTarget()">
      @if (links().length > 0) {
        <nav [class]="styles.links" aria-label="Go to">
          @for (link of links(); track link.path) {
            <div [class]="styles.entry">
              <a
                [routerLink]="link.path"
                [class]="styles.link"
                [appMenuSound]="link.back ? 'back' : 'front'"
                >{{ link.label }}</a
              >
              @if (link.text; as about) {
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

  protected readonly backTarget = computed(
    () => this.links().find((item) => item.back)?.path ?? null,
  );

  protected readonly styles = {
    links: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    entry: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    about: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    link: link(),
  };
}
