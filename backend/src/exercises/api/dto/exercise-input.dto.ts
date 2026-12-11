import { Transform } from 'class-transformer';
import { IsDefined, IsIn, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { EQUIPMENT, type Equipment } from '../../domain/equipment';
import { MUSCLE_GROUPS, type MuscleGroup } from '../../domain/muscle-group';

/** Trims text values. Anything else is returned unchanged, so the validators can reject it. */
function trimText(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

/**
 * The exercise fields a client sends. POST /exercises and PUT /exercises/:id both use these rules, so they
 * stay the same. Validation runs after the @Transform steps.
 * Decorators are applied bottom-up, so the bottom-most rule is checked first. The error filter reports
 * only the first failing rule per field, so each required field lists its "is required" rule last.
 */
export class ExerciseInputDto {
  @Transform(({ value }: { value: unknown }) => trimText(value))
  @Length(1, 100, { message: 'name must be between 1 and 100 characters' })
  @IsString({ message: 'name must be a string' })
  @IsDefined({ message: 'name is required' })
  name!: string;

  @Transform(({ value }: { value: unknown }) => trimText(value))
  @IsIn(MUSCLE_GROUPS, { message: `muscleGroup must be one of: ${MUSCLE_GROUPS.join(', ')}` })
  @IsDefined({ message: 'muscleGroup is required' })
  muscleGroup!: MuscleGroup;

  @Transform(({ value }: { value: unknown }) => trimText(value))
  @IsIn(EQUIPMENT, { message: `equipment must be one of: ${EQUIPMENT.join(', ')}` })
  @IsDefined({ message: 'equipment is required' })
  equipment!: Equipment;

  /** Optional. A blank string means "no description", so it becomes null. */
  @Transform(({ value }: { value: unknown }) => {
    const trimmed = trimText(value);
    return trimmed === '' ? null : trimmed;
  })
  @IsOptional()
  @IsString({ message: 'description must be a string' })
  @MaxLength(1000, { message: 'description must be at most 1000 characters' })
  description?: string | null;
}
