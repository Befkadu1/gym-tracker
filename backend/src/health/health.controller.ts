import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { HealthService } from './health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  async check(): Promise<{ status: 'ok'; database: 'up' }> {
    const database = await this.healthService.checkDatabase();
    if (database === 'down') {
      // No payload: the common error filter sends the one error shape for every error.
      throw new ServiceUnavailableException();
    }
    return { status: 'ok', database };
  }
}
