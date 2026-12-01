import { parseChangelog, type PatchNote } from '@blubbio/shared';
import changelog from '../../../../../CHANGELOG.md';

/** Every release's notes, newest first, from release-please's CHANGELOG.md at build time. */
export const PATCH_NOTES: readonly PatchNote[] = parseChangelog(changelog);
