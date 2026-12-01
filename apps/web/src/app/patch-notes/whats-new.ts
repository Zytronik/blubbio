import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { APP_VERSION } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { FormButton } from '../forms/form-button';
import { Dialog } from '../ui/dialog';
import { PatchNoteView } from '../ui/patch-note';
import { PATCH_NOTES } from './patch-notes';

const SEEN_KEY = 'blubbio.seenVersion';

function readSeen(): string | null {
  try {
    return localStorage.getItem(SEEN_KEY);
  } catch {
    return null;
  }
}

function writeSeen(version: string): void {
  try {
    localStorage.setItem(SEEN_KEY, version);
  } catch {
    // Storage off: the dialog comes back next visit, nothing worse.
  }
}

/**
 * The latest patch notes, once per release for returning players. A first visit only remembers
 * the version: new players don't need to know what changed.
 */
@Component({
  selector: 'app-whats-new',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Dialog, PatchNoteView, FormButton, RouterLink],
  template: `
    @if (latest; as note) {
      <app-dialog [open]="open()" title="What's new" (closed)="close()">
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
  /** Only this release's: an older top entry means the build has no notes for it. */
  protected readonly latest = PATCH_NOTES[0]?.version === APP_VERSION ? PATCH_NOTES[0] : null;
  protected readonly open = signal(this.shouldOpen());
  protected readonly actions = css({ display: 'flex', flexWrap: 'wrap', gap: 'field' });

  protected close(): void {
    writeSeen(APP_VERSION);
    this.open.set(false);
  }

  private shouldOpen(): boolean {
    const seen = readSeen();
    if (seen === null) writeSeen(APP_VERSION);
    return this.latest !== null && seen !== null && seen !== APP_VERSION;
  }
}
