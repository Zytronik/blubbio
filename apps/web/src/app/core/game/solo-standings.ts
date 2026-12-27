import {
  type ResourceRef,
  type Signal,
  type WritableSignal,
  computed,
  inject,
  linkedSignal,
  resource,
  signal,
} from '@angular/core';
import type { Season, SoloLeaderboard, SoloMode } from '@blubbio/shared';
import { loaded } from '../api/loaded';
import { AuthStore } from '../auth/auth.store';
import { GameSettingsApiService } from './game-settings-api.service';
import { GamesApiService } from './games-api.service';
import { loadGuestBests } from './guest-bests';

export type StandingsScope = 'me' | 'national' | 'global';

const EMPTY: Readonly<Record<SoloMode, Readonly<Record<StandingsScope, string>>>> = {
  sprint: {
    me: 'No finished sprints yet.',
    national: 'No times from your country yet. Be the first!',
    global: 'No times yet. Be the first!',
  },
  highscore: {
    me: 'No finished runs yet.',
    national: 'No scores from your country yet. Be the first!',
    global: 'No scores yet. Be the first!',
  },
  survival: {
    me: 'No survival runs yet.',
    national: 'No runs from your country yet. Be the first!',
    global: 'No runs yet. Be the first!',
  },
};

export const COUNTRY_UNKNOWN = "We couldn't tell which country you're playing from.";
const ONLY_IN_THIS_BROWSER = 'Saved in this browser only. Register to get on the leaderboards.';

export interface SoloStandings {
  scope: WritableSignal<StandingsScope>;
  scopes: Signal<{ id: StandingsScope; label: string }[]>;
  seasons: ResourceRef<Season[] | undefined>;
  allSeasons: Signal<Season[] | undefined>;
  season: WritableSignal<number | null>;
  shownSeason: Signal<number | null>;
  board: ResourceRef<SoloLeaderboard | undefined>;
  empty: Signal<string>;
  countryUnknown: Signal<string | null>;
  onlyInThisBrowser: Signal<string | null>;
}

export function soloStandings(mode: Signal<SoloMode>): SoloStandings {
  const api = inject(GamesApiService);
  const auth = inject(AuthStore);
  const gameSettings = inject(GameSettingsApiService);

  const scope = signal<StandingsScope>('global');
  const country = computed(() => auth.user()?.country ?? null);
  const seasons = resource({
    params: () => mode(),
    loader: ({ params }) => gameSettings.seasons(params),
  });
  const allSeasons = computed(() => loaded(seasons));
  const season = linkedSignal<unknown, number | null>({
    source: () => mode(),
    computation: () => null,
  });
  const shownSeason = computed(() => season() ?? allSeasons()?.[0]?.id ?? null);

  function guestBoard(of: SoloMode, inSeason: number): SoloLeaderboard {
    const username = auth.user()?.username ?? '';
    const firstSeason = allSeasons()?.at(-1)?.id ?? null;
    const entries = loadGuestBests(of, inSeason, firstSeason).map((best, index) => ({
      ...best,
      rank: index + 1,
      username,
      avatarUrl: null,
      replayGameId: null,
    }));
    return { entries, you: null };
  }

  const board = resource({
    params: () => {
      const shown = shownSeason();
      return shown === null ? undefined : { mode: mode(), scope: scope(), season: shown };
    },
    loader: async ({ params }): Promise<SoloLeaderboard> => {
      if (params.scope !== 'me') return api.leaderboard(params.mode, params.scope, params.season);
      if (auth.isGuest()) return guestBoard(params.mode, params.season);
      return api.mine(params.mode, params.season);
    },
  });

  return {
    scope,
    scopes: computed(() => [
      { id: 'me', label: 'Me' },
      { id: 'national', label: country() ? `National (${country()})` : 'National' },
      { id: 'global', label: 'Global' },
    ]),
    seasons,
    allSeasons,
    season,
    shownSeason,
    board,
    empty: computed(() => {
      const texts = EMPTY[mode()];
      return texts[scope()];
    }),
    countryUnknown: computed(() =>
      scope() === 'national' && country() === null ? COUNTRY_UNKNOWN : null,
    ),
    onlyInThisBrowser: computed(() =>
      scope() === 'me' && auth.isGuest() ? ONLY_IN_THIS_BROWSER : null,
    ),
  };
}
