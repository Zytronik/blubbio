import { MOD_IDS, type ModId } from '@blubbio/game';
import type { SoloLeaderboard, SoloLeaderboardEntry } from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';

class SoloLeaderboardEntryResponse implements SoloLeaderboardEntry {
  rank: number;
  username: string;
  @ApiProperty({ type: String, nullable: true })
  avatarUrl: string | null;
  @ApiProperty({
    description: "ms for a sprint, points for a highscore, the levels' time reached for survival",
  })
  result: number;
  shotsPerSecond: number;
  @ApiProperty({ enum: MOD_IDS, isArray: true })
  mods: ModId[];
  @ApiProperty({ description: 'Where on the levels the run started (ms); 0 from the start' })
  headStart: number;
  achievedAt: string;
  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'The game to watch at /replays/:gameId; null when it was kept without a replay',
  })
  replayGameId: string | null;
}

export class SoloLeaderboardResponse implements SoloLeaderboard {
  entries: SoloLeaderboardEntryResponse[];
  @ApiProperty({ type: SoloLeaderboardEntryResponse, nullable: true })
  you: SoloLeaderboardEntryResponse | null;
}
