import { IsUUID } from 'class-validator';

/**
 * The :id path parameter for GET, PUT and DELETE. The global ValidationPipe checks it before the handler runs,
 * so a malformed id gets a 400 validation_failed response and never reaches PostgreSQL, where it would
 * fail as an invalid uuid (a 500).
 */
export class ExerciseIdParamDto {
  @IsUUID('all', { message: 'id must be a UUID' })
  id!: string;
}
