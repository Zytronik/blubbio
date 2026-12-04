import type { SprintSeason } from '@blubbio/shared';

export class SprintSeasonResponse implements SprintSeason {
  id: number;
  since: string;
  until: string | null;
}
