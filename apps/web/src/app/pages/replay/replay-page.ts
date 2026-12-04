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
import { Screen } from '../../components/screen/screen';
import { errorMessage } from '../../core/api/error-message';
import { ReplayFileStore } from '../../core/replays/replay-file.store';
import { type LoadedReplay, ReplaysApiService } from '../../core/replays/replays-api.service';
import { ReplayView } from './replay-view/replay-view';

// /replays/:gameId for a kept game, /replays/file for one opened from a file
@Component({
  selector: 'app-replay-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Screen, ReplayView],
  template: `
    @if (shown(); as replay) {
      <!-- Made anew for another replay: a view plays the one it started with. -->
      @for (current of [replay]; track current) {
        <app-replay-view [replay]="current" [startRound]="startRound()" [startAt]="startAt()" />
      }
    } @else {
      <app-screen title="Replay" back="/">
        @if (stored.isLoading()) {
          <span [class]="loading" role="status" aria-label="Loading the replay"></span>
        } @else if (stored.error(); as error) {
          <p [class]="message">{{ errorText(error) }}</p>
        } @else {
          <p [class]="message">Drop a .bbr replay file anywhere on blubb.io to watch it.</p>
        }
      </app-screen>
    }
  `,
})
export class ReplayPage {
  // From the route: absent for a replay opened from a file
  readonly gameId = input<string>();
  // Seconds into the round, from a shared link
  readonly t = input<string>();
  // The round to start with, from 1
  readonly round = input<string>();

  private readonly api = inject(ReplaysApiService);
  private readonly files = inject(ReplayFileStore);

  protected readonly stored = resource({
    params: () => this.gameId(),
    loader: ({ params }) => this.api.replay(params),
  });
  protected readonly shown = computed((): LoadedReplay | null => {
    if (this.gameId() !== undefined) return this.stored.hasValue() ? this.stored.value() : null;
    const file = this.files.opened();
    return file && { file, seat: 0, gameId: null };
  });
  // From 0
  protected readonly startRound = computed(() => {
    const round = Number(this.round());
    return Number.isSafeInteger(round) && round > 0 ? round - 1 : 0;
  });
  protected readonly startAt = computed(() => {
    const seconds = Number(this.t());
    return Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds * 1000) : 0;
  });

  protected readonly loading = spinner();
  protected readonly message = css({ textStyle: 'body.default', layerStyle: 'muted' });
  protected readonly errorText = errorMessage;
}
