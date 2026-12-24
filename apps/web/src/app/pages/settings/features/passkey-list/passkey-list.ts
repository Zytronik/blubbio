import { toastLoadErrors } from '../../../../core/api/toast-load-errors';
import { ChangeDetectionStrategy, Component, inject, resource, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { PASSKEY_NAME_LIMITS, type Passkey, passkeyNameError } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { createPasskey, passkeysWork } from '../../../../core/auth/passkey-prompt';
import { timeAgo } from '../../../../core/dates/time-ago';
import { checkForm, ruleWithMessage } from '../../../../core/forms/validators';
import { keyed } from '../../../../core/pending/pending';
import { ToastStore } from '../../../../core/toasts/toast.store';
import { FormButton } from '../../../../ui/form-button/form-button';
import { FieldControl, FormField } from '../../../../ui/form-field/form-field';
import { PasskeysApiService } from './passkeys-api.service';

type Busy = 'add' | `rename ${string}` | `remove ${string}`;

@Component({
  selector: 'app-passkey-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, FormButton, FormField, FieldControl],
  template: `
    <section [class]="styles.section" aria-labelledby="passkeys-heading">
      <h2 id="passkeys-heading" [class]="styles.heading">Passkeys</h2>
      <p [class]="styles.muted">
        Sign in with Face ID, Touch ID, Windows Hello, your phone or a security key instead of your
        password. Your password keeps working.
      </p>
      @if (passkeys.hasValue()) {
        <ul [class]="styles.list" aria-label="Your passkeys">
          @for (passkey of passkeys.value(); track passkey.id) {
            <li [class]="styles.item">
              @if (renaming() === passkey.id) {
                <form [class]="styles.row" (submit)="rename(passkey, $event)">
                  <app-form-field label="Name">
                    <input
                      appFieldControl
                      [formControl]="newName"
                      [maxlength]="limits.max"
                      autofocus
                    />
                  </app-form-field>
                  <button
                    type="submit"
                    appButton
                    size="sm"
                    [pending]="busy() === 'rename ' + passkey.id"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    appButton
                    size="sm"
                    tone="ghost"
                    sound="back"
                    (click)="renaming.set(null)"
                  >
                    Cancel
                  </button>
                </form>
              } @else {
                <div [class]="styles.text">
                  <span [class]="styles.name">{{ passkey.name }}</span>
                  <span [class]="styles.muted">{{ usedText(passkey) }}</span>
                </div>
                <div [class]="styles.row">
                  <button
                    type="button"
                    appButton
                    size="sm"
                    tone="secondary"
                    [disabled]="busy() !== null"
                    (click)="startRenaming(passkey)"
                  >
                    Rename
                  </button>
                  <button
                    type="button"
                    appButton
                    size="sm"
                    tone="secondary"
                    [disabled]="busy() !== null"
                    [pending]="busy() === 'remove ' + passkey.id"
                    (click)="remove(passkey)"
                  >
                    Remove
                  </button>
                </div>
              }
            </li>
          } @empty {
            <li [class]="styles.muted">You have no passkeys yet.</li>
          }
        </ul>
      } @else if (passkeys.isLoading()) {
        <span [class]="loading" role="status" aria-label="Loading your passkeys"></span>
      }
      @if (supported) {
        <form [class]="styles.row" (submit)="add($event)">
          <app-form-field label="Name for a new passkey" hint="So you know which device it is.">
            <input appFieldControl [formControl]="name" [maxlength]="limits.max" />
          </app-form-field>
          <button type="submit" appButton tone="secondary" [pending]="busy() === 'add'">
            Add a passkey
          </button>
        </form>
      } @else {
        <p [class]="styles.muted">
          You can't add a passkey here. Open blubb.io in a browser that supports passkeys to add
          one.
        </p>
      }
    </section>
  `,
})
export class PasskeyList {
  private readonly api = inject(PasskeysApiService);
  private readonly toasts = inject(ToastStore);

  protected readonly passkeys = resource({ loader: () => this.api.list() });
  protected readonly busy = signal<Busy | null>(null);
  protected readonly renaming = signal<string | null>(null);
  protected readonly name = new FormControl('This device', {
    nonNullable: true,
    validators: ruleWithMessage(passkeyNameError),
  });
  protected readonly newName = new FormControl('', {
    nonNullable: true,
    validators: ruleWithMessage(passkeyNameError),
  });
  protected readonly supported = passkeysWork();
  protected readonly limits = PASSKEY_NAME_LIMITS;
  protected readonly loading = spinner();
  protected readonly styles = {
    section: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    heading: css({ textStyle: 'body.label' }),
    muted: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    list: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    item: css({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 'field',
    }),
    text: css({ display: 'flex', flexDir: 'column' }),
    name: css({ textStyle: 'body.default' }),
    row: css({ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 'field' }),
  };

  constructor() {
    toastLoadErrors(this.passkeys, 'Your passkeys');
  }

  protected usedText({ createdAt, lastUsedAt }: Passkey): string {
    const now = Date.now();
    const used = lastUsedAt === null ? 'never used' : `last used ${timeAgo(lastUsedAt, now)}`;
    return `Added ${timeAgo(createdAt, now)}, ${used}`;
  }

  protected startRenaming(passkey: Passkey): void {
    this.newName.setValue(passkey.name);
    this.renaming.set(passkey.id);
  }

  protected async add(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (!checkForm(this.name)) return;
    const name = this.name.value;
    await this.toasts.attempt(
      keyed(this.busy, 'add'),
      async () => {
        const { token, options } = await this.api.addOptions();
        const response = await createPasskey(options);
        if (response === null) return;
        const added = await this.api.add({ token, name, response });
        this.passkeys.update((passkeys) => [...(passkeys ?? []), added]);
        this.toasts.success({
          icon: 'check',
          title: `${added.name} is added`,
          text: 'You can sign in with it now.',
        });
      },
      "The passkey wasn't added",
    );
  }

  protected async rename(passkey: Passkey, event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (!checkForm(this.newName)) return;
    const name = this.newName.value;
    await this.toasts.attempt(
      keyed(this.busy, `rename ${passkey.id}`),
      async () => {
        const renamed = await this.api.rename(passkey.id, name);
        this.passkeys.update((passkeys) =>
          passkeys?.map((each) => (each.id === renamed.id ? renamed : each)),
        );
        this.renaming.set(null);
      },
      "The passkey wasn't renamed",
    );
  }

  protected async remove(passkey: Passkey): Promise<void> {
    await this.toasts.attempt(
      keyed(this.busy, `remove ${passkey.id}`),
      async () => {
        await this.api.remove(passkey.id);
        this.passkeys.update((passkeys) => passkeys?.filter(({ id }) => id !== passkey.id));
      },
      "The passkey wasn't removed",
    );
  }
}
