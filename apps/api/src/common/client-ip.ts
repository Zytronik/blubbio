import type { Request } from 'express';
import { BlockList, isIP } from 'node:net';

const PRIVATE = new BlockList();
PRIVATE.addSubnet('127.0.0.0', 8, 'ipv4');
PRIVATE.addSubnet('10.0.0.0', 8, 'ipv4');
PRIVATE.addSubnet('172.16.0.0', 12, 'ipv4');
PRIVATE.addSubnet('192.168.0.0', 16, 'ipv4');
PRIVATE.addSubnet('169.254.0.0', 16, 'ipv4');
PRIVATE.addAddress('::1', 'ipv6');
PRIVATE.addSubnet('fc00::', 7, 'ipv6');
PRIVATE.addSubnet('fe80::', 10, 'ipv6');

export function clientIp(request: Request): string | null {
  const header = request.headers['do-connecting-ip'];
  const ip = (typeof header === 'string' ? header : (request.socket.remoteAddress ?? ''))
    .trim()
    .replace(/^::ffff:/, '');
  const family = isIP(ip);
  if (family === 0) return null;
  return PRIVATE.check(ip, family === 4 ? 'ipv4' : 'ipv6') ? null : ip;
}
