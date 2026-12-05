import { type GameState, aimGuideAt, angleAt, cellCenter, previewShot } from '@blubbio/game';
import { type Draw, dealtBubble } from './draw';
import type { Layout } from './layout';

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
  const [start, ...rest] = shot.points;
  if (start !== undefined && guide.line > 0) {
    graphics.moveTo(start.x, start.y);
    for (const point of rest) graphics.lineTo(point.x, point.y);
    graphics.stroke({ width: 0.08, color: palette.aim, alpha: 0.5 * guide.line });
  }
  if (start !== undefined && guide.landing > 0) {
    dealtBubble(draw, cellCenter(board, shot.target), state.current, 0.3 * guide.landing);
  }

  const launcher = shot.points[0] ?? { x: boardWidth / 2, y: boardHeight - 1 };
  const angle = (angleAt(state.aim, settings.rules, state.handling, t) / 1000) * (Math.PI / 180);
  graphics
    .moveTo(launcher.x, launcher.y)
    .lineTo(launcher.x + Math.cos(angle) * 3, launcher.y - Math.sin(angle) * 3)
    .stroke({ width: 0.25, color: palette.aim });
  dealtBubble(draw, launcher, state.current);
}
