import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  audioError,
  controlsError,
  handlingError,
  parseHandling,
  parseSettings,
} from './settings';

describe('settings', () => {
  it('parses handling into a value or says what is wrong', () => {
    expect(parseHandling(DEFAULT_SETTINGS.handling)).toEqual({
      ok: true,
      value: DEFAULT_SETTINGS.handling,
    });
    expect(parseHandling({ aimSpeed: 0, toggleAimSpeed: 1 })).toEqual({
      ok: false,
      error: handlingError({ aimSpeed: 0, toggleAimSpeed: 1 }),
    });
  });

  it('accepts the defaults', () => {
    expect(handlingError(DEFAULT_SETTINGS.handling)).toBeNull();
    expect(controlsError(DEFAULT_SETTINGS.controls)).toBeNull();
    expect(audioError(DEFAULT_SETTINGS.audio)).toBeNull();
  });

  it('rejects speeds and volumes out of range or with fractions', () => {
    expect(handlingError({ aimSpeed: 0, toggleAimSpeed: 1 })).not.toBeNull();
    expect(handlingError({ aimSpeed: 60, toggleAimSpeed: 241 })).not.toBeNull();
    expect(handlingError({ aimSpeed: 60, toggleAimSpeed: 1.5 })).not.toBeNull();
    expect(audioError({ music: 101, sfx: 0 })).not.toBeNull();
  });

  it('rejects a key bound to two actions, too many keys and missing actions', () => {
    expect(controlsError({ ...DEFAULT_SETTINGS.controls, shoot: ['ArrowLeft'] })).toMatch(
      'two actions',
    );
    expect(
      controlsError({ ...DEFAULT_SETTINGS.controls, shoot: ['Space', 'KeyA', 'KeyB', 'KeyC'] }),
    ).not.toBeNull();
    expect(controlsError({ aimLeft: ['ArrowLeft'] })).not.toBeNull();
  });

  it('falls back to defaults part by part and drops unknown fields', () => {
    const parsed = parseSettings({
      handling: { aimSpeed: 90, toggleAimSpeed: 2, extra: true },
      audio: 'loud',
      notifications: { friendsOnline: false, extra: 1 },
      controls: { shoot: ['KeyJ'] },
    });
    expect(parsed.handling).toEqual({ aimSpeed: 90, toggleAimSpeed: 2 });
    expect(parsed.audio).toEqual(DEFAULT_SETTINGS.audio);
    expect(parsed.notifications).toEqual({ friendsOnline: false });
    expect(parsed.controls.shoot).toEqual(['KeyJ']);
    expect(parsed.controls.hold).toEqual(DEFAULT_SETTINGS.controls.hold);
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
  });

  it('keeps a key bound twice with the first action only', () => {
    const parsed = parseSettings({ controls: { aimLeft: ['KeyA'], shoot: ['KeyA', 'Space'] } });
    expect(parsed.controls.aimLeft).toEqual(['KeyA']);
    expect(parsed.controls.shoot).toEqual(['Space']);
    expect(controlsError(parsed.controls)).toBeNull();
  });
});
