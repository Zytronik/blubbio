import type { AdminMessage, NewAdminMessage, NoticesOverview } from '@blubbio/shared';
import { describe, expect, it } from 'vitest';
import { type Account, admin, guest, register } from '../testing/accounts';
import { call } from '../testing/http';
import { useSockets } from '../testing/sockets';
import { useTestApi } from '../testing/test-api';
import { hasTestDatabase } from '../testing/test-database';

describe.skipIf(!hasTestDatabase)('messages', () => {
  const api = useTestApi();
  const connect = useSockets(() => api().url);

  async function send({ token }: Account, body: Partial<NewAdminMessage>): Promise<number> {
    return (await call(api(), 'POST', '/admin/messages', { token, body })).status;
  }

  async function kept({ token }: Account): Promise<string[]> {
    const { body } = await call<NoticesOverview>(api(), 'GET', '/notifications', { token });
    return body.notices.flatMap((notice) =>
      notice.kind === 'message' ? [`${notice.title}: ${notice.text}`] : [],
    );
  }

  describe('POST /admin/messages', () => {
    it('reaches everyone or one player, now and in their notifications', async () => {
      const boss = await admin(api());
      const ann = await register(api(), 'Ann');
      const ben = await register(api(), 'Ben');
      const { accessToken } = await guest(api());
      const heard: Record<string, AdminMessage[]> = { ann: [], ben: [], guest: [] };
      const sockets = await Promise.all(
        Object.entries({ ann: ann.token, ben: ben.token, guest: accessToken }).map(
          async ([name, token]) => {
            const socket = await connect(token);
            socket.on('admin:message', (message) => heard[name]?.push(message));
            return socket;
          },
        ),
      );
      expect(
        await send(boss, { title: ' Update ', text: ' Restart at 8 ', priority: 'high', to: null }),
      ).toBe(204);
      expect(
        await send(boss, { title: 'Hello', text: 'Hi Ann', priority: 'normal', to: 'ann' }),
      ).toBe(204);
      await Promise.all(sockets.map((socket) => socket.emitWithAck('clock:sync')));
      const restart = { title: 'Update', text: 'Restart at 8', priority: 'high' };
      expect(heard).toEqual({
        ann: [restart, { title: 'Hello', text: 'Hi Ann', priority: 'normal' }],
        ben: [restart],
        guest: [restart],
      });
      expect(await kept(ann)).toEqual(['Hello: Hi Ann', 'Update: Restart at 8']);
      expect(await kept(ben)).toEqual(['Update: Restart at 8']);
      expect(await kept(await register(api(), 'Late'))).toEqual([]);
    });

    it('refuses an empty or long title or text, an unknown player and a missing recipient', async () => {
      const boss = await admin(api());
      const ann = await register(api(), 'Ann');
      const message: NewAdminMessage = { title: 'Hello', text: 'Hi', priority: 'normal', to: null };
      expect(await send(boss, { ...message, title: '  ' })).toBe(400);
      expect(await send(boss, { ...message, title: 'a'.repeat(61) })).toBe(400);
      expect(await send(boss, { ...message, text: '  ' })).toBe(400);
      expect(await send(boss, { ...message, text: 'a'.repeat(201) })).toBe(400);
      expect(await send(boss, { title: 'Hello', text: 'Hi', priority: 'normal' })).toBe(400);
      expect(await send(boss, { ...message, to: 'Nobody' })).toBe(404);
      expect(await send(ann, message)).toBe(403);
      expect(await kept(ann)).toEqual([]);
    });
  });
});
