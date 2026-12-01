import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  signal,
  type OnInit,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  type AbstractControl,
  type ValidationErrors,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  ACCOUNT_FIELD_ERRORS,
  PASSWORD_MAX_LENGTH,
  SUPPORT_EMAIL,
  isValidPassword,
} from '@blubbio/shared';
import { css } from 'styled-system/css';
import { AuthApiService } from '../auth/auth-api.service';
import { AuthStore } from '../auth/auth.store';
import { errorMessage } from '../core/error-message';
import { FormButton } from '../forms/form-button';
import { FieldControl, FormField } from '../forms/form-field';
import { checkForm, rule } from '../forms/validators';
import { ToastStore } from '../layout/toast.store';
import { AuthPanel } from './auth-panel';

function matchesPassword(control: AbstractControl<string>): ValidationErrors | null {
  const password: unknown = control.parent?.get('password')?.value;
  return control.value === password ? null : { rule: ACCOUNT_FIELD_ERRORS.passwordRepeat };
}

type LinkState =
  | { status: 'checking' }
  | { status: 'valid'; username: string }
  | { status: 'invalid'; message: string };

/** `/reset-password?token=…`, the link support sends: sets a new password. */
@Component({
  selector: 'app-reset-password-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, AuthPanel, FormField, FieldControl, FormButton],
  template: `
    <app-auth-panel title="Set a new password">
      @switch (link().status) {
        @case ('checking') {
          <p [class]="styles.text" aria-busy="true">Checking your link…</p>
        }
        @case ('invalid') {
          <p [class]="styles.text">{{ invalidMessage() }}</p>
          <p [class]="styles.text">
            Write to <a [href]="'mailto:' + supportEmail" [class]="styles.link">{{ supportEmail }}</a>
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
  /** From the link's query, `?token=` */
  readonly token = input<string>();

  private readonly api = inject(AuthApiService);
  private readonly auth = inject(AuthStore);
  private readonly toasts = inject(ToastStore);
  private readonly router = inject(Router);

  protected readonly link = signal<LinkState>({ status: 'checking' });
  protected readonly saving = signal(false);
  protected readonly supportEmail = SUPPORT_EMAIL;
  protected readonly maxLength = PASSWORD_MAX_LENGTH;

  protected readonly form = new FormGroup({
    password: new FormControl('', {
      nonNullable: true,
      validators: rule(isValidPassword, ACCOUNT_FIELD_ERRORS.password),
    }),
    repeat: new FormControl('', { nonNullable: true, validators: matchesPassword }),
  });

  protected readonly styles = {
    text: css({ textStyle: 'body.default', layerStyle: 'muted' }),
    name: css({ color: 'fg.default', fontWeight: 'bold' }),
    form: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    link: css({ color: 'accent.default', textDecoration: 'underline' }),
  };

  async ngOnInit(): Promise<void> {
    const token = this.token();
    if (!token) {
      this.link.set({ status: 'invalid', message: 'This link has no reset token.' });
      return;
    }
    try {
      const { username } = await this.api.checkPasswordReset(token);
      this.link.set({ status: 'valid', username });
    } catch (error: unknown) {
      this.link.set({ status: 'invalid', message: errorMessage(error) });
    }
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
    this.form.controls.repeat.updateValueAndValidity();
    if (!token || !checkForm(this.form)) return;
    this.saving.set(true);
    try {
      await this.api.resetPassword({ token, password: this.form.controls.password.value });
      // The reset ended every session, this browser's included.
      await this.auth.logout();
      this.toasts.success('Password changed. Log in with your new one.');
      await this.router.navigateByUrl('/welcome');
    } catch (error: unknown) {
      this.toasts.error(errorMessage(error));
    } finally {
      this.saving.set(false);
    }
  }
}
