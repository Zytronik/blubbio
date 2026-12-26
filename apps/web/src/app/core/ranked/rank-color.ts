import { rankOf, type RankId } from '@blubbio/shared';
import { css } from 'styled-system/css';

const TIERS: Readonly<Record<string, string>> = {
  e: css({ color: 'rank.e' }),
  d: css({ color: 'rank.d' }),
  c: css({ color: 'rank.c' }),
  b: css({ color: 'rank.b' }),
  a: css({ color: 'rank.a' }),
  s: css({ color: 'rank.s' }),
  w: css({ color: 'rank.w' }),
  p: css({ color: 'rank.p' }),
};

export function rankColor(rank: RankId): string {
  return TIERS[rankOf(rank).name.charAt(0).toLowerCase()] ?? '';
}
