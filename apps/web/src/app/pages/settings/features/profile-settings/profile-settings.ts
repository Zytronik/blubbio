import { toastLoadErrors } from '../../../../core/api/toast-load-errors';
import { ChangeDetectionStrategy, Component, inject, resource, signal } from '@angular/core';
import {
  PROFILE_IMAGE_TYPES,
  profileImageError,
  type Account,
  type ProfileImageKind,
} from '@blubbio/shared';
import { spinner } from 'styled-system/recipes';
import { AccountApiService } from './account-api.service';
import { ImageField } from '../image-field/image-field';
import { ToastStore } from '../../../../core/toasts/toast.store';
import { ProfileService } from '../../../../core/profiles/profile.service';
import { DEFAULT_AVATAR, DEFAULT_BANNER } from '../../../../core/profiles/default-images';
import { keyed } from '../../../../core/pending/pending';

const IMAGE_NAMES: Readonly<Record<ProfileImageKind, string>> = {
  avatar: 'Profile picture',
  banner: 'Banner',
};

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
    toastLoadErrors(this.account, 'Your profile');
  }

  protected upload(kind: ProfileImageKind, file: File): Promise<void> {
    const error = profileImageError(file.type, file.size);
    if (error !== null) {
      this.toasts.error({ title: `${IMAGE_NAMES[kind]} not saved`, text: error });
      return Promise.resolve();
    }
    return this.change(
      kind,
      () => this.api.setImage(kind, file),
      'saved',
      'Other players see it too.',
    );
  }

  protected remove(kind: ProfileImageKind): Promise<void> {
    return this.change(
      kind,
      () => this.api.removeImage(kind),
      'removed',
      'You have the default one again.',
    );
  }

  private async change(
    kind: ProfileImageKind,
    call: () => Promise<Account>,
    done: 'saved' | 'removed',
    text: string,
  ): Promise<void> {
    await this.toasts.attempt(
      keyed(this.pending, kind),
      async () => {
        const account = await call();
        this.account.set(account);
        this.profiles.forget(account.username);
        this.toasts.success({ icon: 'check', title: `${IMAGE_NAMES[kind]} ${done}`, text });
      },
      `${IMAGE_NAMES[kind]} not ${done}`,
    );
  }
}
