import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { css } from 'styled-system/css';
import { FriendsStore } from '../../core/channel/friends.store';
import { FormButton } from '../../ui/form-button/form-button';
import { FriendButton } from '../friend-button/friend-button';

@Component({
  selector: 'app-friend-answer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton, FriendButton],
  template: `
    @if (asked()) {
      <span [class]="styles.root">
        <app-friend-button [username]="username()" />
        <button type="button" appButton tone="ghost" size="sm" (click)="decline()">Decline</button>
      </span>
    }
  `,
})
export class FriendAnswer {
  readonly username = input.required<string>();

  private readonly friends = inject(FriendsStore);
  protected readonly asked = computed(() => {
    this.friends.overview();
    return this.friends.relation(this.username()) === 'requestedYou';
  });
  protected readonly styles = {
    root: css({ display: 'flex', alignItems: 'center', gap: 'field' }),
  };

  constructor() {
    if (this.friends.overview() === null) void this.friends.load();
  }

  protected decline(): void {
    const username = this.username();
    void this.friends.remove(username, `Request from ${username} turned down.`);
  }
}
