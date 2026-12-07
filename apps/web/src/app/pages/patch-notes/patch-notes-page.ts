import { ChangeDetectionStrategy, Component } from '@angular/core';
import { css } from 'styled-system/css';
import { PATCH_NOTES } from '../../core/patch-notes/patch-notes';
import { PatchNoteView } from '../../ui/patch-note/patch-note';
import { Screen } from '../../ui/screen/screen';

@Component({
  selector: 'app-patch-notes-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [PatchNoteView, Screen],
  template: `
    <app-screen title="Patch notes" mode="reading" back="/">
      @for (note of notes; track note.version) {
        <app-patch-note [note]="note" />
      } @empty {
        <p [class]="styles.muted">No patch notes yet.</p>
      }
    </app-screen>
  `,
})
export class PatchNotesPage {
  protected readonly notes = PATCH_NOTES;

  protected readonly styles = {
    muted: css({ textStyle: 'body.default', layerStyle: 'muted' }),
  };
}
