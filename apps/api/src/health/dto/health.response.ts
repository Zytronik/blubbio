import { ApiProperty } from '@nestjs/swagger';
import type { HealthResponse as Health } from '@blubbio/shared';

export class HealthResponse implements Health {
  /** Always `ok` while the API runs */
  @ApiProperty({ enum: ['ok'] })
  status: 'ok';

  /** The running release, e.g. `1.2.0` */
  version: string;
}
