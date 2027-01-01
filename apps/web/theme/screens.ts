export const STAGE = { width: 1520, height: 900 } as const;

export const SCREEN_LIMITS = {
  wideWidth: 1024,
  wideHeight: 600,
  shortHeight: 860,
  sidewaysWidth: 680,
  lowHeight: 480,
};

export const WIDE_SCREEN = `(min-width: ${SCREEN_LIMITS.wideWidth}px) and (min-height: ${SCREEN_LIMITS.wideHeight}px) and (orientation: landscape)`;
