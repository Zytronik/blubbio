import type { FeatureStatus } from '@blubbio/shared';

export const FEATURE_STATUS_NAMES: Readonly<Record<FeatureStatus, string>> = {
  open: 'Open',
  review: 'Under review',
  planned: 'Next',
  now: 'Now',
  shipped: 'Shipped',
  declined: 'Declined',
};
