import { Injectable, inject } from '@angular/core';
import { ActiveGameService } from '../game/active-game.service';
import { SocketService } from '../rooms/socket.service';
import { ToastStore } from '../toasts/toast.store';

// A toast when a friend comes online, unless the player is in a game
@Injectable({ providedIn: 'root' })
export class FriendAlerts {
  constructor() {
    const activeGame = inject(ActiveGameService);
    const toasts = inject(ToastStore);
    inject(SocketService).socket.on('friend:online', (username) => {
      if (!activeGame.playing()) toasts.success(`${username} is online.`);
    });
  }
}
