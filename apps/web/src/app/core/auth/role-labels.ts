import type { Role } from '@blubbio/shared';

export const ROLE_LABELS: Readonly<Record<Role, string>> = {
  guest: 'Guest',
  user: 'Registered',
  admin: 'Admin',
};
