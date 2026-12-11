import { isOneOf } from './guards';
import type { IsoTime } from './units';

export const FEATURE_STATUSES = [
  'open',
  'review',
  'planned',
  'now',
  'shipped',
  'declined',
] as const;
export type FeatureStatus = (typeof FEATURE_STATUSES)[number];

export const ROADMAP_COLUMNS = ['now', 'planned', 'shipped'] as const;

export const FEATURE_LIMITS = {
  title: { min: 3, max: 80 },
  description: { max: 500 },
} as const;

export interface FeatureRequest {
  id: number;
  title: string;
  description: string;
  author: string;
  createdAt: IsoTime;
  status: FeatureStatus;
  shippedIn: string | null;
  votes: number;
  voted: boolean;
}

export interface NewFeatureRequest {
  title: string;
  description: string;
}

export interface FeatureStatusChange {
  status: FeatureStatus;
}

export function onRoadmap({ status }: Pick<FeatureRequest, 'status'>): boolean {
  return isOneOf(ROADMAP_COLUMNS, status);
}
