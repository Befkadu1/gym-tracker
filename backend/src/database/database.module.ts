import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SequelizeModule } from '@nestjs/sequelize';
import type { AppEnv } from '../config/env.validation';
import { buildSequelizeOptions } from './database.config';

/** Global, so any feature module can inject the Sequelize connection without importing this module again. */
@Global()
@Module({
  imports: [
    SequelizeModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppEnv, true>) =>
        buildSequelizeOptions({
          DB_HOST: config.getOrThrow('DB_HOST', { infer: true }),
          DB_PORT: config.getOrThrow('DB_PORT', { infer: true }),
          DB_NAME: config.getOrThrow('DB_NAME', { infer: true }),
          DB_USER: config.getOrThrow('DB_USER', { infer: true }),
          DB_PASSWORD: config.getOrThrow('DB_PASSWORD', { infer: true }),
        }),
    }),
  ],
  exports: [SequelizeModule],
})
export class DatabaseModule {}
