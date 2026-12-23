import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Injector,
  afterNextRender,
  inject,
  input,
  signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  ACCOUNT_FIELD_ERRORS,
  EMAIL_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  SUPPORT_EMAIL,
  USERNAME_MAX_LENGTH,
  isValidEmail,
  isValidGuestName,
  normalizeEmail,
  normalizeUsername,
  usernameError,
} from '@blubbio/shared';
import { AuthApiService } from '../../core/auth/auth-api.service';
import { AuthStore } from '../../core/auth/auth.store';
import { FormButton } from '../../ui/form-button/form-button';
import { FieldControl, FormField } from '../../ui/form-field/form-field';
import { checkForm, required, rule, ruleWithMessage } from '../../core/forms/validators';
import { ToastStore } from '../../core/toasts/toast.store';
import { AUTH_STYLES, AuthPanel } from '../../ui/auth-panel/auth-panel';
import { newPasswordControls } from '../../core/forms/new-password';
import { flag } from '../../core/pending/pending';
import {
  passkeyAutofillWorks,
  passkeySignInWorks,
  stopPasskeyPrompt,
} from '../../core/auth/passkey-prompt';
import { waitingForBrowser } from '../../core/auth/browser-passkey';

type Step = 'username' | 'login' | 'register' | 'forgot';

@Component({
  selector: 'app-welcome-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, AuthPanel, FormField, FieldControl, FormButton],
  templateUrl: './welcome-page.html',
})
export class WelcomePage {
  readonly returnUrl = input<string>();

  protected readonly auth = inject(AuthStore);
  private readonly api = inject(AuthApiService);
  private readonly toasts = inject(ToastStore);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private passkeyAttempt = new AbortController();

  protected readonly step = signal<Step>('username');
  protected readonly checking = signal(false);
  protected readonly passkeys = passkeySignInWorks();
  protected readonly waitingForBrowser = waitingForBrowser;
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
    ...newPasswordControls(),
  });

  protected readonly styles = AUTH_STYLES;

  constructor() {
    this.offerPasskeysOnRender();
    inject(DestroyRef).onDestroy(() => this.stopPasskey());
  }

  protected async signInWithPasskey(autofill: boolean): Promise<void> {
    this.passkeyAttempt.abort();
    const attempt = (this.passkeyAttempt = new AbortController());
    const result = await this.auth.signInWithPasskey(autofill, attempt.signal);
    if (result === 'signed-in') await this.welcomeBack();
    else if (attempt.signal.aborted) return;
    else if (!autofill || result === 'refused') this.offerPasskeysOnRender();
  }

  protected username(): string {
    return normalizeUsername(this.usernameForm.controls.username.value);
  }

  protected mailtoSupport(): string {
    const subject = encodeURIComponent(`Password reset for ${this.username()}`);
    return `mailto:${SUPPORT_EMAIL}?subject=${subject}`;
  }

  protected async continue(): Promise<void> {
    if (!checkForm(this.usernameForm)) return;
    await this.toasts.attempt(
      flag(this.checking),
      async () => {
        const { available } = await this.api.usernameAvailability({ username: this.username() });
        this.go(available ? 'register' : 'login');
      },
      "Your name couldn't be checked",
    );
  }

  protected async playAsGuest(): Promise<void> {
    const name = this.usernameForm.controls.username.value.trim();
    if (!isValidGuestName(name)) {
      this.toasts.error({ title: "That name doesn't work", text: ACCOUNT_FIELD_ERRORS.guestName });
      return;
    }
    if (await this.auth.playAsGuest({ name: name === '' ? null : name })) {
      this.toasts.success({
        icon: 'person',
        title: `Playing as ${this.auth.user()?.username ?? 'guest'}`,
        text: 'Make an account to be on the leaderboards.',
      });
      await this.enter();
    }
  }

  protected async login(): Promise<void> {
    if (!checkForm(this.loginForm)) return;
    const loggedIn = await this.auth.login({
      username: this.username(),
      password: this.loginForm.controls.password.value,
    });
    if (loggedIn) await this.welcomeBack();
  }

  protected async register(): Promise<void> {
    if (!checkForm(this.registerForm)) return;
    const { email, password } = this.registerForm.getRawValue();
    const registered = await this.auth.register({
      username: this.username(),
      password,
      email: normalizeEmail(email),
    });
    if (registered) {
      this.toasts.success({
        icon: 'person',
        title: `Welcome, ${this.username()}!`,
        text: 'Your account is ready.',
      });
      await this.enter();
    }
  }

  protected go(step: Step): void {
    if (step === 'username') {
      this.loginForm.reset();
      this.registerForm.reset();
      this.offerPasskeysOnRender();
    } else {
      this.stopPasskey();
    }
    this.step.set(step);
  }

  private stopPasskey(): void {
    this.passkeyAttempt.abort();
    stopPasskeyPrompt();
  }

  private offerPasskeysOnRender(): void {
    afterNextRender(() => void this.offerPasskeys(), { injector: this.injector });
  }

  private async offerPasskeys(): Promise<void> {
    if (this.step() !== 'username' || !(await passkeyAutofillWorks())) return;
    await this.signInWithPasskey(true);
  }

  private async welcomeBack(): Promise<void> {
    this.toasts.success({
      icon: 'person',
      title: `Welcome back, ${this.auth.user()?.username ?? this.username()}!`,
      text: "You're logged in.",
    });
    await this.enter();
  }

  private async enter(): Promise<void> {
    const target = this.returnUrl();
    const safe = target && target.startsWith('/') && !target.startsWith('//') ? target : '/';
    await this.router.navigateByUrl(safe);
  }
}
