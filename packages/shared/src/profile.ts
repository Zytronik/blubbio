/** `PUT` and `DELETE /api/users/me/<kind>` */
export type ProfileImageKind = 'avatar' | 'banner';

export const PROFILE_IMAGE_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp'];
export const PROFILE_IMAGE_MAX_BYTES = 2 * 1024 * 1024;

/** The message for an image that can't be uploaded, or `null` when it's fine */
export function profileImageError(type: string, bytes: number): string | null {
  if (!PROFILE_IMAGE_TYPES.includes(type)) return 'Images can be JPEG, PNG or WebP.';
  if (bytes > PROFILE_IMAGE_MAX_BYTES) return 'Images can be up to 2 MB.';
  return null;
}

/** Response of `GET /api/profiles/:username`: what every player sees of a registered one */
export interface PublicProfile {
  username: string;
  avatarUrl: string | null;
  bannerUrl: string | null;
  /** ISO 8601 */
  joinedAt: string;
}
