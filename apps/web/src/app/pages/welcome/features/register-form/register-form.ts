import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  model,
  output,
  signal,
  type OnInit,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  type AbstractControl,
  type AsyncValidatorFn,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
} from '@angular/forms';
import {
  ACCOUNT_FIELD_ERRORS,
  EMAIL_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
  USERNAME_MAX_LENGTH,
  isValidEmail,
  normalizeEmail,
  normalizeUsername,
  usernameError,
} from '@blubbio/shared';
import { catchError, map, of, switchMap, timer } from 'rxjs';
import { AuthApiService } from '../../../../core/auth/auth-api.service';
import { AuthStore } from '../../../../core/auth/auth.store';
import { newPasswordControls } from '../../../../core/forms/new-password';
import { required, rule, ruleWithMessage } from '../../../../core/forms/validators';
import { ToastStore } from '../../../../core/toasts/toast.store';
import { FormButton } from '../../../../ui/form-button/form-button';
import { FieldControl, FormField } from '../../../../ui/form-field/form-field';
import { FORM_STYLES } from '../../form-styles';

const TYPING_PAUSE_MS = 350;

@Component({
  selector: 'app-register-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FieldControl, FormButton, FormField, ReactiveFormsModule],
  template: `
    <div [class]="styles.notice"><h2 [class]="styles.title">Welcome!</h2></div>
    <form [formGroup]="form" [class]="styles.form" (ngSubmit)="register()">
      <div [class]="styles.fields">
        <app-form-field label="Username" [hint]="nameHint()" [pending]="checkingName()"
          ><input
            appFieldControl
            [formControl]="form.controls.username"
            autocomplete="username"
            [maxlength]="limits.username"
            autofocus
            [readOnly]="busy()"
        /></app-form-field>
        <app-form-field label="Email (optional)" hint="Only for support and password resets."
          ><input
            appFieldControl
            type="email"
            [formControl]="form.controls.email"
            autocomplete="email"
            [maxlength]="limits.email"
            [readOnly]="busy()"
        /></app-form-field>
        <app-form-field label="Password"
          ><input
            appFieldControl
            type="password"
            [formControl]="form.controls.password"
            autocomplete="new-password"
            [maxlength]="limits.password"
            [readOnly]="busy()"
        /></app-form-field>
        <app-form-field label="Repeat password"
          ><input
            appFieldControl
            type="password"
            [formControl]="form.controls.repeat"
            autocomplete="new-password"
            [maxlength]="limits.password"
            [readOnly]="busy()"
        /></app-form-field>
      </div>
      <button
        type="submit"
        appButton
        [block]="true"
        [pending]="auth.signingIn() === 'register'"
        [disabled]="busy()"
      >
        Register
      </button>
    </form>
  `,
})
export class RegisterForm implements OnInit {
  readonly username = model('');
  readonly entered = output();

  protected readonly auth = inject(AuthStore);
  private readonly api = inject(AuthApiService);
  private readonly toasts = inject(ToastStore);

  protected readonly busy = computed(() => this.auth.signingIn() !== null);
  protected readonly limits = {
    username: USERNAME_MAX_LENGTH,
    password: PASSWORD_MAX_LENGTH,
    email: EMAIL_MAX_LENGTH,
  };
  protected readonly styles = FORM_STYLES;

  private readonly freeName = signal<string | null>(null);
  private readonly isFree: AsyncValidatorFn = (control: AbstractControl<string>) => {
    const username = normalizeUsername(control.value);
    return timer(control.dirty ? TYPING_PAUSE_MS : 0).pipe(
      switchMap(() => this.api.usernameAvailability({ username })),
      map(({ available }) => {
        if (!available) return { taken: `${username} is taken. Is it you? Log in instead.` };
        this.freeName.set(username);
        return null;
      }),
      catchError(() => of(null)),
    );
  };

  protected readonly form = new FormGroup({
    username: new FormControl('', {
      nonNullable: true,
      validators: [required('Enter your username.'), ruleWithMessage(usernameError)],
      asyncValidators: this.isFree,
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: rule<string>(
        (value) => value.trim() === '' || isValidEmail(value),
        ACCOUNT_FIELD_ERRORS.email,
      ),
    }),
    ...newPasswordControls(),
  });

  private readonly nameEvent = toSignal(this.form.controls.username.events);
  protected readonly checkingName = computed(() => {
    const { source } = this.nameEvent() ?? {};
    return source !== undefined && source.dirty && source.pending;
  });
  protected readonly nameHint = computed(() => {
    const name = normalizeUsername(this.username());
    return name === this.freeName() ? `${name} is free.` : undefined;
  });

  constructor() {
    this.form.controls.username.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((name) => this.username.set(name));
  }

  ngOnInit(): void {
    this.form.controls.username.setValue(this.username());
  }

  protected async register(): Promise<void> {
    this.form.markAllAsTouched();
    const wrong = Object.values(this.form.controls).some((control) => control.invalid);
    if (wrong || this.busy()) return;
    const { username: typed, email, password } = this.form.getRawValue();
    const username = normalizeUsername(typed);
    if (!(await this.auth.register({ username, password, email: normalizeEmail(email) }))) return;
    this.toasts.success({
      icon: 'person',
      title: `Welcome, ${username}!`,
      text: 'Your account is ready.',
    });
    this.entered.emit();
  }
}
