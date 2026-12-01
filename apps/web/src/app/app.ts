import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Toaster } from './layout/toaster';
import { UserBadge } from './layout/user-badge';
import { WhatsNew } from './patch-notes/whats-new';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, Toaster, UserBadge, WhatsNew],
  template: `
    <app-user-badge />
    <router-outlet />
    <app-whats-new />
    <app-toaster />
  `,
})
export class App {}
