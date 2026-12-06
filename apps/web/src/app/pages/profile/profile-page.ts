import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  resource,
} from '@angular/core';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { errorMessage } from '../../core/api/error-message';
import { FriendButton } from '../../components/friend-button/friend-button';
import { RankedStanding } from '../../components/ranked-standing/ranked-standing';
import { Screen } from '../../components/screen/screen';
import { AuthStore } from '../../core/auth/auth.store';
import { ProfileService } from '../../core/profiles/profile.service';
import { ProfileCard } from '../../components/profile-card/profile-card';
import { ProfileGames } from './profile-games/profile-games';

@Component({
  selector: 'app-profile-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, ProfileCard, ProfileGames, FriendButton, RankedStanding],
  template: `
    <app-screen title="Profile" back="/">
      @if (profile.isLoading()) {
        <span [class]="loading" role="status" aria-label="Loading the profile"></span>
      } @else if (profile.error(); as error) {
        <p [class]="message">{{ errorText(error) }}</p>
      } @else if (profile.value(); as found) {
        <app-profile-card [profile]="found" />
        @if (canBefriend(found.username)) {
          <div><app-friend-button [username]="found.username" /></div>
        }
        <section [class]="section" aria-labelledby="profile-ranked">
          <h2 id="profile-ranked" [class]="heading">Ranked</h2>
          @if (found.ranked; as standing) {
            <app-ranked-standing [standing]="standing" />
          } @else {
            <p [class]="message">No ranked matches yet.</p>
          }
        </section>
        <app-profile-games [username]="found.username" />
      } @else {
        <p [class]="message">There's no player called {{ username() }}.</p>
      }
    </app-screen>
  `,
})
export class ProfilePage {
  readonly username = input.required<string>();

  private readonly profiles = inject(ProfileService);
  private readonly auth = inject(AuthStore);
  private readonly me = computed(() => this.auth.user()?.username.toLowerCase() ?? null);
  protected readonly profile = resource({
    params: () => this.username(),
    loader: ({ params }) => this.profiles.get(params),
  });
  protected readonly loading = spinner();
  protected readonly message = css({ textStyle: 'body.default', layerStyle: 'muted' });
  protected readonly section = css({ display: 'flex', flexDir: 'column', gap: 'stack' });
  protected readonly heading = css({ textStyle: 'heading.sub' });
  protected readonly errorText = errorMessage;

  // Users only, and not themselves
  protected canBefriend(username: string): boolean {
    return this.auth.hasAccount() && username.toLowerCase() !== this.me();
  }
}
