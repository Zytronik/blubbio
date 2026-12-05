import { DEFAULT_HANDLING, type HandlingSettings } from '@blubbio/game';
import { isRecord, isWholeIn } from './guards';

export type ControlAction =
  | 'aimLeft'
  | 'aimRight'
  | 'aimToggle'
  | 'center'
  | 'mirror'
  | 'shoot'
  | 'hold'
  | 'rainbow'
  | 'restart'
  | 'back';

export const CONTROL_ACTIONS: readonly ControlAction[] = [
  'aimLeft',
  'aimRight',
  'aimToggle',
  'center',
  'mirror',
  'shoot',
  'hold',
  'rainbow',
  'restart',
  'back',
];

export const KEYS_PER_ACTION = 3;

export type Controls = Record<ControlAction, string[]>;

export interface AudioSettings {
  music: number;
  sfx: number;
}

// What the aim shows where a level has aim guides: how much of the shot's path (%), and where
// it lands
export interface PreviewSettings {
  aimLine: number;
  landing: boolean;
}

// Toasts; only registered players have friends to hear about
export interface NotificationSettings {
  friendsOnline: boolean;
}

export interface PlayerSettings {
  handling: HandlingSettings;
  controls: Controls;
  audio: AudioSettings;
  preview: PreviewSettings;
  notifications: NotificationSettings;
}

export const SETTING_LIMITS = {
  aimSpeed: { min: 1, max: 240 },
  volume: { min: 0, max: 100 },
  aimLine: { min: 0, max: 100 },
} as const;

export const DEFAULT_SETTINGS: PlayerSettings = {
  handling: DEFAULT_HANDLING,
  controls: {
    aimLeft: ['ArrowLeft'],
    aimRight: ['ArrowRight'],
    aimToggle: ['ShiftLeft'],
    center: ['ArrowUp'],
    mirror: ['ArrowDown'],
    shoot: ['Space'],
    hold: ['ControlLeft'],
    rainbow: ['KeyZ'],
    restart: ['KeyR'],
    back: ['Escape'],
  },
  audio: { music: 50, sfx: 50 },
  preview: { aimLine: 50, landing: true },
  notifications: { friendsOnline: true },
};

const KEY_CODE = /^[A-Za-z0-9]{1,32}$/;

function isKeyList(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= KEYS_PER_ACTION &&
    value.every((key: unknown) => typeof key === 'string' && KEY_CODE.test(key))
  );
}

function rangeMessage(name: string, limits: { min: number; max: number }): string {
  return `${name} is a whole number from ${limits.min} to ${limits.max}.`;
}

export function handlingError(value: unknown): string | null {
  if (!isRecord(value)) return 'Handling settings are missing.';
  if (!isWholeIn(value['aimSpeed'], SETTING_LIMITS.aimSpeed)) {
    return rangeMessage('Aim speed', SETTING_LIMITS.aimSpeed);
  }
  if (!isWholeIn(value['toggleAimSpeed'], SETTING_LIMITS.aimSpeed)) {
    return rangeMessage('Toggle aim speed', SETTING_LIMITS.aimSpeed);
  }
  return null;
}

export function audioError(value: unknown): string | null {
  if (!isRecord(value)) return 'Audio settings are missing.';
  if (!isWholeIn(value['music'], SETTING_LIMITS.volume)) {
    return rangeMessage('Music volume', SETTING_LIMITS.volume);
  }
  if (!isWholeIn(value['sfx'], SETTING_LIMITS.volume)) {
    return rangeMessage('Sound effects volume', SETTING_LIMITS.volume);
  }
  return null;
}

export function previewError(value: unknown): string | null {
  if (!isRecord(value)) return 'Preview settings are missing.';
  if (!isWholeIn(value['aimLine'], SETTING_LIMITS.aimLine)) {
    return rangeMessage('Aim line', SETTING_LIMITS.aimLine);
  }
  if (typeof value['landing'] !== 'boolean') return 'Choose whether the landing shows.';
  return null;
}

export function notificationsError(value: unknown): string | null {
  if (!isRecord(value) || typeof value['friendsOnline'] !== 'boolean') {
    return 'Notification settings are missing.';
  }
  return null;
}

export function controlsError(value: unknown): string | null {
  if (!isRecord(value)) return 'Controls are missing.';
  const used = new Set<string>();
  for (const action of CONTROL_ACTIONS) {
    const keys = value[action];
    if (!isKeyList(keys)) return `Every action needs a list of up to ${KEYS_PER_ACTION} keys.`;
    for (const key of keys) {
      if (used.has(key)) return `${key} is bound to two actions.`;
      used.add(key);
    }
  }
  return null;
}

export function parseSettings(value: unknown): PlayerSettings {
  const stored = isRecord(value) ? value : {};
  const handling = stored['handling'];
  const audio = stored['audio'];
  const preview = stored['preview'];
  const notifications = stored['notifications'];
  const controls = isRecord(stored['controls']) ? stored['controls'] : {};

  const used = new Set<string>();
  const parsedControls = {} as Controls;
  for (const action of CONTROL_ACTIONS) {
    const keys = controls[action];
    const wanted = isKeyList(keys) ? keys : DEFAULT_SETTINGS.controls[action];
    parsedControls[action] = wanted.filter((key) => !used.has(key));
    for (const key of parsedControls[action]) used.add(key);
  }

  return {
    handling:
      isRecord(handling) && handlingError(handling) === null
        ? {
            aimSpeed: Number(handling['aimSpeed']),
            toggleAimSpeed: Number(handling['toggleAimSpeed']),
          }
        : { ...DEFAULT_SETTINGS.handling },
    controls: parsedControls,
    audio:
      isRecord(audio) && audioError(audio) === null
        ? { music: Number(audio['music']), sfx: Number(audio['sfx']) }
        : { ...DEFAULT_SETTINGS.audio },
    preview:
      isRecord(preview) && previewError(preview) === null
        ? { aimLine: Number(preview['aimLine']), landing: preview['landing'] === true }
        : { ...DEFAULT_SETTINGS.preview },
    notifications:
      isRecord(notifications) && notificationsError(notifications) === null
        ? { friendsOnline: notifications['friendsOnline'] === true }
        : { ...DEFAULT_SETTINGS.notifications },
  };
}
