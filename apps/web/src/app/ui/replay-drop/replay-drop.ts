import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { REPLAY_FILE_EXTENSION } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { AuthStore } from '../../core/auth/auth.store';
import { ReplayFileStore } from '../../core/replays/replay-file.store';
import { ToastStore } from '../../core/toasts/toast.store';

function carriesFiles(event: DragEvent): boolean {
  return event.dataTransfer?.types.includes('Files') ?? false;
}

// A replay file dropped anywhere opens it.
@Component({
  selector: 'app-replay-drop',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:dragenter)': 'enter($event)',
    '(window:dragover)': 'over($event)',
    '(window:dragleave)': 'leave()',
    '(window:drop)': 'drop($event)',
  },
  template: `
    @if (dragging()) {
      <div [class]="styles.overlay" aria-hidden="true">
        <p [class]="styles.text">Drop a replay file to watch it</p>
      </div>
    }
  `,
})
export class ReplayDrop {
  private readonly auth = inject(AuthStore);
  private readonly files = inject(ReplayFileStore);
  private readonly toasts = inject(ToastStore);
  protected readonly dragging = signal(false);
  // Every element entered fires its own enter and leave: 0 is outside the window.
  private depth = 0;

  protected readonly styles = {
    overlay: css({
      pos: 'fixed',
      inset: '0',
      zIndex: 'overlay',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      layerStyle: 'backdrop',
      pointerEvents: 'none',
    }),
    text: css({ textStyle: 'heading.screen', color: 'fg.default' }),
  };

  protected enter(event: DragEvent): void {
    if (!this.auth.isAuthenticated() || !carriesFiles(event)) return;
    this.depth++;
    this.dragging.set(true);
  }

  protected over(event: DragEvent): void {
    if (!this.dragging()) return;
    // Without this the browser opens the file itself.
    event.preventDefault();
  }

  protected leave(): void {
    if (!this.dragging()) return;
    this.depth = Math.max(0, this.depth - 1);
    if (this.depth === 0) this.dragging.set(false);
  }

  protected drop(event: DragEvent): void {
    if (!this.dragging()) return;
    event.preventDefault();
    this.depth = 0;
    this.dragging.set(false);
    const file = event.dataTransfer?.files[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(REPLAY_FILE_EXTENSION)) {
      this.toasts.error(`Only blubb.io replay files (${REPLAY_FILE_EXTENSION}) open here.`);
      return;
    }
    void this.files.open(file);
  }
}
