// Glicko-2 (Glickman, "Example of the Glicko-2 system"), one match per rating period: ratings
// move after every ranked match, as in v1.

export interface Rating {
  rating: number;
  deviation: number;
  volatility: number;
}

export const NEW_RATING: Readonly<Rating> = { rating: 1500, deviation: 350, volatility: 0.06 };

// How much the volatility may change; Glickman suggests 0.3 to 1.2.
const TAU = 0.5;
const SCALE = 173.7178;
const EPSILON = 0.000001;

function g(phi: number): number {
  return 1 / Math.sqrt(1 + (3 * phi * phi) / (Math.PI * Math.PI));
}

function expected(mu: number, opponentMu: number, opponentPhi: number): number {
  return 1 / (1 + Math.exp(-g(opponentPhi) * (mu - opponentMu)));
}

// The chance that `player` beats `opponent`, 0–1
export function winChance(player: Rating, opponent: Rating): number {
  const phi = Math.hypot(player.deviation, opponent.deviation) / SCALE;
  return expected(player.rating / SCALE, opponent.rating / SCALE, phi);
}

// A rating after `periods` without a game: only its deviation grows, up to a new player's.
export function idle(rating: Rating, periods: number): Rating {
  if (periods <= 0) return rating;
  const phi = rating.deviation / SCALE;
  const grown = Math.sqrt(phi * phi + periods * rating.volatility * rating.volatility) * SCALE;
  return { ...rating, deviation: Math.min(NEW_RATING.deviation, grown) };
}

// `results`: each game of the period, the score 1 for a win and 0 for a loss.
export function rate(
  player: Rating,
  results: readonly { opponent: Rating; score: number }[],
): Rating {
  if (results.length === 0) return idle(player, 1);
  const mu = (player.rating - NEW_RATING.rating) / SCALE;
  const phi = player.deviation / SCALE;
  const sigma = player.volatility;
  const games = results.map(({ opponent, score }) => {
    const opponentMu = (opponent.rating - NEW_RATING.rating) / SCALE;
    const opponentPhi = opponent.deviation / SCALE;
    return { g: g(opponentPhi), e: expected(mu, opponentMu, opponentPhi), score };
  });
  const v = 1 / games.reduce((sum, game) => sum + game.g * game.g * game.e * (1 - game.e), 0);
  const improvement = games.reduce((sum, game) => sum + game.g * (game.score - game.e), 0);
  const delta = v * improvement;

  const a = Math.log(sigma * sigma);
  const f = (x: number): number => {
    const ex = Math.exp(x);
    const d = phi * phi + v + ex;
    return (ex * (delta * delta - d)) / (2 * d * d) - (x - a) / (TAU * TAU);
  };
  let low = a;
  let high: number;
  if (delta * delta > phi * phi + v) {
    high = Math.log(delta * delta - phi * phi - v);
  } else {
    let k = 1;
    while (f(a - k * TAU) < 0) k++;
    high = a - k * TAU;
  }
  let fLow = f(low);
  let fHigh = f(high);
  while (Math.abs(high - low) > EPSILON) {
    const next = low + ((low - high) * fLow) / (fHigh - fLow);
    const fNext = f(next);
    if (fNext * fHigh <= 0) {
      low = high;
      fLow = fHigh;
    } else {
      fLow /= 2;
    }
    high = next;
    fHigh = fNext;
  }
  const volatility = Math.exp(low / 2);

  const phiStar = Math.sqrt(phi * phi + volatility * volatility);
  const newPhi = 1 / Math.sqrt(1 / (phiStar * phiStar) + 1 / v);
  const newMu = mu + newPhi * newPhi * improvement;
  return {
    rating: newMu * SCALE + NEW_RATING.rating,
    deviation: Math.min(NEW_RATING.deviation, newPhi * SCALE),
    volatility,
  };
}
