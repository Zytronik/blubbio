import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { APP_VERSION } from '@blubbio/shared';
import { HealthResponse } from './dto/health.response';

@ApiTags('health')
@Controller('health')
export class HealthController {
  /** Whether the API is up, and which release runs. DigitalOcean's health check. */
  @Get()
  check(): HealthResponse {
    return { status: 'ok', version: APP_VERSION };
  }
}
