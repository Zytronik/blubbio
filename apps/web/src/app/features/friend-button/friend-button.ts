import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { FriendsStore } from '../../core/channel/friends.store';
import { FormButton } from '../../ui/form-button/form-button';

@Component({
  selector: 'app-friend-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton],
  template: `
    @switch (relation()) {
      @case ('none') {
        <button
          type="button"
          appButton
          size="sm"
          [pending]="busy()"
          [disabled]="disabled()"
          (click)="add()"
        >
          Add friend
        </button>
      }
      @case ('requestedYou') {
        <button
          type="button"
          appButton
          size="sm"
          [pending]="busy()"
          [disabled]="disabled()"
          (click)="add()"
        >
          Accept request
        </button>
      }
      @case ('requested') {
        <button
          type="button"
          appButton
          tone="ghost"
          size="sm"
          [pending]="busy()"
          [disabled]="disabled()"
          (click)="remove()"
        >
          Take back request
        </button>
      }
      @case ('friends') {
        <button
          type="button"
          appButton
          tone="ghost"
          size="sm"
          [pending]="busy()"
          [disabled]="disabled()"
          (click)="remove()"
        >
          Remove friend
        </button>
      }
    }
  `,
})
export class FriendButton {
  readonly username = input.required<string>();
  readonly disabled = input(false);

  private readonly friends = inject(FriendsStore);
  protected readonly relation = computed(() => {
    this.friends.overview();
    return this.friends.relation(this.username());
  });
  protected readonly busy = computed(
    () => !this.disabled() && this.friends.busy() === this.username(),
  );

  constructor() {
    if (this.friends.overview() === null) void this.friends.load();
  }

  protected add(): void {
    void this.friends.add(this.username());
  }

  protected remove(): void {
    void this.friends.remove(this.username());
  }
}
