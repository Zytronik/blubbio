import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  model,
  output,
  type OnInit,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  PASSWORD_MAX_LENGTH,
  USERNAME_MAX_LENGTH,
  normalizeUsername,
  usernameError,
} from '@blubbio/shared';
import { css, cx } from 'styled-system/css';
import { link } from 'styled-system/recipes';
import { MenuSound } from '../../../../core/audio/menu-sound';
import { AuthStore } from '../../../../core/auth/auth.store';
import { waitingForBrowser } from '../../../../core/auth/browser-passkey';
import {
  passkeyAutofillWorks,
  passkeySignInWorks,
  stopPasskeyPrompt,
} from '../../../../core/auth/passkey-prompt';
import { checkForm, required, ruleWithMessage } from '../../../../core/forms/validators';
import { FormButton } from '../../../../ui/form-button/form-button';
import { FieldControl, FormField } from '../../../../ui/form-field/form-field';
import { FORM_STYLES } from '../../form-styles';

@Component({
  selector: 'app-login-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FieldControl, FormButton, FormField, MenuSound, ReactiveFormsModule],
  template: `
    <div [class]="styles.notice">
      @if (waitingForBrowser()) {
        <p [class]="styles.waiting" role="status">
          Use your passkey in the browser window that just opened. To start over, choose "Sign in
          with a passkey" again.
        </p>
      } @else {
        <h2 [class]="styles.title">Welcome!</h2>
      }
    </div>
    <form [formGroup]="form" [class]="styles.form" (ngSubmit)="login()">
      <div [class]="styles.fields">
        <app-form-field label="Username"
          ><input
            appFieldControl
            [formControl]="form.controls.username"
            autocomplete="username webauthn"
            [maxlength]="limits.username"
            autofocus
            [readOnly]="busy()"
        /></app-form-field>
        <app-form-field label="Password"
          ><input
            appFieldControl
            type="password"
            [formControl]="form.controls.password"
            autocomplete="current-password"
            [maxlength]="limits.password"
            [readOnly]="busy()"
        /></app-form-field>
      </div>
      <button
        type="submit"
        appButton
        [block]="true"
        [pending]="auth.signingIn() === 'login'"
        [disabled]="busy()"
      >
        Log in
      </button>
      <div [class]="styles.otherWays">
        @if (passkeys) {
          <button
            type="button"
            appButton
            tone="secondary"
            [block]="true"
            [pending]="auth.signingIn() === 'passkey'"
            [disabled]="busy()"
            (click)="signInWithPasskey(false)"
          >
            Sign in with a passkey
          </button>
        }
        <button
          type="button"
          appMenuSound
          [disabled]="busy()"
          [class]="styles.link"
          (click)="forgot.emit()"
        >
          Forgot your password?
        </button>
      </div>
    </form>
  `,
})
export class LoginForm implements OnInit {
  readonly username = model('');
  readonly entered = output();
  readonly forgot = output();

  protected readonly auth = inject(AuthStore);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private passkeyAttempt = new AbortController();

  protected readonly busy = computed(() => this.auth.signingIn() !== null);
  protected readonly passkeys = passkeySignInWorks();
  protected readonly waitingForBrowser = waitingForBrowser;
  protected readonly limits = { username: USERNAME_MAX_LENGTH, password: PASSWORD_MAX_LENGTH };
  protected readonly form = new FormGroup({
    username: new FormControl('', {
      nonNullable: true,
      validators: [required('Enter your username.'), ruleWithMessage(usernameError)],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: required('Enter your password.'),
    }),
  });

  protected readonly styles = {
    ...FORM_STYLES,
    waiting: css({ textStyle: 'galaxy.lead', lineHeight: 'tight', animation: 'fadeIn' }),
    otherWays: css({ display: 'flex', flexDir: 'column', gap: '16' }),
    link: cx(
      link({ tone: 'name', tapArea: true }),
      css({
        textStyle: 'galaxy.label',
        color: 'fg.muted',
        _disabled: { opacity: 'inactive', cursor: 'not-allowed' },
      }),
    ),
  };

  constructor() {
    this.form.controls.username.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((name) => this.username.set(name));
    this.offerPasskeysOnRender();
    this.destroyRef.onDestroy(() => {
      this.passkeyAttempt.abort();
      stopPasskeyPrompt();
    });
  }

  ngOnInit(): void {
    this.form.controls.username.setValue(this.username());
  }

  protected async login(): Promise<void> {
    if (!checkForm(this.form) || this.busy()) return;
    const { username, password } = this.form.getRawValue();
    if (await this.auth.login({ username: normalizeUsername(username), password })) {
      this.entered.emit();
    }
  }

  protected async signInWithPasskey(autofill: boolean): Promise<void> {
    this.passkeyAttempt.abort();
    const attempt = (this.passkeyAttempt = new AbortController());
    const result = await this.auth.signInWithPasskey(autofill, attempt.signal);
    if (result === 'signed-in') this.entered.emit();
    else if (attempt.signal.aborted) return;
    else if (!autofill || result === 'refused') this.offerPasskeysOnRender();
  }

  private offerPasskeysOnRender(): void {
    afterNextRender(() => void this.offerPasskeys(), { injector: this.injector });
  }

  private async offerPasskeys(): Promise<void> {
    if (!(await passkeyAutofillWorks()) || this.destroyRef.destroyed) return;
    await this.signInWithPasskey(true);
  }
}
