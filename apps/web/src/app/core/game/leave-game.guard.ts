import { inject } from '@angular/core';
import type { CanDeactivateFn } from '@angular/router';
import { ActiveGameService } from './active-game.service';

export const leaveGameGuard: CanDeactivateFn<unknown> = () =>
  inject(ActiveGameService).confirmLeave();
