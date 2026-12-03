import { Injectable, Logger } from '@nestjs/common';
import { isCountryCode, isRecord } from '@blubbio/shared';
import type { Request } from 'express';
import { BlockList, isIP } from 'node:net';

const LOOKUP_TIMEOUT_MS = 1500;

// Local and private networks have no country: the dev machine, the container's own network.
const PRIVATE = new BlockList();
PRIVATE.addSubnet('127.0.0.0', 8, 'ipv4');
PRIVATE.addSubnet('10.0.0.0', 8, 'ipv4');
PRIVATE.addSubnet('172.16.0.0', 12, 'ipv4');
PRIVATE.addSubnet('192.168.0.0', 16, 'ipv4');
PRIVATE.addSubnet('169.254.0.0', 16, 'ipv4');
PRIVATE.addAddress('::1', 'ipv6');
PRIVATE.addSubnet('fc00::', 7, 'ipv6');
PRIVATE.addSubnet('fe80::', 10, 'ipv6');

@Injectable()
export class CountryLookup {
  private readonly logger = new Logger(CountryLookup.name);

  // `null` when it can't be told: a local address, the service down or too slow.
  async ofRequest(request: Request): Promise<string | null> {
    const ip = this.clientIp(request);
    if (ip === null) return null;
    try {
      const response = await fetch(
        `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,countryCode`,
        { signal: AbortSignal.timeout(LOOKUP_TIMEOUT_MS) },
      );
      const body: unknown = await response.json();
      if (!isRecord(body) || body['status'] !== 'success') return null;
      return isCountryCode(body['countryCode']) ? body['countryCode'] : null;
    } catch (error: unknown) {
      this.logger.warn(`Country lookup failed: ${String(error)}`);
      return null;
    }
  }

  // DigitalOcean's load balancer sets do-connecting-ip and drops one sent by the browser, unlike
  // x-forwarded-for, whose first entry the browser can make up.
  private clientIp(request: Request): string | null {
    const header = request.headers['do-connecting-ip'];
    const ip = (typeof header === 'string' ? header : (request.socket.remoteAddress ?? ''))
      .trim()
      .replace(/^::ffff:/, '');
    const family = isIP(ip);
    if (family === 0) return null;
    return PRIVATE.check(ip, family === 4 ? 'ipv4' : 'ipv6') ? null : ip;
  }
}
