import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  resource,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ADMIN_USERS_PAGE_SIZE, passwordResetPath, type AdminUser } from '@blubbio/shared';
import { debounceTime, map } from 'rxjs';
import { css } from 'styled-system/css';
import { listItem, spinner } from 'styled-system/recipes';
import { Dialog } from '../../features/dialog/dialog';
import { FormButton } from '../../ui/form-button/form-button';
import { FieldControl, FormField } from '../../ui/form-field/form-field';
import { PlayerName } from '../../features/player-name/player-name';
import { Screen } from '../../ui/screen/screen';
import { AdminApiService } from '../../core/admin/admin-api.service';
import { errorMessage } from '../../core/api/error-message';
import { AuthStore } from '../../core/auth/auth.store';
import { ROLE_LABELS } from '../../core/auth/role-labels';
import { copyLink } from '../../core/toasts/copy-link';
import { ToastStore, type ToastText } from '../../core/toasts/toast.store';
import { keyed } from '../../core/pending/pending';

const SEARCH_DELAY_MS = 300;

type Confirmation = { action: 'ban' | 'delete'; user: AdminUser };

interface ResetLink {
  username: string;
  url: string;
  expiresAt: string;
}

const ROLE_DELAY = 'It can take up to 15 minutes to reach them.';

@Component({
  selector: 'app-admin-users-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    DatePipe,
    Screen,
    FormField,
    FieldControl,
    FormButton,
    PlayerName,
    Dialog,
  ],
  template: `
    <app-screen title="Users" back="/admin">
      <app-form-field label="Search" hint="Part of a username or email">
        <input appFieldControl [formControl]="search" type="search" autocomplete="off" />
      </app-form-field>

      @if (users.status() === 'loading') {
        <span [class]="loading" role="status" aria-label="Loading the users"></span>
      } @else if (users.error(); as error) {
        <p [class]="styles.muted">Couldn't load the users. {{ message(error) }}</p>
      } @else {
        @let list = users.value();
        <ul [class]="styles.list" aria-label="Users">
          @for (user of list?.users; track user.id) {
            @let self = user.id === ownId();
            <li [class]="styles.user">
              <div [class]="styles.text">
                <app-player-name [username]="user.username" [class]="styles.name" />
                <span [class]="styles.muted">
                  {{ roles[user.role] }} · {{ user.email ?? 'no email' }} ·
                  {{ user.country ?? 'no country' }} · joined
                  {{ user.createdAt | date: 'mediumDate' }}
                </span>
                @if (user.bannedAt; as bannedAt) {
                  <span [class]="styles.banned">Banned since {{ bannedAt | date: 'medium' }}</span>
                }
              </div>
              <div [class]="styles.actions">
                <button
                  type="button"
                  appButton
                  tone="secondary"
                  size="sm"
                  [disabled]="self || busy() === user.id"
                  (click)="toggleAdmin(user)"
                >
                  {{ user.role === 'admin' ? 'Remove admin' : 'Make admin' }}
                </button>
                @if (user.bannedAt) {
                  <button
                    type="button"
                    appButton
                    tone="secondary"
                    size="sm"
                    [disabled]="busy() === user.id"
                    (click)="unban(user)"
                  >
                    Unban
                  </button>
                } @else {
                  <a
                    appButton
                    tone="secondary"
                    size="sm"
                    routerLink="/admin/messages"
                    [queryParams]="{ to: user.username }"
                    >Message</a
                  >
                  <button
                    type="button"
                    appButton
                    tone="secondary"
                    size="sm"
                    [disabled]="self || busy() === user.id"
                    (click)="confirming.set({ action: 'ban', user })"
                  >
                    Ban
                  </button>
                }
                <button
                  type="button"
                  appButton
                  tone="secondary"
                  size="sm"
                  [disabled]="busy() === user.id"
                  (click)="makeResetLink(user)"
                >
                  Reset link
                </button>
                <button
                  type="button"
                  appButton
                  tone="ghost"
                  size="sm"
                  [disabled]="self || busy() === user.id"
                  (click)="confirming.set({ action: 'delete', user })"
                >
                  Delete
                </button>
              </div>
            </li>
          } @empty {
            <li [class]="styles.muted">No users found.</li>
          }
        </ul>
        @if (list && list.total > pageSize) {
          <div [class]="styles.pages">
            <button
              type="button"
              appButton
              tone="secondary"
              size="sm"
              [disabled]="page() === 1"
              (click)="page.set(page() - 1)"
            >
              Previous
            </button>
            <span [class]="styles.muted">{{ range() }} of {{ list.total }}</span>
            <button
              type="button"
              appButton
              tone="secondary"
              size="sm"
              [disabled]="page() * pageSize >= list.total"
              (click)="page.set(page() + 1)"
            >
              Next
            </button>
          </div>
        }
      }
    </app-screen>

    @let confirm = confirming();
    <app-dialog
      [open]="confirm !== null"
      [title]="confirm?.action === 'delete' ? 'Delete account?' : 'Ban player?'"
      (closed)="confirming.set(null)"
    >
      @if (confirm) {
        <p [class]="styles.text">
          @if (confirm.action === 'delete') {
            {{ confirm.user.username }}'s account, games and leaderboard times are deleted for good.
            This can't be undone.
          } @else {
            {{ confirm.user.username }} can't log in anymore. A session that is open now ends within
            15 minutes.
          }
        </p>
        <div [class]="styles.dialogActions">
          <button type="button" appButton tone="secondary" (click)="confirming.set(null)">
            Cancel
          </button>
          <button type="button" appButton [pending]="busy() !== null" (click)="confirmAction()">
            {{ confirm.action === 'delete' ? 'Delete' : 'Ban' }}
          </button>
        </div>
      }
    </app-dialog>

    @let link = resetLink();
    <app-dialog [open]="link !== null" title="Reset link" (closed)="resetLink.set(null)">
      @if (link) {
        <p [class]="styles.text">
          Send this link to {{ link.username }}. It sets a new password and works until
          {{ link.expiresAt | date: 'medium' }}.
        </p>
        <app-form-field label="Link">
          <input appFieldControl [formControl]="linkField" readonly (focus)="selectAll($event)" />
        </app-form-field>
        <div [class]="styles.dialogActions">
          <button type="button" appButton (click)="copy(link.url)">Copy</button>
        </div>
      }
    </app-dialog>
  `,
})
export class AdminUsersPage {
  private readonly api = inject(AdminApiService);
  private readonly toasts = inject(ToastStore);
  private readonly auth = inject(AuthStore);

