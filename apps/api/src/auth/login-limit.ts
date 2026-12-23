import { HttpException, HttpStatus, Injectable, UnauthorizedException } from '@nestjs/common';
import { isIPv6 } from 'node:net';

export const MAX_FAILED_LOGINS = 10;
export const LOGIN_WINDOW_MS = 10 * 60_000;

function networkOf(ip: string): string {
  if (!isIPv6(ip)) return ip;
  const [start = ''] = ip.toLowerCase().split('::');
  return [...start.split(':'), '0', '0', '0', '0'].slice(0, 4).join(':');
}

@Injectable()
export class LoginLimit {
  private readonly failures = new Map<string, number>();
  private windowEndsAt = 0;

  async run<T>(ip: string | null, logIn: () => Promise<T>): Promise<T> {
    if (ip === null) return logIn();
    if (Date.now() >= this.windowEndsAt) {
      this.failures.clear();
      this.windowEndsAt = Date.now() + LOGIN_WINDOW_MS;
    }
    const network = networkOf(ip);
    const failed = this.failures.get(network) ?? 0;
    if (failed >= MAX_FAILED_LOGINS) {
      throw new HttpException(
        'Too many failed logins. Try again in a few minutes.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    this.failures.set(network, failed + 1);
    let refused = false;
    try {
      return await logIn();
    } catch (error: unknown) {
      refused = error instanceof UnauthorizedException;
      throw error;
    } finally {
      if (!refused) this.failures.set(network, Math.max(0, (this.failures.get(network) ?? 0) - 1));
    }
  }
}
