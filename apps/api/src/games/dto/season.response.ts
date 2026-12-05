import type { Season } from '@blubbio/shared';

export class SeasonResponse implements Season {
  id: number;
  since: string;
  until: string | null;
}
