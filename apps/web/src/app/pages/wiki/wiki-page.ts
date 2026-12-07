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
import { ActivatedRoute, Router } from '@angular/router';
import { css } from 'styled-system/css';
import { AudioService } from '../../core/audio/audio.service';
import { wikiPage } from '../../core/wiki/wiki-pages';
import { WikiSettingsStore } from '../../core/wiki/wiki-settings.store';
import { Screen } from '../../ui/screen/screen';
import { renderWiki } from './render-wiki';

function linkAt(target: EventTarget | null): HTMLAnchorElement | null {
  return target instanceof Element ? target.closest('a') : null;
}

@Component({
  selector: 'app-wiki-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen],
  template: `
    <app-screen [title]="entry()?.title ?? 'No such page'" mode="reading" back="/wiki">
      @if (html(); as html) {
        <article
          [class]="styles.content"
          [innerHTML]="html"
          (click)="follow($event)"
          (mouseover)="hover($event)"
        ></article>
      } @else {
        <p [class]="styles.muted">The wiki has no page called "{{ page() }}".</p>
      }
    </app-screen>
  `,
})
export class WikiPage {
  readonly page = input.required<string>();

  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly audio = inject(AudioService);
  private readonly settings = inject(WikiSettingsStore);
  private readonly fragment = toSignal(inject(ActivatedRoute).fragment, { initialValue: null });

  protected readonly entry = computed(() => wikiPage(this.page()) ?? null);
  protected readonly html = computed<SafeHtml | null>(() => {
    const entry = this.entry();
    return entry
      ? this.sanitizer.bypassSecurityTrustHtml(renderWiki(this.settings.fill(entry.body)))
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

  protected hover(event: MouseEvent): void {
    const anchor = linkAt(event.target);
    if (anchor !== null && !anchor.contains(linkAt(event.relatedTarget))) {
      this.audio.play('menuHover');
    }
  }

  protected follow(event: MouseEvent): void {
    const anchor = linkAt(event.target);
    if (anchor !== null) this.audio.play('menuFront');
    const href = anchor?.getAttribute('href');
    if (!href?.startsWith('/wiki/') || event.button !== 0) return;
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    void this.router.navigateByUrl(href);
  }

  protected readonly styles = {
    muted: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    content: css({ display: 'flex', flexDir: 'column', gap: 'stack', textStyle: 'body.default' }),
  };
}
