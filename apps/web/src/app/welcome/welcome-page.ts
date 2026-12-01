import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  type AbstractControl,
  type ValidationErrors,
} from '@angular/forms';
import { Router } from '@angular/router';
import {
  ACCOUNT_FIELD_ERRORS,
  EMAIL_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  SUPPORT_EMAIL,
  USERNAME_MAX_LENGTH,
  isValidEmail,
  isValidGuestName,
  isValidPassword,
  normalizeEmail,
  normalizeUsername,
  usernameError,
} from '@blubbio/shared';
import { css } from 'styled-system/css';
import { AuthApiService } from '../auth/auth-api.service';
import { AuthStore } from '../auth/auth.store';
import { errorMessage } from '../core/error-message';
import { FormButton } from '../forms/form-button';
import { FieldControl, FormField } from '../forms/form-field';
import { checkForm, required, rule, ruleWithMessage } from '../forms/validators';
import { ToastStore } from '../layout/toast.store';
import { AuthPanel } from './auth-panel';

/** First the name; whether it's taken decides between logging in and claiming it. */
type Step = 'username' | 'login' | 'register' | 'forgot';

function matchesPassword(control: AbstractControl<string>): ValidationErrors | null {
  const password: unknown = control.parent?.get('password')?.value;
  return control.value === password ? null : { rule: ACCOUNT_FIELD_ERRORS.passwordRepeat };
}

/**
 * Before the game: log in, claim a free username, or play as a guest under the typed name. There
 * are no spectators, so every page but this one and the reset link needs a session.
 */
@Component({
  selector: 'app-welcome-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, AuthPanel, FormField, FieldControl, FormButton],
  templateUrl: './welcome-page.html',
})
export class WelcomePage {
  /** Where the player wanted to go before they were sent here */
  readonly returnUrl = input<string>();

  protected readonly auth = inject(AuthStore);
  private readonly api = inject(AuthApiService);
  private readonly toasts = inject(ToastStore);
  private readonly router = inject(Router);

  protected readonly step = signal<Step>('username');
  protected readonly checking = signal(false);
  protected readonly supportEmail = SUPPORT_EMAIL;
  protected readonly limits = {
    username: USERNAME_MAX_LENGTH,
    password: PASSWORD_MAX_LENGTH,
    email: EMAIL_MAX_LENGTH,
  };

  protected readonly usernameForm = new FormGroup({
    username: new FormControl('', {
      nonNullable: true,
      validators: [required('Enter a username.'), ruleWithMessage(usernameError)],
    }),
  });

  protected readonly loginForm = new FormGroup({
    password: new FormControl('', {
      nonNullable: true,
      validators: required('Enter your password.'),
    }),
  });

  protected readonly registerForm = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: rule<string>(
        (value) => value.trim() === '' || isValidEmail(value),
        ACCOUNT_FIELD_ERRORS.email,
      ),
    }),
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
    actions: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    link: css({ color: 'accent.default', textDecoration: 'underline' }),
  };

  protected username(): string {
    return normalizeUsername(this.usernameForm.controls.username.value);
  }

  protected mailtoSupport(): string {
    const subject = encodeURIComponent(`Password reset for ${this.username()}`);
    return `mailto:${SUPPORT_EMAIL}?subject=${subject}`;
  }

  /** Login if the name is taken, sign-up if it's free. */
  protected async continue(): Promise<void> {
    if (!checkForm(this.usernameForm)) return;
    this.checking.set(true);
    try {
      const { available } = await this.api.usernameAvailability(this.username());
      this.go(available ? 'register' : 'login');
    } catch (error: unknown) {
      this.toasts.error(errorMessage(error));
    } finally {
      this.checking.set(false);
    }
  }

  protected async playAsGuest(): Promise<void> {
    const name = this.usernameForm.controls.username.value.trim();
    if (!isValidGuestName(name)) {
      this.toasts.error(ACCOUNT_FIELD_ERRORS.guestName);
      return;
    }
    if (await this.auth.playAsGuest({ name: name === '' ? null : name })) {
      this.toasts.success(`Playing as ${this.auth.user()?.username ?? 'guest'}.`);
      await this.enter();
    }
  }

  protected async login(): Promise<void> {
    if (!checkForm(this.loginForm)) return;
    const loggedIn = await this.auth.login({
      username: this.username(),
      password: this.loginForm.controls.password.value,
    });
    if (loggedIn) {
      this.toasts.success(`Welcome back, ${this.auth.user()?.username ?? this.username()}!`);
      await this.enter();
    }
  }

  protected async register(): Promise<void> {
    // The repeat's check depends on the password, which may have changed since.
    this.registerForm.controls.repeat.updateValueAndValidity();
    if (!checkForm(this.registerForm)) return;
    const { email, password } = this.registerForm.getRawValue();
    const registered = await this.auth.register({
      username: this.username(),
      password,
      email: normalizeEmail(email),
    });
    if (registered) {
      this.toasts.success(`Welcome, ${this.username()}!`);
      await this.enter();
    }
  }

  protected go(step: Step): void {
    if (step === 'username') {
      this.loginForm.reset();
      this.registerForm.reset();
    }
    this.step.set(step);
  }

  private async enter(): Promise<void> {
    const target = this.returnUrl();
    // Only paths inside the game, never another site.
    const safe = target && target.startsWith('/') && !target.startsWith('//') ? target : '/';
    await this.router.navigateByUrl(safe);
  }
}
