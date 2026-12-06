import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  resource,
  signal,
  untracked,
} from '@angular/core';
import {
  PROFILE_IMAGE_TYPES,
  profileImageError,
  type Account,
  type ProfileImageKind,
} from '@blubbio/shared';
import { spinner } from 'styled-system/recipes';
import { AccountApiService } from './account-api.service';
import { errorMessage } from '../../../../core/api/error-message';
import { ImageField } from '../image-field/image-field';
import { ToastStore } from '../../../../core/toasts/toast.store';
import { ProfileService } from '../../../../core/profiles/profile.service';
import { DEFAULT_AVATAR, DEFAULT_BANNER } from '../../../../core/profiles/default-images';

@Component({
  selector: 'app-profile-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ImageField],
  template: `
    @if (account.hasValue()) {
      @let current = account.value();
      <app-image-field
        label="Profile picture"
        hint="JPEG, PNG or WebP, up to 2 MB. Shown round."
        shape="round"
        [accept]="accept"
        [url]="current.avatarUrl"
        [placeholder]="defaultAvatar"
        [pending]="pending() === 'avatar'"
        (picked)="upload('avatar', $event)"
        (removed)="remove('avatar')"
      />
      <app-image-field
        label="Banner"
        hint="JPEG, PNG or WebP, up to 2 MB. Best at 1920 × 170."
        shape="wide"
        [accept]="accept"
        [url]="current.bannerUrl"
        [placeholder]="defaultBanner"
        [pending]="pending() === 'banner'"
        (picked)="upload('banner', $event)"
        (removed)="remove('banner')"
      />
    } @else if (account.isLoading()) {
      <span [class]="loading" role="status" aria-label="Loading your profile"></span>
    }
  `,
})
export class ProfileSettings {
  private readonly api = inject(AccountApiService);
  private readonly profiles = inject(ProfileService);
  private readonly toasts = inject(ToastStore);

  protected readonly account = resource({ loader: () => this.api.get() });
  protected readonly pending = signal<ProfileImageKind | null>(null);
  protected readonly accept = PROFILE_IMAGE_TYPES.join(',');
  protected readonly loading = spinner();
  protected readonly defaultAvatar = DEFAULT_AVATAR;
  protected readonly defaultBanner = DEFAULT_BANNER;

  constructor() {
    effect(() => {
      const error = this.account.error();
      if (error) untracked(() => this.toasts.error(errorMessage(error)));
    });
  }

  protected upload(kind: ProfileImageKind, file: File): Promise<void> {
    const error = profileImageError(file.type, file.size);
    if (error !== null) {
      this.toasts.error(error);
      return Promise.resolve();
    }
    const saved = kind === 'avatar' ? 'Profile picture saved.' : 'Banner saved.';
    return this.change(kind, () => this.api.setImage(kind, file), saved);
  }

  protected remove(kind: ProfileImageKind): Promise<void> {
    const removed = kind === 'avatar' ? 'Profile picture removed.' : 'Banner removed.';
    return this.change(kind, () => this.api.removeImage(kind), removed);
  }

  private async change(
    kind: ProfileImageKind,
    call: () => Promise<Account>,
    done: string,
  ): Promise<void> {
    this.pending.set(kind);
    try {
      const account = await call();
      this.account.set(account);
      // Hovering their own name shows the new picture.
      this.profiles.forget(account.username);
      this.toasts.success(done);
    } catch (error: unknown) {
      this.toasts.error(errorMessage(error));
    } finally {
      this.pending.set(null);
    }
  }
}
