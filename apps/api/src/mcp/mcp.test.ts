import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { GAME_RULES_VERSION } from '@blubbio/game';
import {
  DEFAULT_SETTINGS,
  type FeatureRequest,
  type GameRecord,
  type JsonRpcResponse,
  MAX_SOLO_DURATION_MS,
  type ActivityDay,
  type McpGame,
  type McpLadder,
  type McpLiveOverview,
  type McpPlayer,
  type RankedMatch,
  type McpSeason,
  type SeasonStats,
  type McpSettingsVersion,
  type McpSoloLeaderboard,
  type McpTool,
  type ModeSettings,
  type NewsItem,
  type SettingsDifference,
} from '@blubbio/shared';
import { describe, expect, it, vi } from 'vitest';
import { admin, register } from '../testing/accounts';
import { call } from '../testing/http';
import { MCP_TEST_TOKEN, type TestApi, useTestApi } from '../testing/test-api';
import { useSockets } from '../testing/sockets';
import { hasTestDatabase } from '../testing/test-database';

async function rpc(api: TestApi, method: string, params: object = {}): Promise<JsonRpcResponse> {
  const reply = await call<JsonRpcResponse>(api, 'POST', '/mcp', {
    token: MCP_TEST_TOKEN,
    body: { jsonrpc: '2.0', id: 1, method, params },
  });
  expect(reply.status).toBe(200);
  return reply.body;
}

async function toolText(api: TestApi, name: string, args: object = {}): Promise<string> {
  const answer = await rpc(api, 'tools/call', { name, arguments: args });
  if (!('result' in answer)) throw new Error(`${name} failed: ${answer.error.message}`);
  const { content, isError } = answer.result as { content: { text: string }[]; isError: boolean };
  return `${isError ? 'ERROR ' : ''}${content[0]?.text ?? ''}`;
}

async function tool<T>(api: TestApi, name: string, args: object = {}): Promise<T> {
  const text = await toolText(api, name, args);
  if (text.startsWith('ERROR ')) throw new Error(text);
  return JSON.parse(text) as T;
}

function documentedTools(): string[] {
  const doc = readFileSync(join(__dirname, '../../../../docs/api.md'), 'utf8');
  const section = doc.split('## MCP')[1]?.split('\n## ')[0] ?? '';
  return [...section.matchAll(/^- `([a-z_]+)`/gm)].flatMap(([, name]) => (name ? [name] : []));
}