  protected readonly pageSize = ADMIN_USERS_PAGE_SIZE;
  protected readonly search = new FormControl('', { nonNullable: true });
  private readonly searchTerm = toSignal(
    this.search.valueChanges.pipe(
      debounceTime(SEARCH_DELAY_MS),
      map((value) => value.trim()),
    ),
    { initialValue: '' },
  );
  protected readonly page = linkedSignal({ source: this.searchTerm, computation: () => 1 });
  protected readonly users = resource({
    params: () => ({ search: this.searchTerm(), page: this.page() }),
    loader: ({ params }) => this.api.users(params),
  });
  protected readonly range = computed(() => {
    const first = (this.page() - 1) * ADMIN_USERS_PAGE_SIZE;
    return `${first + 1}–${first + (this.users.value()?.users.length ?? 0)}`;
  });
  protected readonly ownId = this.auth.playerId;

  protected readonly busy = signal<string | null>(null);
  protected readonly confirming = signal<Confirmation | null>(null);
  protected readonly resetLink = signal<ResetLink | null>(null);
  protected readonly linkField = new FormControl('', { nonNullable: true });

  protected readonly roles = ROLE_LABELS;
  protected readonly message = errorMessage;
  protected readonly loading = spinner();
  protected readonly styles = {
    list: css({ display: 'flex', flexDir: 'column', gap: 'field' }),
    user: listItem({ layout: 'wrap' }),
    text: css({ display: 'flex', flexDir: 'column', minW: '0' }),
    name: css({ textStyle: 'body.label' }),
    muted: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    banned: css({ textStyle: 'body.small', color: 'status.error' }),
    actions: css({ display: 'flex', flexWrap: 'wrap', gap: 'field' }),
    pages: css({ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 'stack' }),
    dialogActions: css({ display: 'flex', justifyContent: 'flex-end', gap: 'field' }),
  };

  protected toggleAdmin(user: AdminUser): Promise<void> {
    const role = user.role === 'admin' ? 'user' : 'admin';
    const done =
      role === 'admin'
        ? { title: `${user.username} is an admin now`, text: ROLE_DELAY }
        : { title: `${user.username} is no admin anymore`, text: ROLE_DELAY };
    return this.act(user, () => this.api.setRole(user.id, role), done);
  }

  protected unban(user: AdminUser): Promise<void> {
    return this.act(user, () => this.api.unban(user.id), {
      title: `${user.username} can play again`,
      text: 'Their ban is lifted.',
    });
  }

  protected async confirmAction(): Promise<void> {
    const confirm = this.confirming();
    if (!confirm) return;
    const { action, user } = confirm;
    await (action === 'delete'
      ? this.act(user, () => this.api.remove(user.id), {
          title: `${user.username}'s account is deleted`,
          text: 'Their games are deleted too.',
        })
      : this.act(user, () => this.api.ban(user.id), {
          title: `${user.username} is banned`,
          text: "They can't log in anymore.",
        }));
    this.confirming.set(null);
  }

  protected async makeResetLink(user: AdminUser): Promise<void> {
    await this.toasts.attempt(
      keyed(this.busy, user.id),
      async () => {
        const { token, expiresAt } = await this.api.resetLink(user.id);
        const url = `${location.origin}${passwordResetPath(token)}`;
        this.linkField.setValue(url);
        this.resetLink.set({ username: user.username, url, expiresAt });
      },
      "The reset link couldn't be made",
    );
  }

  protected selectAll(event: FocusEvent): void {
    if (event.target instanceof HTMLInputElement) event.target.select();
  }

  protected copy(url: string): Promise<boolean> {
    return copyLink(this.toasts, url, 'Send it to the player.');
  }

  private async act(
    user: AdminUser,
    change: () => Promise<unknown>,
    done: ToastText,
  ): Promise<void> {
    await this.toasts.attempt(
      keyed(this.busy, user.id),
      async () => {
        await change();
        this.toasts.success({ ...done, icon: 'person' });
        this.users.reload();
      },
      `${user.username} wasn't changed`,
    );
  }
}
