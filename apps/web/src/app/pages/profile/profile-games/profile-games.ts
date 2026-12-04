import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GAME_MODES, type GameMode, type ProfileGame } from '@blubbio/shared';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { FormButton } from '../../../components/form-button/form-button';
import { PlayerName } from '../../../components/player-name/player-name';
import { type Tab, Tabs } from '../../../components/tabs/tabs';
import { errorMessage } from '../../../core/api/error-message';
import { formatGameTime } from '../../../core/game/format-time';
import { GAME_MODE_NAMES } from '../../../core/game/mode-names';
import { downloadReplay } from '../../../core/replays/replay-bytes';
import { ReplayFileStore } from '../../../core/replays/replay-file.store';
import { ReplaysApiService } from '../../../core/replays/replays-api.service';
import { ToastStore } from '../../../core/toasts/toast.store';

const TABS: Tab[] = [
  { id: 'all', label: 'All' },
  ...GAME_MODES.map((mode) => ({ id: mode, label: GAME_MODE_NAMES[mode] })),
];

function modeOf(tab: string): GameMode | null {
  return GAME_MODES.find((mode) => mode === tab) ?? null;
}

function resultOf(game: ProfileGame): string {
  if (game.mode === 'sprint')
    return game.status === 'won' ? formatGameTime(game.duration) : 'Topped out';
  const result = { won: 'Won', lost: 'Lost', ended: 'Ended' }[game.status];
  // A match of one round needs no score.
  const rounds = game.score.reduce((total, won) => total + won, 0);
  return rounds > 1 || game.status === 'ended' ? `${result} ${game.score.join('–')}` : result;
}

@Component({
  selector: 'app-profile-games',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, FormButton, PlayerName, Tabs],
  host: { '[class]': 'styles.root' },
  template: `
    <div [class]="styles.top">
      <h2 [class]="styles.heading">Games</h2>
      <label appButton tone="secondary" size="sm" [class]="styles.open">
        Open replay file
        <input type="file" accept=".bbr" [class]="styles.file" (change)="openFile($event)" />
      </label>
    </div>
    <app-tabs label="Game mode" [tabs]="tabs" [(selected)]="tab" />
    @if (games().length === 0) {
      @if (loading()) {
        <span [class]="styles.spinner" role="status" aria-label="Loading the games"></span>
      } @else if (problem(); as text) {
        <p [class]="styles.muted">{{ text }}</p>
      } @else {
        <p [class]="styles.muted">No games yet.</p>
      }
    } @else {
      <table [class]="styles.table">
        <thead>
          <tr>
            <th scope="col" [class]="styles.head">Mode</th>
            <th scope="col" [class]="styles.head">Result</th>
            <th scope="col" [class]="styles.head">Against</th>
            <th scope="col" [class]="styles.head">Played</th>
            <th scope="col"><span [class]="styles.hidden">Replay</span></th>
          </tr>
        </thead>
        <tbody>
          @for (game of games(); track game.id) {
            <tr [class]="styles.row">
              <td [class]="styles.cell">{{ modeName[game.mode] }}</td>
              <td [class]="styles.number">{{ result(game) }}</td>
              <td [class]="styles.cell">
                @for (opponent of game.opponents; track $index) {
                  <app-player-name [username]="opponent.username" [plain]="!opponent.registered" />
                } @empty {
                  <span [class]="styles.muted">–</span>
                }
              </td>
              <td [class]="styles.muted">{{ date(game.playedAt) }}</td>
              <td [class]="styles.actions">
                @if (game.hasReplay) {
                  <a appButton size="sm" [routerLink]="['/replays', game.id]">Watch</a>
                  <button
                    type="button"
                    appButton
                    tone="ghost"
                    size="sm"
                    [pending]="downloading() === game.id"
                    (click)="download(game.id)"
                  >
                    Download
                  </button>
                } @else {
                  <span [class]="styles.muted">No replay</span>
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
      @if (hasMore()) {
        <div>
          <button type="button" appButton tone="secondary" [pending]="loading()" (click)="more()">
            Load more
          </button>
        </div>
      }
    }
  `,
})
export class ProfileGames {
  readonly username = input.required<string>();

  private readonly api = inject(ReplaysApiService);
  private readonly files = inject(ReplayFileStore);
  private readonly toasts = inject(ToastStore);

  protected readonly tabs = TABS;
  protected readonly modeName = GAME_MODE_NAMES;
  protected readonly tab = signal('all');
  protected readonly games = signal<ProfileGame[]>([]);
  protected readonly hasMore = signal(false);
  protected readonly loading = signal(false);
  protected readonly problem = signal<string | null>(null);
  protected readonly downloading = signal<string | null>(null);
  protected readonly result = resultOf;

  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    top: css({ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }),
    heading: css({ textStyle: 'heading.sub' }),
    open: css({ cursor: 'pointer', _focusWithin: { layerStyle: 'focusRing' } }),
    file: css({ srOnly: true }),
    spinner: spinner(),
    muted: css({ textStyle: 'body.small', layerStyle: 'muted' }),
    hidden: css({ srOnly: true }),
    table: css({ w: 'full', textStyle: 'body.default', borderCollapse: 'collapse' }),
    head: css({ textAlign: 'start', textStyle: 'body.small', layerStyle: 'muted', py: '8' }),
    row: css({ borderBlockStartWidth: 'thin', borderBlockStartColor: 'border.subtle' }),
    cell: css({ py: '8', pe: 'stack' }),
    number: css({ py: '8', pe: 'stack', fontVariantNumeric: 'tabular-nums' }),
    actions: css({ display: 'flex', justifyContent: 'flex-end', gap: 'field', py: '8' }),
  };

  constructor() {
    effect(() => {
      const username = this.username();
      const mode = modeOf(this.tab());
      this.games.set([]);
      void this.load(username, mode, null);
    });
  }

  protected date(playedAt: string): string {
    return new Date(playedAt).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }

  protected more(): void {
    void this.load(this.username(), modeOf(this.tab()), this.games().at(-1)?.playedAt ?? null);
  }

  protected async download(gameId: string): Promise<void> {
    this.downloading.set(gameId);
    try {
      const { file, seat } = await this.api.replay(gameId);
      await downloadReplay(file, seat);
    } catch (error: unknown) {
      this.toasts.error(`The replay couldn't be downloaded. ${errorMessage(error)}`);
    } finally {
      this.downloading.set(null);
    }
  }

  protected openFile(event: Event): void {
    if (!(event.target instanceof HTMLInputElement)) return;
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void this.files.open(file);
  }

  private async load(
    username: string,
    mode: GameMode | null,
    before: string | null,
  ): Promise<void> {
    this.loading.set(true);
    this.problem.set(null);
    try {
      const page = await this.api.profileGames(username, mode, before);
      // Only if the list still shows what was asked for
      if (username !== this.username() || mode !== modeOf(this.tab())) return;
      this.games.update((games) => [...games, ...page.games]);
      this.hasMore.set(page.hasMore);
    } catch (error: unknown) {
      this.problem.set(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}
