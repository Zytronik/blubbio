import type { Season } from '@blubbio/shared';

export class SeasonResponse implements Season {
  id: number;
  name: string;
  since: string;
  until: string | null;
}
