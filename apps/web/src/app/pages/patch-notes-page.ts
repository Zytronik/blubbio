import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { css } from 'styled-system/css';
import { link } from 'styled-system/recipes';
import { MenuSound } from '../audio/menu-sound';
import { PATCH_NOTES } from '../patch-notes/patch-notes';
import { PatchNoteView } from '../ui/patch-note';

/** Every release's notes, newest first. Open to everyone, no session needed. */
@Component({
  selector: 'app-patch-notes-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PatchNoteView, RouterLink, MenuSound],
  template: `
    <main [class]="styles.main">
      <h1 [class]="styles.title">Patch notes</h1>
      @for (note of notes; track note.version) {
        <app-patch-note [note]="note" />
      } @empty {
        <p [class]="styles.muted">No patch notes yet.</p>
      }
      <a routerLink="/" appMenuSound="back" [class]="styles.link">Back</a>
    </main>
  `,
})
export class PatchNotesPage {
  protected readonly notes = PATCH_NOTES;

  protected readonly styles = {
    main: css({
      display: 'flex',
      flexDir: 'column',
      gap: 'section',
      maxW: 'dialog',
      minH: 'screen',
      p: 'section',
    }),
    title: css({ textStyle: 'heading.screen' }),
    muted: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    link: link(),
  };
}
