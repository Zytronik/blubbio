import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { link } from 'styled-system/recipes';
import { MenuSound } from '../../core/audio/menu-sound';
import { type PageMode, Screen } from '../../ui/screen/screen';

export interface PageLink {
  label: string;
  path: string;
  back?: boolean;
}

@Component({
  selector: 'app-page-placeholder',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MenuSound, Screen],
  template: `
    <app-screen [title]="title()" [mode]="mode()" [backKey]="backPath()">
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

  protected readonly backPath = computed(
    () => this.links().find((item) => item.back)?.path ?? null,
  );

  protected readonly styles = {
    note: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    links: css({ display: 'flex', flexWrap: 'wrap', gap: 'stack' }),
    link: link(),
  };
}
