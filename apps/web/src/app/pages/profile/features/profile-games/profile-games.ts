import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  resource,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  GAME_MODES,
  SOLO_FINISH,
  SOLO_MODES,
  type GameMode,
  type ProfileGame,
  isOneOf,
  soloResult,
} from '@blubbio/shared';
import { css } from 'styled-system/css';
import { spinner } from 'styled-system/recipes';
import { FormButton } from '../../../../ui/form-button/form-button';
import { PlayerName } from '../../../../features/player-name/player-name';
import { SeasonPicker } from '../../../../ui/season-picker/season-picker';
import { type Tab, Tabs } from '../../../../ui/tabs/tabs';
import { errorMessage } from '../../../../core/api/error-message';
import { formatResult } from '../../../../core/game/format-result';
import { GameSettingsApiService } from '../../../../core/game/game-settings-api.service';
import { GAME_MODE_NAMES } from '../../../../core/game/mode-names';
import { downloadReplay } from '../../../../core/replays/replay-bytes';
import { ReplayFileStore } from '../../../../core/replays/replay-file.store';
import { ReplaysApiService } from '../../../../core/replays/replays-api.service';
import { ToastStore } from '../../../../core/toasts/toast.store';

const TABS: Tab[] = [
  { id: 'all', label: 'All' },
  ...GAME_MODES.map((mode) => ({ id: mode, label: GAME_MODE_NAMES[mode] })),
];

function modeOf(tab: string): GameMode | null {
  return GAME_MODES.find((mode) => mode === tab) ?? null;
}

// Which games the list shows; `season` only for sprints: the other modes' are a variant's each.
interface Filter {
  mode: GameMode | null;
  season: number | null;
}

function resultOf(game: ProfileGame): string {
  const { mode } = game;
  if (isOneOf(SOLO_MODES, mode)) {
    const finished = game.status === SOLO_FINISH[mode];
    return finished ? formatResult(mode, soloResult(mode, game, game)) : 'Topped out';
  }
  const result = { won: 'Won', lost: 'Lost', ended: 'Ended' }[game.status];
  // A match of one round needs no score.
  const rounds = game.score.reduce((total, won) => total + won, 0);
  return rounds > 1 || game.status === 'ended' ? `${result} ${game.score.join('–')}` : result;
}

@Component({
  selector: 'app-profile-games',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, FormButton, PlayerName, Tabs, SeasonPicker],
  host: { '[class]': 'styles.root' },
  template: `
    <div [class]="styles.top">
      <h2 [class]="styles.heading">Games</h2>
      <label appButton tone="secondary" size="sm" [class]="styles.open">
        Open replay file
        <input type="file" accept=".bbr" [class]="styles.file" (change)="openFile($event)" />
      </label>
    </div>
    <div [class]="styles.filters">
      <app-tabs label="Game mode" [tabs]="tabs" [(selected)]="tab" />
      @if (tab() === 'sprint') {
        @if (seasons.value(); as all) {
          <app-season-picker
            [seasons]="all"
            [selected]="shownSeason()"
            (selectedChange)="season.set($event)"
          />
        }
      }
    </div>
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
  private readonly gameSettings = inject(GameSettingsApiService);

  protected readonly tabs = TABS;
  protected readonly modeName = GAME_MODE_NAMES;
  protected readonly tab = signal('all');
  protected readonly seasons = resource({
    loader: () => this.gameSettings.seasons('sprint', 'standard'),
  });
  // null: the current season
  protected readonly season = signal<number | null>(null);
  protected readonly shownSeason = computed(
    () => this.season() ?? this.seasons.value()?.[0]?.id ?? null,
  );
  // Sprints wait for the seasons; without them (they failed) every sprint shows.
  private readonly filter = computed((): Filter | null => {
    const mode = modeOf(this.tab());
    if (mode !== 'sprint') return { mode, season: null };
    if (this.seasons.isLoading()) return null;
    return { mode, season: this.shownSeason() };
  });
  protected readonly games = signal<ProfileGame[]>([]);
  protected readonly hasMore = signal(false);
  protected readonly loading = signal(false);
  protected readonly problem = signal<string | null>(null);
  protected readonly downloading = signal<string | null>(null);
  protected readonly result = resultOf;

  protected readonly styles = {
    root: css({ display: 'flex', flexDir: 'column', gap: 'stack' }),
    top: css({ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }),
    filters: css({
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 'stack',
    }),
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
      const filter = this.filter();
      this.games.set([]);
      if (filter) void this.load(username, filter, null);
    });
  }

  protected date(playedAt: string): string {
    return new Date(playedAt).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }

  protected more(): void {
    const filter = this.filter();
    if (filter) void this.load(this.username(), filter, this.games().at(-1)?.playedAt ?? null);
  }

  protected async download(gameId: string): Promise<void> {
    this.downloading.set(gameId);
    try {
      const { file } = await this.api.replay(gameId);
      await downloadReplay(file);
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

  private async load(username: string, filter: Filter, before: string | null): Promise<void> {
    this.loading.set(true);
    this.problem.set(null);
    try {
      const page = await this.api.profileGames(username, filter, before);
      // Only if the list still shows what was asked for
      if (username !== this.username() || filter !== this.filter()) return;
      this.games.update((games) => [...games, ...page.games]);
      this.hasMore.set(page.hasMore);
    } catch (error: unknown) {
      this.problem.set(errorMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}
