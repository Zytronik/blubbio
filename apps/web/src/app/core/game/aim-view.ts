import type { PreviewSettings } from '@blubbio/shared';
import type { AimView } from '@blubbio/visuals';

export function aimView({ aimLine, landing }: PreviewSettings): AimView {
  return { line: aimLine / 100, landing };
}
