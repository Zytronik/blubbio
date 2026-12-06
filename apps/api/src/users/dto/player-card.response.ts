import type { PlayerCard } from '@blubbio/shared';
import { ApiProperty } from '@nestjs/swagger';

export class PlayerCardResponse implements PlayerCard {
  id: string;
  username: string;

  @ApiProperty({ type: 'string', nullable: true })
  avatarUrl: string | null;

  @ApiProperty({ type: 'string', nullable: true, description: 'ISO country code' })
  country: string | null;
}
