import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { errorMessage } from '../../core/api/error-message';
import { answerLink } from '../../core/auth/browser-passkey';
import { promptDismissed, usePasskey } from '../../core/auth/passkey-prompt';
import { flag, whilePending } from '../../core/pending/pending';
import { ToastStore } from '../../core/toasts/toast.store';
import { AUTH_STYLES, AuthPanel } from '../../ui/auth-panel/auth-panel';
import { FormButton } from '../../ui/form-button/form-button';

@Component({
  selector: 'app-app-passkey-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AuthPanel, FormButton],
  template: `
    <app-auth-panel title="Sign in to the desktop app">
      @if (backToApp(); as link) {
        <p [class]="styles.text">Done! Go back to the blubb.io app. You can close this tab.</p>
        <a appButton tone="secondary" [block]="true" [href]="link">Open the app</a>
      } @else if (challenge()) {
        <p [class]="styles.text">
          Only go on if you just chose "Sign in with a passkey" in the blubb.io app.
        </p>
        <button type="button" appButton [block]="true" [pending]="asking()" (click)="ask()">
          Use my passkey
        </button>
      } @else {
        <p [class]="styles.text">
          Open the blubb.io app and choose "Sign in with a passkey" there.
        </p>
      }
    </app-auth-panel>
  `,
})
export class AppPasskeyPage {
  readonly challenge = input<string>();

  private readonly toasts = inject(ToastStore);

  protected readonly asking = signal(false);
  protected readonly backToApp = signal<string | null>(null);
  protected readonly styles = AUTH_STYLES;

  protected async ask(): Promise<void> {
    const challenge = this.challenge();
    if (!challenge) return;
    try {
      const answer = await whilePending(flag(this.asking), () =>
        usePasskey({ challenge, userVerification: 'preferred' }, false),
      );
      const link = answerLink(answer);
      this.backToApp.set(link);
      window.open(link, '_self');
    } catch (error: unknown) {
      if (!promptDismissed(error)) this.toasts.error(errorMessage(error));
    }
  }
}
