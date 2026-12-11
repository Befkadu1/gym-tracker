import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module';
import { AppEnv, EnvValidationError } from './config/env.validation';
import { configureApp } from './common/configure-app';

const logger = new Logger('Bootstrap');

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  // Global validation and error format, shared with the integration tests.
  configureApp(app);
  // On SIGTERM/SIGINT, close the database pool before exiting, so connections are not dropped mid-query.
  app.enableShutdownHooks();
  const config = app.get<ConfigService<AppEnv, true>>(ConfigService);
  const port = config.getOrThrow('PORT', { infer: true });

  await app.listen(port);
  logger.log(`Backend listening on port ${port}`);
}

bootstrap().catch((error: unknown) => {
  if (error instanceof EnvValidationError) {
    // A configuration mistake is the developer's to fix, so print only the readable list.
    logger.error(error.message);
  } else {
    // Anything else is unexpected. Keep the stack trace so the cause can be found.
    logger.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
  }
  process.exit(1);
});
