import { type GameState, angleAt, cellCenter, previewShot } from '@blubbio/game';
import { type Draw, bubble } from './draw';
import type { Layout } from './layout';

/** Where the next shot goes, the ghost bubble where it lands and the launcher, at game time `t` */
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
  const [start, ...rest] = shot.points;
  if (start !== undefined) {
    graphics.moveTo(start.x, start.y);
    for (const point of rest) graphics.lineTo(point.x, point.y);
    graphics.stroke({ width: 0.08, color: palette.aim, alpha: 0.5 });
    bubble(draw, cellCenter(board, shot.target), state.current, 0.3);
  }

  const launcher = shot.points[0] ?? { x: boardWidth / 2, y: boardHeight - 1 };
  const angle = (angleAt(state.aim, settings.rules, state.handling, t) / 1000) * (Math.PI / 180);
  graphics
    .moveTo(launcher.x, launcher.y)
    .lineTo(launcher.x + Math.cos(angle) * 3, launcher.y - Math.sin(angle) * 3)
    .stroke({ width: 0.25, color: palette.aim });
  bubble(draw, launcher, state.current);
}
