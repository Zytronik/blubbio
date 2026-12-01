import { computed, effect, inject, untracked } from '@angular/core';
import {
  CONTROL_ACTIONS,
  DEFAULT_SETTINGS,
  parseSettings,
  type ControlAction,
  type PlayerSettings,
} from '@blubbio/shared';
import { patchState, signalStore, withHooks, withMethods, withState } from '@ngrx/signals';
import { AudioService } from '../audio/audio.service';
import { AuthStore } from '../auth/auth.store';
import { errorMessage } from '../core/error-message';
import { ToastStore } from '../layout/toast.store';
import { loadGuestSettings, saveGuestSettings } from './guest-settings';
import { SettingsApiService } from './settings-api.service';

/** Sliders change settings many times a second; the account gets the last value. */
const SAVE_DELAY_MS = 800;

/**
 * The player's settings: a user's from their account, a guest's from the browser. Changes apply at
 * once and are saved in the background.
 */
export const SettingsStore = signalStore(
  { providedIn: 'root' },
  withState<{ settings: PlayerSettings }>({ settings: DEFAULT_SETTINGS }),
  withMethods(
    (
      store,
      auth = inject(AuthStore),
      api = inject(SettingsApiService),
      toasts = inject(ToastStore),
    ) => {
      let pendingSave: ReturnType<typeof setTimeout> | null = null;

      const saveToAccount = async (): Promise<void> => {
        pendingSave = null;
        try {
          await api.save(store.settings());
        } catch (error: unknown) {
          toasts.error(`Your settings couldn't be saved. ${errorMessage(error)}`);
        }
      };

      const save = (): void => {
        if (auth.user()?.role !== 'user') {
          saveGuestSettings(store.settings());
          return;
        }
        if (pendingSave !== null) clearTimeout(pendingSave);
        pendingSave = setTimeout(() => void saveToAccount(), SAVE_DELAY_MS);
      };

      return {
        /** For a new session: a change still waiting for the previous one is dropped. */
        async load(): Promise<void> {
          if (pendingSave !== null) clearTimeout(pendingSave);
          pendingSave = null;
          if (auth.user()?.role !== 'user') {
            patchState(store, { settings: loadGuestSettings() });
            return;
          }
          try {
            patchState(store, { settings: parseSettings(await api.get()) });
          } catch (error: unknown) {
            patchState(store, { settings: DEFAULT_SETTINGS });
            toasts.error(`Your settings couldn't be loaded. ${errorMessage(error)}`);
          }
        },

        update(change: Partial<PlayerSettings>): void {
          patchState(store, { settings: { ...store.settings(), ...change } });
          save();
        },

        /** Binds `keys` to `action`; an action that had one of them loses it. */
        bindKeys(action: ControlAction, keys: string[]): void {
          const current = store.settings().controls;
          const controls = { ...current };
          for (const other of CONTROL_ACTIONS) {
            controls[other] =
              other === action ? keys : current[other].filter((key) => !keys.includes(key));
          }
          patchState(store, { settings: { ...store.settings(), controls } });
          save();
        },
      };
    },
  ),
  withHooks({
    onInit(store): void {
      const auth = inject(AuthStore);
      const audio = inject(AudioService);
      const sessionUser = computed(() => auth.user()?.id ?? null);
      effect(() => {
        sessionUser();
        untracked(() => void store.load());
      });
      effect(() => audio.setVolumes(store.settings().audio));
    },
  }),
);
