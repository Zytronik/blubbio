import { DestroyRef, Injectable, inject } from '@angular/core';
import type { GameEdit } from '@blubbio/game';
import { SocketService } from '../rooms/socket.service';

type ApplyEdit = (edit: GameEdit) => void;

@Injectable({ providedIn: 'root' })
export class SoloEdits {
  private apply: ApplyEdit | null = null;

  constructor() {
    inject(SocketService).socket.on('solo:edit', (edit) => this.apply?.(edit));
  }

  receive(apply: ApplyEdit): void {
    this.apply = apply;
    inject(DestroyRef).onDestroy(() => {
      if (this.apply === apply) this.apply = null;
    });
  }
}
