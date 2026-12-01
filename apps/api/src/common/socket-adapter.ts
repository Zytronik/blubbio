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
    const cors = { origin: this.origins, credentials: true };
    // socket.io fills in every option left out, so a partial set is all it needs.
    const merged = this.origins.length > 0 ? ({ ...options, cors } as ServerOptions) : options;
    const server: Server = super.createIOServer(port, merged);
    return server;
  }

}
