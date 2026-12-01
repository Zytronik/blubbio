import type { INestApplicationContext } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import type { Server, ServerOptions } from 'socket.io';

/** socket.io with the same allowed origins as the REST API: the web app runs on its own domain. */
export class SocketAdapter extends IoAdapter {
  constructor(
    app: INestApplicationContext,
    private readonly origins: string[],
  ) {
    super(app);
  }

  override createIOServer(port: number, options?: ServerOptions): Server {
    const cors = this.origins.length > 0 ? { origin: this.origins, credentials: true } : undefined;
    const server: Server = super.createIOServer(port, { ...options, cors });
    return server;
  }
}
