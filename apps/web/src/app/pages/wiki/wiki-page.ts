import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  input,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { link } from 'styled-system/recipes';
import { MenuSound } from '../../core/audio/menu-sound';
import { wikiPage } from '../../core/wiki/wiki-pages';
import { WikiSettingsStore } from '../../core/wiki/wiki-settings.store';
import { renderWiki } from './render-wiki';

@Component({
  selector: 'app-wiki-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MenuSound],
  template: `
    <main [class]="styles.main">
      @if (html(); as html) {
        <article [class]="styles.content" [innerHTML]="html" (click)="follow($event)"></article>
      } @else {
        <h1 [class]="styles.title">No such page</h1>
        <p [class]="styles.muted">The wiki has no page called "{{ page() }}".</p>
      }
      <a routerLink="/wiki" appMenuSound="back" [class]="styles.back">Back to the wiki</a>
    </main>
  `,
})
export class WikiPage {
  readonly page = input.required<string>();

  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly settings = inject(WikiSettingsStore);
  private readonly fragment = toSignal(inject(ActivatedRoute).fragment, { initialValue: null });

  // Our own files from the repo, built in: trusted, and Angular's sanitizer would drop the
  // headings' ids that anchors need.
  protected readonly html = computed<SafeHtml | null>(() => {
    const entry = wikiPage(this.page());
    return entry
      ? this.sanitizer.bypassSecurityTrustHtml(renderWiki(this.settings.fill(entry.markdown)))
      : null;
  });

  constructor() {
    afterRenderEffect(() => {
      this.page();
      const id = this.fragment();
      const target = id ? this.host.nativeElement.querySelector(`#${CSS.escape(id)}`) : null;
      if (target) target.scrollIntoView();
      else window.scrollTo(0, 0);
    });
  }

  // Links between pages stay in the app instead of loading it again.
  protected follow(event: MouseEvent): void {
    const anchor = event.target instanceof Element ? event.target.closest('a') : null;
    const href = anchor?.getAttribute('href');
    if (!href?.startsWith('/wiki/') || event.button !== 0) return;
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    void this.router.navigateByUrl(href);
  }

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
    muted: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    back: link(),
    content: css({ display: 'flex', flexDir: 'column', gap: 'stack', textStyle: 'body.default' }),
  };
}
