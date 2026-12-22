import { describe, expect, it } from 'vitest';
import { linkTarget } from './links';

const GAME = 'https://blubb.io';

describe('linkTarget', () => {
  it.each(['https://blubb.io/', 'https://blubb.io/admin/devtools'])('keeps %s in the app', (link) =>
    expect(linkTarget(link, GAME)).toBe('game'),
  );

  it.each([
    'https://x.com/intent/post?text=hi',
    'https://blubb.io.evil.com/',
    'mailto:hi@blubb.io',
    'https://blubb.io/app-passkey?challenge=AQ',
  ])('opens %s in the browser', (link) => expect(linkTarget(link, GAME)).toBe('browser'));

  it.each(['file:///etc/passwd', 'smb://server/share', 'http://blubb.io/', 'not a link'])(
    'opens %s nowhere',
    (link) => expect(linkTarget(link, GAME)).toBe('blocked'),
  );
});
