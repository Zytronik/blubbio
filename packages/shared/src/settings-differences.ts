import type { GameSettings } from '@blubbio/game';
import { SETTING_FIELDS, settingValue } from './game-settings';
import { isRecord } from './guards';

export interface SettingsDifference {
  label: string;
  path: string;
  from: unknown;
  to: unknown;
}

function leaves(value: unknown, path: string): [string, unknown][] {
  if (Array.isArray(value)) {
    return value.flatMap((entry: unknown, index) => leaves(entry, `${path}[${index}]`));
  }
  if (isRecord(value)) {
    return Object.entries(value).flatMap(([key, entry]) => leaves(entry, `${path}.${key}`));
  }
  return [[path, value]];
}

export function settingsDifferences(from: GameSettings, to: GameSettings): SettingsDifference[] {
  return SETTING_FIELDS.flatMap((field) => {
    const before = new Map(leaves(settingValue(from, field.key), field.key));
    const after = new Map(leaves(settingValue(to, field.key), field.key));
    const paths = [...new Set([...before.keys(), ...after.keys()])];
    return paths
      .filter((path) => before.get(path) !== after.get(path))
      .map((path) => ({
        label: field.label,
        path,
        from: before.get(path) ?? null,
        to: after.get(path) ?? null,
      }));
  });
}
