type Media = 'min-device' | 'any-hover' | '(pointer: fine)' | '(pointer: coarse)';

export function deviceWith(media: Partial<Record<Media, boolean>>): () => void {
  const real = window.matchMedia;
  window.matchMedia = (query): MediaQueryList => {
    const known = Object.entries(media).find(([name]) => query.includes(name));
    if (!known) return real.call(window, query);
    return real.call(window, known[1] ? 'all' : 'not all');
  };
  return (): void => void (window.matchMedia = real);
}

export const TABLET = { '(pointer: fine)': false, '(pointer: coarse)': true } as const;
export const TABLET_WITH_A_MOUSE = { ...TABLET, 'any-hover': true } as const;
export const PHONE = { ...TABLET, 'min-device': false } as const;
