import { DEFAULT_HANDLING, type HandlingSettings } from '@blubbio/game';
import { type Parsed, isRecord, isWholeIn, parserFrom } from './guards';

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

export interface NotificationSettings {
  friendsOnline: boolean;
}

export interface BubbleColors {
  hue: number;
  colorfulness: number;
}

export interface PlayerSettings {
  handling: HandlingSettings;
  controls: Controls;
  audio: AudioSettings;
  notifications: NotificationSettings;
  bubbles: BubbleColors | null;
}

export const SETTING_LIMITS = {
  aimSpeed: { min: 1, max: 240 },
  volume: { min: 0, max: 100 },
  hue: { min: 0, max: 359 },
  colorfulness: { min: 0, max: 100 },
} as const;

export const DEFAULT_BUBBLE_COLORS: BubbleColors = { hue: 201, colorfulness: 100 };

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
  notifications: { friendsOnline: true },
  bubbles: null,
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

export const parseHandling = parserFrom<HandlingSettings>(handlingError, DEFAULT_HANDLING);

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

export function notificationsError(value: unknown): string | null {
  if (!isRecord(value) || typeof value['friendsOnline'] !== 'boolean') {
    return 'Notification settings are missing.';
  }
  return null;
}

export function bubblesError(value: unknown): string | null {
  if (value === null) return null;
  if (!isRecord(value)) return 'Bubble colors are missing.';
  if (!isWholeIn(value['hue'], SETTING_LIMITS.hue)) {
    return rangeMessage('Hue', SETTING_LIMITS.hue);
  }
  if (!isWholeIn(value['colorfulness'], SETTING_LIMITS.colorfulness)) {
    return rangeMessage('Colorfulness', SETTING_LIMITS.colorfulness);
  }
  return null;
}

const parseBubbles = parserFrom<BubbleColors>(bubblesError, DEFAULT_BUBBLE_COLORS);

const parseAudio = parserFrom<AudioSettings>(audioError, DEFAULT_SETTINGS.audio);
const parseNotifications = parserFrom<NotificationSettings>(
  notificationsError,
  DEFAULT_SETTINGS.notifications,
);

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

function orDefault<T extends object>(parsed: Parsed<T>, fallback: T): T {
  return parsed.ok ? parsed.value : { ...fallback };
}

export function parseSettings(value: unknown): PlayerSettings {
  const stored = isRecord(value) ? value : {};
  const controls = isRecord(stored['controls']) ? stored['controls'] : {};

  const used = new Set<string>();
  const parsedControls: Controls = { ...DEFAULT_SETTINGS.controls };
  for (const action of CONTROL_ACTIONS) {
    const keys = controls[action];
    const wanted = isKeyList(keys) ? keys : DEFAULT_SETTINGS.controls[action];
    parsedControls[action] = wanted.filter((key) => !used.has(key));
    for (const key of parsedControls[action]) used.add(key);
  }

  return {
    handling: orDefault(parseHandling(stored['handling']), DEFAULT_SETTINGS.handling),
    controls: parsedControls,
    audio: orDefault(parseAudio(stored['audio']), DEFAULT_SETTINGS.audio),
    notifications: orDefault(
      parseNotifications(stored['notifications']),
      DEFAULT_SETTINGS.notifications,
    ),
    bubbles: parsedBubbles(stored['bubbles']),
  };
}

function parsedBubbles(value: unknown): BubbleColors | null {
  if (value === null || value === undefined) return null;
  const parsed = parseBubbles(value);
  return parsed.ok ? parsed.value : null;
}
