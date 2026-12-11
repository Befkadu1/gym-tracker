import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { HealthService } from './health.service';

@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  async check(): Promise<{ status: 'ok'; database: 'up' }> {
    const database = await this.healthService.checkDatabase();
    if (database === 'down') {
      throw new ServiceUnavailableException({ status: 'error', database });
    }
    return { status: 'ok', database };
  }
}
