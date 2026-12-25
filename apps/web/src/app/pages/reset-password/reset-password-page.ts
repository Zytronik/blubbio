import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  signal,
  type OnInit,
} from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PASSWORD_MAX_LENGTH, SUPPORT_EMAIL } from '@blubbio/shared';
import { spinner } from 'styled-system/recipes';
import { AuthApiService } from '../../core/auth/auth-api.service';
import { AuthStore } from '../../core/auth/auth.store';
import { errorMessage } from '../../core/api/error-message';
import { FormButton } from '../../ui/form-button/form-button';
import { FieldControl, FormField } from '../../ui/form-field/form-field';
import { checkForm } from '../../core/forms/validators';
import { ToastStore } from '../../core/toasts/toast.store';
import { AUTH_STYLES, AuthPanel } from '../../ui/auth-panel/auth-panel';
import { newPasswordControls } from '../../core/forms/new-password';
import { MenuSound } from '../../core/audio/menu-sound';
import { flag } from '../../core/pending/pending';

type LinkState =
  | { status: 'checking' }
  | { status: 'valid'; username: string }
  | { status: 'invalid'; message: string };

@Component({
  selector: 'app-reset-password-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MenuSound,
    ReactiveFormsModule,
    RouterLink,
    AuthPanel,
    FormField,
    FieldControl,
    FormButton,
  ],
  template: `
    <app-auth-panel title="Set a new password">
      @switch (link().status) {
        @case ('checking') {
          <span [class]="loading" role="status" aria-label="Checking your link"></span>
        }
        @case ('invalid') {
          <p [class]="styles.text">{{ invalidMessage() }}</p>
          <p [class]="styles.text">
            Write to
            <a appMenuSound [href]="'mailto:' + supportEmail" [class]="styles.link">{{
              supportEmail
            }}</a>
            for a new one.
          </p>
          <a routerLink="/welcome" appButton tone="ghost" [block]="true">To the start</a>
        }
        @case ('valid') {
          <p [class]="styles.text">
            For <span [class]="styles.name">{{ validUsername() }}</span>. This logs you out on every
            device.
          </p>
          <form [formGroup]="form" [class]="styles.form" (ngSubmit)="save()">
            <input type="hidden" autocomplete="username" [value]="validUsername()" />
            <app-form-field label="New password">
              <input
                appFieldControl
                type="password"
                formControlName="password"
                autocomplete="new-password"
                [maxlength]="maxLength"
                autofocus
              />
            </app-form-field>
            <app-form-field label="Repeat new password">
              <input
                appFieldControl
                type="password"
                formControlName="repeat"
                autocomplete="new-password"
                [maxlength]="maxLength"
              />
            </app-form-field>
            <button type="submit" appButton [block]="true" [pending]="saving()">
              Save password
            </button>
          </form>
        }
      }
    </app-auth-panel>
  `,
})
export class ResetPasswordPage implements OnInit {
  readonly token = input<string>();

  private readonly api = inject(AuthApiService);
  private readonly auth = inject(AuthStore);
  private readonly toasts = inject(ToastStore);
  private readonly router = inject(Router);

  protected readonly link = signal<LinkState>({ status: 'checking' });
  protected readonly saving = signal(false);
  protected readonly supportEmail = SUPPORT_EMAIL;
  protected readonly maxLength = PASSWORD_MAX_LENGTH;

  protected readonly form = new FormGroup(newPasswordControls());
  protected readonly loading = spinner();
  protected readonly styles = AUTH_STYLES;

  ngOnInit(): void {
    const token = this.token();
    if (!token) {
      this.link.set({ status: 'invalid', message: 'This link has no reset token.' });
      return;
    }
    this.check(token).catch((error: unknown) =>
      this.link.set({ status: 'invalid', message: errorMessage(error) }),
    );
  }

  private async check(token: string): Promise<void> {
    const { username } = await this.api.checkPasswordReset(token);
    this.link.set({ status: 'valid', username });
  }

  protected validUsername(): string {
    const link = this.link();
    return link.status === 'valid' ? link.username : '';
  }

  protected invalidMessage(): string {
    const link = this.link();
    return link.status === 'invalid' ? link.message : '';
  }

  protected async save(): Promise<void> {
    const token = this.token();
    if (!token || !checkForm(this.form)) return;
    await this.toasts.attempt(
      flag(this.saving),
      async () => {
        await this.api.resetPassword({ token, password: this.form.controls.password.value });
        await this.auth.logout();
        this.toasts.success({
          icon: 'check',
          title: 'Password changed',
          text: 'Log in with your new one.',
        });
        await this.router.navigateByUrl('/welcome');
      },
      "Your password wasn't changed",
    );
  }
}
