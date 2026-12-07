import {
  type GameState,
  type Point,
  aimGuideAt,
  angleAt,
  cellCenter,
  previewShot,
} from '@blubbio/game';
import { type Draw, dealtBubble } from './draw';
import type { Layout } from './layout';
import { pathLength, pointAlong } from './path';

const GUIDE_PIECE = 0.2;

function drawGuide(draw: Draw, points: Point[], share: number, alpha: number): void {
  const shown = pathLength(points) * share;
  for (let at = 0; at < shown; at += GUIDE_PIECE) {
    const from = pointAlong(points, at);
    const to = pointAlong(points, Math.min(shown, at + GUIDE_PIECE));
    draw.graphics
      .moveTo(from.x, from.y)
      .lineTo(to.x, to.y)
      .stroke({ width: 0.08, color: draw.palette.aim, alpha: alpha * (1 - at / shown) });
  }
}

export function drawAim(
  draw: Draw,
  state: GameState,
  { boardWidth, boardHeight }: Layout,
  t: number,
): void {
  if (state.status !== 'playing') return;
  const { graphics, palette } = draw;
  const { board, settings } = state;

  const shot = previewShot(state, t);
  const guide = aimGuideAt(state, t);
  const [start] = shot.points;
  if (start !== undefined && guide.line > 0) {
    drawGuide(draw, shot.points, settings.aimLength / 100, 0.5 * guide.line);
  }
  const landing = guide.landing * (settings.landingBubble / 100);
  if (start !== undefined && landing > 0) {
    dealtBubble(draw, cellCenter(board, shot.target), state.current, 0.3 * landing);
  }

  const launcher = shot.points[0] ?? { x: boardWidth / 2, y: boardHeight - 1 };
  const angle = (angleAt(state.aim, settings.rules, state.handling, t) / 1000) * (Math.PI / 180);
  graphics
    .moveTo(launcher.x, launcher.y)
    .lineTo(launcher.x + Math.cos(angle) * 3, launcher.y - Math.sin(angle) * 3)
    .stroke({ width: 0.25, color: palette.aim });
  dealtBubble(draw, launcher, state.current);
}
