import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  resource,
} from '@angular/core';
import { Router, type UrlTree } from '@angular/router';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { REPLAY_FILE_EXTENSION, isRegistered, usernameKey } from '@blubbio/shared';
import { FormButton } from '../../ui/form-button/form-button';
import { Screen } from '../../ui/screen/screen';
import { AuthStore } from '../../core/auth/auth.store';
import { errorMessage } from '../../core/api/error-message';
import { WayBack } from '../../core/navigation/way-back';
import { ReplayFileStore } from '../../core/replays/replay-file.store';
import { type LoadedReplay, ReplaysApiService } from '../../core/replays/replays-api.service';
import { ReplayView } from './features/replay-view/replay-view';

@Component({
  selector: 'app-replay-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormButton, Screen, ReplayView],
  template: `
    @if (shown(); as replay) {
      @for (current of [replay]; track current.file) {
        <app-replay-view
          [replay]="current"
          [startRound]="startRound()"
          [startAt]="startAt()"
          [exit]="exit()"
        />
      }
    } @else {
      <app-screen title="Replay" [back]="exitUrl()">
        @if (stored.isLoading()) {
          <span [class]="loading" role="status" aria-label="Loading the replay"></span>
        } @else if (stored.error(); as error) {
          <p [class]="message">{{ errorText(error) }}</p>
        } @else {
          <p [class]="message">
            Choose a {{ extension }} replay file to watch it, or drop it anywhere on blubb.io.
          </p>
          <input
            #picker
            type="file"
            hidden
            aria-label="Replay file"
            [accept]="extension"
            (change)="openFile(picker)"
          />
          <button
            type="button"
            appButton
            tone="secondary"
            [class]="choose"
            (click)="picker.click()"
          >
            Choose a file
          </button>
        }
      </app-screen>
    }
  `,
})
export class ReplayPage {
  readonly gameId = input<string>();
  readonly t = input<string>();
  readonly round = input<string>();
  readonly seat = input<string>();

  private readonly api = inject(ReplaysApiService);
  private readonly files = inject(ReplayFileStore);
  private readonly auth = inject(AuthStore);
  private readonly router = inject(Router);

  private readonly previous = this.router.currentNavigation()?.previousNavigation?.finalUrl ?? null;
  protected readonly exit = computed((): UrlTree => {
    const previous = this.previous;
    const first = previous?.root.children['primary']?.segments[0]?.path;
    const menu =
      !previous || this.gameId() === undefined || first === 'welcome' || first === 'replays';
    return menu ? this.router.parseUrl('/') : previous;
  });
  protected readonly exitUrl = computed(() => this.router.serializeUrl(this.exit()));

  protected readonly stored = resource({
    params: () => this.gameId(),
    loader: ({ params }) => this.api.replay(params),
  });
  protected readonly shown = computed((): LoadedReplay | null => {
    const loaded = this.loaded();
    if (!loaded) return null;
    const seat = Number(this.seat());
    const linked = Number.isSafeInteger(seat) && seat >= 0 && seat < loaded.file.players.length;
    return linked ? { ...loaded, seat } : loaded;
  });
  private readonly loaded = computed((): LoadedReplay | null => {
    if (this.gameId() !== undefined) return this.stored.hasValue() ? this.stored.value() : null;
    const file = this.files.opened();
    if (!file) return null;
    const user = this.auth.user();
    const own = user && isRegistered(user) ? usernameKey(user.username) : null;
    const seat = file.players.findIndex(
      (player) => player.registered && usernameKey(player.username) === own,
    );
    return { file, seat: Math.max(seat, 0), gameId: null };
  });
  protected readonly startRound = computed(() => {
    const round = Number(this.round());
    return Number.isSafeInteger(round) && round > 0 ? round - 1 : 0;
  });
  protected readonly startAt = computed(() => {
    const seconds = Number(this.t());
    return Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds * 1000) : 0;
  });

  protected readonly extension = REPLAY_FILE_EXTENSION;
  protected readonly loading = spinner();
  protected readonly choose = css({ alignSelf: 'flex-start' });
  protected readonly message = css({ textStyle: 'body.default', layerStyle: 'muted' });
  protected readonly errorText = errorMessage;

  constructor() {
    inject(WayBack).from(this.previous);
  }

  protected openFile(picker: HTMLInputElement): void {
    const file = picker.files?.[0];
    picker.value = '';
    if (file) void this.files.open(file);
  }
}