describe.skipIf(!hasTestDatabase)('mcp', () => {
  const api = useTestApi();
  const connect = useSockets(() => api().url);

  describe('POST /mcp', () => {
    it('introduces itself and lists the tools docs/api.md describes', async () => {
      const hello = await rpc(api(), 'initialize', { protocolVersion: '2025-11-25' });
      expect(hello).toMatchObject({
        result: {
          protocolVersion: '2025-11-25',
          serverInfo: {
            name: 'blubbio',
            icons: [
              { src: 'https://blubb.io/favicon.svg', mimeType: 'image/svg+xml' },
              { src: 'https://blubb.io/icon-128.png', mimeType: 'image/png' },
            ],
          },
        },
      });
      const listed = await rpc(api(), 'tools/list');
      const tools = (listed as { result: { tools: McpTool[] } }).result.tools;
      expect(tools.map(({ name }) => name).toSorted()).toEqual(documentedTools().toSorted());
    });

    it('answers what every mode plays now and how it differs from another season', async () => {
      const boss = await admin(api());
      const versions = await tool<McpSettingsVersion[]>(api(), 'list_settings');
      const ranked = versions.find(({ mode }) => mode === 'versus');
      if (!ranked) throw new Error('Ranked is loaded');
      const current = await tool<ModeSettings>(api(), 'get_settings', {
        mode: 'versus',
      });
      expect(current.id).toBe(ranked.id);
      const before = current.settings.levels[0]?.attackMultiplier ?? 100;
      const levels = current.settings.levels.map((level, index) =>
        index === 0 ? { ...level, attackMultiplier: before + 50 } : level,
      );
      const saved = await call<ModeSettings>(api(), 'PUT', '/admin/game-settings/versus', {
        token: boss.token,
        body: { settings: { ...current.settings, levels }, basedOn: [current.id] },
      });
      expect(saved.status).toBe(200);
      const differences = await tool<SettingsDifference[]>(api(), 'compare_settings', {
        mode: 'versus',
        from: current.id,
        to: saved.body.id,
      });
      expect(differences).toEqual([
        { label: 'Levels', path: 'levels[0].attackMultiplier', from: before, to: before + 50 },
      ]);
      const seasons = await tool<McpSeason[]>(api(), 'list_seasons', {
        mode: 'versus',
      });
      expect(seasons.slice(0, 2).map(({ id, games }) => ({ id, games }))).toEqual([
        { id: saved.body.id, games: 0 },
        { id: current.id, games: 0 },
      ]);
    });

    it("counts a recorded game's stats and its season's games", async () => {
      const ann = await register(api(), 'Ann');
      const current = await tool<ModeSettings>(api(), 'get_settings', { mode: 'survival' });
      const recorded = await call<GameRecord>(api(), 'POST', '/games', {
        token: ann.token,
        body: {
          mode: 'survival',
          settingsId: current.id,
          rulesVersion: GAME_RULES_VERSION,
          seed: 1,
          handling: DEFAULT_SETTINGS.handling,
          headStart: 0,
          inputs: [],
          duration: MAX_SOLO_DURATION_MS,
        },
      });
      expect(recorded.status).toBe(201);
      const game = await tool<McpGame>(api(), 'get_game', { gameId: recorded.body.id });
      expect(game).toMatchObject({ id: recorded.body.id, mode: 'survival', seat: 0 });
      expect(game.rounds[0]?.boards[0]).toMatchObject({
        player: { username: 'Ann', registered: true },
        summary: { status: 'lost', stats: { shots: recorded.body.stats.shots } },
      });
      const seasons = await tool<McpSeason[]>(api(), 'list_seasons', { mode: 'survival' });
      expect(seasons[0]).toMatchObject({ id: current.id, games: 1, players: 1 });
      const board = await tool<McpSoloLeaderboard>(api(), 'solo_leaderboard', { mode: 'survival' });
      expect(board).toMatchObject({
        season: current.seasonId,
        entries: [{ rank: 1, username: 'Ann', replayGameId: recorded.body.id }],
      });
      const stats = await tool<SeasonStats>(api(), 'season_stats', { mode: 'survival' });
      expect(stats).toMatchObject({ season: current.id, games: 1, players: 1, won: 0 });
      expect(stats.metrics?.durationMs).toEqual({
        p10: recorded.body.duration,
        median: recorded.body.duration,
        p90: recorded.body.duration,
      });
      const days = await tool<ActivityDay[]>(api(), 'activity', { days: 3 });
      expect(days).toHaveLength(3);
      expect(days.at(-1)).toMatchObject({ games: 1, players: 1, registrations: 1 });
      const player = await tool<McpPlayer>(api(), 'player', { username: 'ann' });
      expect(player.profile.username).toBe('Ann');
      expect(player.bests.find(({ mode }) => mode === 'survival')?.best).toMatchObject({ rank: 1 });
      expect(player.recentGames.map(({ id }) => id)).toEqual([recorded.body.id]);
      expect(await tool<NewsItem[]>(api(), 'news')).toMatchObject([
        { username: 'Ann', mode: 'survival', rank: 1 },
      ]);
      expect(await toolText(api(), 'player', { username: 'Nobody' })).toMatch(/^ERROR/);
      const boss = await admin(api());
      await call(api(), 'PUT', `/admin/users/${ann.user.id}/ban`, { token: boss.token });
      expect(await tool<NewsItem[]>(api(), 'news')).toEqual([]);
      expect(await toolText(api(), 'activity', { days: 91 })).toMatch(/^ERROR days/);
      expect(await toolText(api(), 'solo_leaderboard', { mode: 'versus' })).toMatch(/^ERROR mode/);
      expect(
        await toolText(api(), 'solo_leaderboard', { mode: 'sprint', season: current.id }),
      ).toMatch(/^ERROR There's no sprint season/);
    });

    it("counts a ranked match once in its season's games", async () => {
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      const [annSocket, benSocket] = await Promise.all([connect(ann.token), connect(ben.token)]);
      const firstRound = new Promise((resolve) => annSocket.once('match:start', resolve));
      const handling = DEFAULT_SETTINGS.handling;
      await annSocket.emitWithAck('ranked:join', { handling });
      await benSocket.emitWithAck('ranked:join', { handling });
      await firstRound;
      benSocket.emit('room:leave');
      const current = await tool<ModeSettings>(api(), 'get_settings', { mode: 'versus' });
      await vi.waitFor(async () => {
        const [season] = await tool<McpSeason[]>(api(), 'list_seasons', { mode: 'versus' });
        expect(season).toMatchObject({ id: current.id, games: 1, players: 2 });
      });
      const [match] = await tool<RankedMatch[]>(api(), 'ranked_matches');
      expect(match?.season).toBe(current.id);
      expect(match?.players.map(({ player, won }) => [player.username, won]).toSorted()).toEqual([
        ['Ann', true],
        ['Ben', false],
      ]);
      expect(await tool<RankedMatch[]>(api(), 'ranked_matches', { username: 'Ben' })).toEqual([
        match,
      ]);
      const player = await tool<McpPlayer>(api(), 'player', { username: 'Ann' });
      expect(player.rankedMatches).toEqual([match]);
      const boss = await admin(api());
      await call(api(), 'PUT', `/admin/users/${ben.user.id}/ban`, { token: boss.token });
      expect(await tool<RankedMatch[]>(api(), 'ranked_matches')).toEqual([]);
      const empty = await tool<SeasonStats>(api(), 'season_stats', { mode: 'sprint' });
      expect(empty).toMatchObject({ games: 0, metrics: null });
    });

    it("lists players' feature requests, by status when asked", async () => {
      const ann = await register(api(), 'Ann');
      const boss = await admin(api());
      const posted = await call<FeatureRequest>(api(), 'POST', '/roadmap', {
        token: ann.token,
        body: { title: 'Spectator chat', description: '' },
      });
      await call(api(), 'PUT', `/admin/roadmap/${posted.body.id}/status`, {
        token: boss.token,
        body: { status: 'planned' },
      });
      expect(await tool<FeatureRequest[]>(api(), 'feature_requests')).toMatchObject([
        { title: 'Spectator chat', status: 'planned', votes: 1, voted: false },
      ]);
      expect(await tool<FeatureRequest[]>(api(), 'feature_requests', { status: 'open' })).toEqual(
        [],
      );
      await call(api(), 'POST', '/roadmap', {
        token: ann.token,
        body: { title: 'Bubble skins', description: '' },
      });
      await call(api(), 'PUT', `/admin/users/${ann.user.id}/ban`, { token: boss.token });
      expect(
        (await tool<FeatureRequest[]>(api(), 'feature_requests')).map(({ title }) => title),
      ).toEqual(['Spectator chat']);
    });

    it('shows the ladder and what is being played now', async () => {
      const ladder = await tool<McpLadder>(api(), 'ranked_ladder');
      expect(ladder.top).toEqual([]);
      expect(ladder.overview.ranks).toHaveLength(16);
      expect(ladder.overview.unranked).toBe(0);
      const ann = await register(api(), 'Ann');
      await connect(ann.token);
      await connect(ann.token);
      const live = await tool<McpLiveOverview>(api(), 'live_overview');
      expect(live).toMatchObject({
        online: [{ username: 'Ann', registered: true, activity: { kind: 'menus' } }],
        rooms: [],
        soloGames: [],
      });
    });

    it('tells a wrong tool or wrong arguments apart from a wrong method', async () => {
      expect(await toolText(api(), 'get_settings', { mode: 'chess' })).toMatch(/^ERROR mode is/);
      expect(await toolText(api(), 'get_settings', { mode: 'versus', season: 999_999 })).toMatch(
        /^ERROR There's no versus season/,
      );
      expect(await rpc(api(), 'tools/call', { name: 'drop_tables' })).toMatchObject({
        error: { code: -32602 },
      });
      expect(await rpc(api(), 'resources/list')).toMatchObject({ error: { code: -32601 } });
    });

    it('takes a notification without answering it', async () => {
      const reply = await call(api(), 'POST', '/mcp', {
        token: MCP_TEST_TOKEN,
        body: { jsonrpc: '2.0', method: 'notifications/initialized' },
      });
      expect(reply.status).toBe(202);
    });

    it('turns away a wrong token, and is off without MCP_TOKEN', async () => {
      const hello = { jsonrpc: '2.0', id: 1, method: 'ping' };
      const wrong = await call(api(), 'POST', '/mcp', { token: 'guess', body: hello });
      expect(wrong.status).toBe(401);
      const player = await register(api(), 'Ann');
      const signedIn = await call(api(), 'POST', '/mcp', { token: player.token, body: hello });
      expect(signedIn.status).toBe(401);
      const fromAPage = await call(api(), 'POST', '/mcp', {
        token: MCP_TEST_TOKEN,
        body: hello,
        headers: { Origin: 'https://example.com' },
      });
      expect(fromAPage.status).toBe(403);
      delete process.env['MCP_TOKEN'];
      try {
        const off = await call(api(), 'POST', '/mcp', { token: MCP_TEST_TOKEN, body: hello });
        expect(off.status).toBe(404);
      } finally {
        process.env['MCP_TOKEN'] = MCP_TEST_TOKEN;
      }
    });
  });

  describe('GET /mcp', () => {
    it('has no event stream', async () => {
      const reply = await call(api(), 'GET', '/mcp', { token: MCP_TEST_TOKEN });
      expect(reply.status).toBe(405);
    });
  });
});
