import { ApiProperty } from '@nestjs/swagger';
import type { HealthResponse as Health } from '@blubbio/shared';

export class HealthResponse implements Health {
  @ApiProperty({ enum: ['ok'] })
  status: 'ok';

  version: string;
}
