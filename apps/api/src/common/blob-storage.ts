import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { del, put } from '@vercel/blob';

/** Public files in Vercel Blob. */
@Injectable()
export class BlobStorage {
  private readonly logger = new Logger(BlobStorage.name);

  constructor(private readonly config: ConfigService) {}

  /** Stores the file under a new URL each time, so browsers and the CDN never serve an old one. */
  async upload(path: string, data: Buffer, contentType: string): Promise<string> {
    const { url } = await put(path, data, {
      access: 'public',
      contentType,
      addRandomSuffix: true,
      token: this.token(),
    });
    return url;
  }

  /** Never fails: a leftover file only costs storage. */
  async remove(url: string): Promise<void> {
    await del(url, { token: this.token() }).catch((error: unknown) => {
      this.logger.warn(`Could not delete ${url}: ${String(error)}`);
    });
  }

  private token(): string {
    return this.config.getOrThrow<string>('BLOB_READ_WRITE_TOKEN');
  }
}
