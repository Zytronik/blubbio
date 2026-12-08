import {
  DEFAULT_HANDLING,
  GAME_RULES_VERSION,
  type GameSettings,
  type MatchReplay,
  VERSUS_SETTINGS,
  boardReplays,
  encodeInputs,
} from '@blubbio/game';
import { describe, expect, it } from 'vitest';
import { recordMatch, replayRecord } from './match';
import {
  type ReplayFile,
  type ReplayPlayer,
  type Compress,
  type Decompress,
  decodeReplayFile,
  encodeReplayFile,
  replayFile,
  replayFileName,
  roundWins,
  seatReplay,
  summarizeRounds,
} from './replays';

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
    { seat: 1, input: { t: 950, type: 'rainbow' } },
  ],
  duration: 5000,
};

const players: ReplayPlayer[] = [
  { username: 'vs_test_a', registered: true },
  { username: 'Guest-12', registered: false },
];

const file = replayFile('versus', '2026-12-04T09:41:12.000Z', players, [
  { boards: boardReplays(match), winner: 0 },
  { boards: boardReplays({ ...match, seed: 7, duration: 3000 }), winner: 1 },
  { boards: boardReplays({ ...match, seed: 8, rainbows: [40, 0] }), winner: 0 },
]);

function withFirstPlayer(changes: Partial<ReplayPlayer>): ReplayFile {
  return {
    ...file,
    players: file.players.map((player, i) => (i === 0 ? { ...player, ...changes } : player)),
  };
}

async function errorOf(bytes: Uint8Array): Promise<unknown> {
  return ((await decodeReplayFile(bytes, decompress)) as { error?: string }).error;
}

describe('replay files', () => {
  it('gives back the same replay', async () => {
    const bytes = await encodeReplayFile(file, compress);
    expect(await decodeReplayFile(bytes, decompress)).toEqual({ file });
    expect(seatReplay(file, 0, 1).handling).toEqual(match.handlings[1]);
    expect(seatReplay(file, 0, 0).inputs).toHaveLength(2);
    expect(seatReplay(file, 1, 0)).toMatchObject({ seed: 7, duration: 3000 });
    expect(roundWins(file)).toEqual([2, 1]);
    expect(seatReplay(file, 2, 0).rainbow).toBe(40);
    expect(seatReplay(file, 0, 0).rainbow).toBeUndefined();
  });

  it('reads a file from before rounds as one round', async () => {
    const [round] = file.rounds;
    const { players: _, rounds: __, ...header } = file;
    const body = {
      ...header,
      seed: round?.seed,
      duration: round?.duration,
      seats: round?.boards.map((board, seat) => ({
        ...file.players[seat],
        handling: board.handling,
        inputs: encodeInputs(board.inputs),
      })),
    };
    const bytes = Uint8Array.from([0x42, 0x42, 0x52, 1, ...(await compress(JSON.stringify(body)))]);
    const decoded = await decodeReplayFile(bytes, decompress);
    expect(decoded).toEqual({ file: { ...file, rounds: [{ ...round, winner: null }] } });
  });

  it('plays settings from before burning bubbles and the rainbow meter with both off', async () => {
    const { burning: _, rainbow: __, ...settings } = file.settings;
    const decoded = await decodeReplayFile(
      await encodeReplayFile(
        { ...file, rulesVersion: 1, settings: settings as GameSettings },
        compress,
      ),
      decompress,
    );
    expect(decoded).toMatchObject({
      file: { settings: { burning: { perBag: 0 }, rainbow: null } },
    });
  });

  it('names the file after the mode, the players and the time', () => {
    expect(replayFileName(file)).toBe('blubbio-versus-vs_test_a-vs-Guest-12-2026-12-04-0941.bbr');
    expect(replayFileName(withFirstPlayer({ username: 'Deleted player' }))).toBe(
      'blubbio-versus-Deleted_player-vs-Guest-12-2026-12-04-0941.bbr',
    );
    const solo = { ...file, players: file.players.slice(0, 1) };
    expect(replayFileName(solo)).toBe('blubbio-versus-vs_test_a-2026-12-04-0941.bbr');
    const lobby = { ...file, players: [...file.players, ...file.players, ...file.players] };
    expect(replayFileName(lobby)).toBe('blubbio-versus-vs_test_a-and-5-others-2026-12-04-0941.bbr');
  });

  it('refuses other files, newer formats and damaged bodies', async () => {
    const bytes = await encodeReplayFile(file, compress);
    expect(await errorOf(Uint8Array.from([0x50, 0x4b, 3, 4]))).toMatch(/isn't a blubb.io replay/);
    expect(await errorOf(bytes.with(3, 3))).toMatch(/newer/);
    expect(await errorOf(bytes.subarray(0, bytes.length - 10))).toMatch(/damaged/);
    const handling = { aimSpeed: -1, toggleAimSpeed: 1 };
    const rounds = file.rounds.map((round) => ({
      ...round,
      boards: round.boards.map((board) => ({ ...board, handling })),
    }));
    expect(await errorOf(await encodeReplayFile({ ...file, rounds }, compress))).toMatch(/damaged/);
    const winner = file.rounds.map((round) => ({ ...round, winner: 2 }));
    expect(await errorOf(await encodeReplayFile({ ...file, rounds: winner }, compress))).toMatch(
      /damaged/,
    );
    const rules = { ...file.settings.rules, rows: -3 };
    const settings = { ...file.settings, rules };
    expect(await errorOf(await encodeReplayFile({ ...file, settings }, compress))).toMatch(
      /damaged/,
    );
  });
});

describe('summarizeRounds', () => {
  it('counts every board of every round, and nothing under other rules', () => {
    const rounds = summarizeRounds(file);
    expect(rounds.map(({ boards }) => boards.length)).toEqual(
      file.rounds.map(({ boards }) => boards.length),
    );
    expect(rounds[0]?.boards[0]).toMatchObject({
      player: players[0],
      summary: { duration: 5000, stats: { shots: 2 } },
    });
    const older = summarizeRounds({ ...file, rulesVersion: GAME_RULES_VERSION - 1 });
    expect(older[0]?.boards.map(({ summary }) => summary)).toEqual([null, null]);
  });
});

describe('match records', () => {
  it("give back the match from the players' own inputs", () => {
    const start = { ...match, playerIds: ['a', 'b'], startsAt: 0 };
    expect(replayRecord(start, recordMatch(match))).toEqual(match);
  });
});
