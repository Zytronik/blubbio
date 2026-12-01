import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { css } from 'styled-system/css';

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
      boxShadow: 'raised',
      animation: 'fadeIn',
    }),
    title: css({ textStyle: 'heading.screen' }),
  };
}
