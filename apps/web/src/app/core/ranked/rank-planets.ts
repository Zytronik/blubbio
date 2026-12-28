import type { RankId } from '@blubbio/shared';
import { css } from 'styled-system/css';

const inInk = css({ color: 'sky.ink' });
const inLight = css({ color: 'sky.star' });
const inShade = css({ color: 'sky.star', layerStyle: 'overLight' });

const WORDS: Readonly<Record<RankId, string>> = {
  e_minus: inLight,
  e_plus: inLight,
  d_minus: inLight,
  d_plus: inInk,
  c_minus: inLight,
  c_plus: inLight,
  b_minus: inInk,
  b_plus: inInk,
  a_minus: inInk,
  a_plus: inInk,
  s_minus: inInk,
  s_plus: inInk,
  w_minus: inShade,
  w_plus: inShade,
  p_minus: inShade,
  p_plus: inShade,
};

export function wordsOnRank(rank: RankId | null): string {
  return rank ? WORDS[rank] : inLight;
}

export function rankPlanet(rank: RankId): string {
  return `/images/ranks/${rank}.svg`;
}
