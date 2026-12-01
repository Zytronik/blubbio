import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { css } from 'styled-system/css';
import { link } from 'styled-system/recipes';

/** For the content of an `<app-auth-panel>` */
export const AUTH_STYLES = {
  text: css({ textStyle: 'body.default', layerStyle: 'muted' }),
  name: css({ color: 'fg.default', fontWeight: 'bold' }),
  form: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
  actions: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
  link: link({ tone: 'inline' }),
};

/** The centered panel the welcome and reset screens put their forms in. */
@Component({
  selector: 'app-auth-panel',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <main [class]="styles.page">
      <section [class]="styles.panel">
        <h1 [class]="styles.title">{{ title() }}</h1>
        <ng-content />
      </section>
    </main>
  `,
})
export class AuthPanel {
  readonly title = input.required<string>();

  protected readonly styles = {
    page: css({ display: 'grid', placeItems: 'center', minH: 'screen', p: 'gutter' }),
    panel: css({
      display: 'flex',
      flexDir: 'column',
      gap: 'stack',
      w: 'full',
      maxW: 'panel',
      p: 'section',
      bg: 'bg.surface',
      rounded: 'md',
      shadow: 'raised',
      animation: 'fadeIn',
    }),
    title: css({ textStyle: 'heading.screen' }),
  };
}
