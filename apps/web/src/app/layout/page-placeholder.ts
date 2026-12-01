import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { link } from 'styled-system/recipes';
import { MenuSound } from '../audio/menu-sound';
import { type PageMode, Screen } from './screen';

export interface PageLink {
  label: string;
  path: string;
  /** Goes back a level: plays the back sound */
  back?: boolean;
}

/**
 * Stand-in for a screen that isn't built yet: its name, the actions projected into it, and links
 * to where it leads, so every screen can be reached. Goes away screen by screen.
 */
@Component({
  selector: 'app-page-placeholder',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MenuSound, Screen],
  template: `
    <app-screen [title]="title()" [mode]="mode()">
      <p [class]="styles.note">Not built yet.</p>
      <ng-content />
      @if (links().length > 0) {
        <nav [class]="styles.links" aria-label="Go to">
          @for (link of links(); track link.path) {
            <a
              [routerLink]="link.path"
              [class]="styles.link"
              [appMenuSound]="link.back ? 'back' : 'front'"
              >{{ link.label }}</a
            >
          }
        </nav>
      }
    </app-screen>
  `,
})
export class PagePlaceholder {
  readonly title = input.required<string>();
  readonly mode = input<PageMode>('menu');
  readonly links = input<PageLink[]>([]);

  protected readonly styles = {
    note: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    links: css({ display: 'flex', flexWrap: 'wrap', gap: 'stack' }),
    link: link(),
  };
}
