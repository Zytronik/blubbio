import { ApiProperty } from '@nestjs/swagger';
import type { SprintLeaderboard, SprintLeaderboardEntry } from '@blubbio/shared';

class SprintLeaderboardEntryResponse implements SprintLeaderboardEntry {
  rank: number;
  username: string;
  @ApiProperty({ type: String, nullable: true })
  avatarUrl: string | null;
  time: number;
  shotsPerSecond: number;
  achievedAt: string;
  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'The game to watch at /replays/:gameId; null when it was kept without a replay',
  })
  replayGameId: string | null;
}

export class SprintLeaderboardResponse implements SprintLeaderboard {
  entries: SprintLeaderboardEntryResponse[];
  @ApiProperty({ type: SprintLeaderboardEntryResponse, nullable: true })
  you: SprintLeaderboardEntryResponse | null;
}
