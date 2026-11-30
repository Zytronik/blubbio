import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { APP_NAME, APP_VERSION } from '@blubbio/shared';
import { css } from 'styled-system/css';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet],
  template: `
    <main [class]="styles.main">
      <h1 [class]="styles.title">{{ name }}</h1>
      <p [class]="styles.version">v{{ version }}</p>
    </main>
    <router-outlet />
  `,
})
export class App {
  protected readonly name = APP_NAME;
  protected readonly version = APP_VERSION;

  protected readonly styles = {
    main: css({
      display: 'grid',
      placeContent: 'center',
      justifyItems: 'center',
      gap: 'field',
      minH: 'screen',
      p: 'gutter',
    }),
    title: css({ textStyle: 'heading.hero' }),
    version: css({ textStyle: 'body.small', layerStyle: 'muted' }),
  };
}
