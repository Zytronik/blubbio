import type { SoloLeaderboardEntry, SoloMode } from './games';
import type { RankedStanding } from './ranked';

export type ProfileImageKind = 'avatar' | 'banner';

export const PROFILE_IMAGE_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];
export const PROFILE_IMAGE_MAX_BYTES = 2 * 1024 * 1024;

export function profileImageError(type: string, bytes: number): string | null {
  if (!PROFILE_IMAGE_TYPES.includes(type)) return 'Images can be JPEG, PNG or WebP.';
  if (bytes > PROFILE_IMAGE_MAX_BYTES) return 'Images can be up to 2 MB.';
  return null;
}

export interface PublicProfile {
  username: string;
  avatarUrl: string | null;
  bannerUrl: string | null;
  joinedAt: string;
  ranked: RankedStanding | null;
}

export interface ProfileBest extends Pick<SoloLeaderboardEntry, 'result'> {
  globalPlace: number;
  nationalPlace: number | null;
}

export interface ProfileRecords {
  bests: Record<SoloMode, ProfileBest | null>;
  playtimeMs: number;
  country: string | null;
}
