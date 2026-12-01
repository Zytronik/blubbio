import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Toaster } from './layout/toaster';
import { UserBadge } from './layout/user-badge';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, Toaster, UserBadge],
  template: `
    <app-user-badge />
    <router-outlet />
    <app-toaster />
  `,
})
export class App {}
