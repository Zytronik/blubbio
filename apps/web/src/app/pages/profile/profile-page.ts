import { ChangeDetectionStrategy, Component, inject, input, resource } from '@angular/core';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { errorMessage } from '../../core/api/error-message';
import { Screen } from '../../components/screen/screen';
import { ProfileService } from '../../core/profiles/profile.service';
import { ProfileCard } from '../../components/profile-card/profile-card';
import { ProfileGames } from './profile-games/profile-games';

@Component({
  selector: 'app-profile-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, ProfileCard, ProfileGames],
  template: `
    <app-screen title="Profile" back="/">
      @if (profile.isLoading()) {
        <span [class]="loading" role="status" aria-label="Loading the profile"></span>
      } @else if (profile.error(); as error) {
        <p [class]="message">{{ errorText(error) }}</p>
      } @else if (profile.value(); as found) {
        <app-profile-card [profile]="found" />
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
  protected readonly profile = resource({
    params: () => this.username(),
    loader: ({ params }) => this.profiles.get(params),
  });
  protected readonly loading = spinner();
  protected readonly message = css({ textStyle: 'body.default', layerStyle: 'muted' });
  protected readonly errorText = errorMessage;
}
