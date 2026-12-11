import { Injectable, Logger } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';

export type DatabaseStatus = 'up' | 'down';

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(private readonly sequelize: Sequelize) {}

  /**
   * Runs a real round trip to PostgreSQL. Only the error's class name is logged: driver messages
   * can contain the host, port or username, so they are never written to the logs either.
   */
  async checkDatabase(): Promise<DatabaseStatus> {
    try {
      await this.sequelize.authenticate();
      return 'up';
    } catch (error) {
      const reason = error instanceof Error ? error.name : 'UnknownError';
      this.logger.error(`Database check failed: ${reason}`);
      return 'down';
    }
  }
}
