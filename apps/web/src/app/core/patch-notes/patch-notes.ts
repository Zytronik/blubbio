import { parseChangelog, type PatchNote } from '@blubbio/shared';
import changelog from '../../../../../../CHANGELOG.md';

export const PATCH_NOTES: readonly PatchNote[] = parseChangelog(changelog);
