import {
  DEFAULT_HANDLING,
  GAME_RULES_VERSION,
  type MatchReplay,
  VERSUS_SETTINGS,
  boardReplays,
} from '@blubbio/game';
import { describe, expect, it } from 'vitest';
import { recordMatch, replayRecord } from './match';
import {
  type ReplayFile,
  type ReplaySeat,
  type Compress,
  type Decompress,
  decodeReplayFile,
  encodeReplayFile,
  replayFile,
  replayFileName,
  seatReplay,
} from './replays';

// Stands in for gzip: the format around the body is what's tested here.
const compress: Compress = (text) =>
  Promise.resolve(Uint8Array.from(text, (char) => char.charCodeAt(0)));
const decompress: Decompress = (bytes) => Promise.resolve(String.fromCharCode(...bytes));

const match: MatchReplay = {
  rulesVersion: GAME_RULES_VERSION,
  settings: VERSUS_SETTINGS,
  handlings: [DEFAULT_HANDLING, { aimSpeed: 90, toggleAimSpeed: 20 }],
  seed: 4_000_000_000,
  inputs: [
    { seat: 0, input: { t: 100, type: 'shoot' } },
    { seat: 1, input: { t: 150, type: 'press', control: 'left' } },
    { seat: 1, input: { t: 400, type: 'release', control: 'left' } },
    { seat: 0, input: { t: 900, type: 'shoot' } },
  ],
  duration: 5000,
};

const file = replayFile(
  'versus',
  '2026-12-04T09:41:12.000Z',
  [
    { username: 'vs_test_a', registered: true },
    { username: 'Guest-12', registered: false },
  ],
  boardReplays(match),
);

function withFirstSeat(changes: Partial<ReplaySeat>): ReplayFile {
  return {
    ...file,
    seats: file.seats.map((seat, i) => (i === 0 ? { ...seat, ...changes } : seat)),
  };
}

async function errorOf(bytes: Uint8Array): Promise<unknown> {
  return ((await decodeReplayFile(bytes, decompress)) as { error?: string }).error;
}

describe('replay files', () => {
  it('gives back the same replay', async () => {
    const bytes = await encodeReplayFile(file, compress);
    expect(await decodeReplayFile(bytes, decompress)).toEqual({ file });
    expect(seatReplay(file, 1).handling).toEqual(match.handlings[1]);
    expect(seatReplay(file, 0).inputs).toHaveLength(2);
  });

  it('names the file after the mode, the player and the time', () => {
    expect(replayFileName(file, 0)).toBe('blubbio-versus-vs_test_a-2026-12-04-0941.bbr');
    expect(replayFileName(withFirstSeat({ username: 'Deleted player' }), 0)).toBe(
      'blubbio-versus-Deleted_player-2026-12-04-0941.bbr',
    );
  });

  it('refuses other files, newer formats and damaged bodies', async () => {
    const bytes = await encodeReplayFile(file, compress);
    expect(await errorOf(Uint8Array.from([0x50, 0x4b, 3, 4]))).toMatch(/isn't a blubb.io replay/);
    expect(await errorOf(bytes.with(3, 2))).toMatch(/newer/);
    expect(await errorOf(bytes.subarray(0, bytes.length - 10))).toMatch(/damaged/);
    const edited = await encodeReplayFile(
      withFirstSeat({ handling: { aimSpeed: -1, toggleAimSpeed: 1 } }),
      compress,
    );
    expect(await errorOf(edited)).toMatch(/damaged/);
  });
});

describe('match records', () => {
  it("give back the match from the players' own inputs", () => {
    const start = { ...match, playerIds: ['a', 'b'], startsAt: 0 };
    expect(replayRecord(start, recordMatch(match))).toEqual(match);
  });
});
