import { Injectable, Logger } from '@nestjs/common';
import { isCountryCode, isRecord } from '@blubbio/shared';
import type { Request } from 'express';
import { clientIp } from './client-ip';

const LOOKUP_TIMEOUT_MS = 1500;

@Injectable()
export class CountryLookup {
  private readonly logger = new Logger(CountryLookup.name);

  async ofRequest(request: Request): Promise<string | null> {
    const ip = clientIp(request);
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
}
