import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_VERSION, type PatchNote } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { FormButton } from '../../ui/form-button/form-button';
import { Dialog } from '../dialog/dialog';
import { PatchNoteView } from '../../ui/patch-note/patch-note';
import { readText, writeText } from '../../core/storage/storage';

const SEEN_KEY = 'blubbio.seenVersion';

@Component({
  selector: 'app-whats-new',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Dialog, PatchNoteView, FormButton, RouterLink],
  template: `
    @if (note(); as note) {
      <app-dialog [open]="true" title="What's new" (closed)="close()">
        <app-patch-note [note]="note" />
        <div [class]="actions">
          <button type="button" appButton (click)="close()">Got it!</button>
          <a routerLink="/patch-notes" appButton tone="ghost" (click)="close()">All patch notes</a>
        </div>
      </app-dialog>
    }
  `,
})
export class WhatsNew {
  protected readonly note = signal<PatchNote | null>(null);
  protected readonly actions = css({ display: 'flex', flexWrap: 'wrap', gap: 'field' });

  constructor() {
    const seen = readText(SEEN_KEY);
    if (seen === null) writeText(SEEN_KEY, APP_VERSION);
    else if (seen !== APP_VERSION) void this.showLatest();
  }

  protected close(): void {
    writeText(SEEN_KEY, APP_VERSION);
    this.note.set(null);
  }

  private async showLatest(): Promise<void> {
    const { PATCH_NOTES } = await import('../../core/patch-notes/patch-notes');
    this.note.set(PATCH_NOTES.find(({ version }) => version === APP_VERSION) ?? null);
  }
}
