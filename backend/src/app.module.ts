import { join } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from './config/env.validation';
import { DatabaseModule } from './database/database.module';
import { ExercisesModule } from './exercises/exercises.module';
import { HealthModule } from './health/health.module';
import { WorkoutsModule } from './workouts/workouts.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // The shared .env file lives at the repository root. This file sits two folders
      // below it, both in src/ and in dist/, so the path is resolved from __dirname
      // rather than from wherever the command was started. A missing file is fine:
      // real environment variables take precedence and are validated the same way.
      envFilePath: join(__dirname, '..', '..', '.env'),
      // Runs at startup, before any provider is created. If it throws, the app never starts.
      validate: validateEnv,
    }),
    DatabaseModule,
    HealthModule,
    ExercisesModule,
    WorkoutsModule,
  ],
})
export class AppModule {}
