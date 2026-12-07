import type { INestApplicationContext } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import type { Server, ServerOptions } from 'socket.io';

export class SocketAdapter extends IoAdapter {
  constructor(
    app: INestApplicationContext,
    private readonly origins: string[],
  ) {
    super(app);
  }

  override createIOServer(port: number, options: ServerOptions): Server {
    const cors = { origin: this.origins, credentials: true };
    const merged = this.origins.length > 0 ? { ...options, cors } : options;
    const server: Server = super.createIOServer(port, merged);
    return server;
  }
}
