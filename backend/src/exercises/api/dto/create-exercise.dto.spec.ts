import { ArgumentMetadata, ValidationPipe } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { VALIDATION_PIPE_OPTIONS } from '../../../common/configure-app';
import { ValidationDetail, ValidationFailedException } from '../../../common/validation-failed.exception';
import { CreateExerciseDto } from './create-exercise.dto';

// The tests use the same pipe options as the running app, so they check the real validation path.
const pipe = new ValidationPipe(VALIDATION_PIPE_OPTIONS);
const metadata: ArgumentMetadata = { type: 'body', metatype: CreateExerciseDto };

const validBody = {
  name: 'Bench press',
  muscleGroup: 'Chest',
  equipment: 'Barbell',
};

async function accept(body: unknown): Promise<CreateExerciseDto> {
  const result: unknown = await pipe.transform(body, metadata);
  return result as CreateExerciseDto;
}

async function rejectWith(body: unknown): Promise<readonly ValidationDetail[]> {
  try {
    await pipe.transform(body, metadata);
  } catch (error) {
    expect(error).toBeInstanceOf(ValidationFailedException);
    return (error as ValidationFailedException).details;
  }
  throw new Error('Expected validation to fail');
}

describe('CreateExerciseDto validation', () => {
  it('accepts a valid body', async () => {
    const dto = await accept(validBody);

    expect(dto).toMatchObject({ name: 'Bench press', muscleGroup: 'Chest', equipment: 'Barbell' });
  });

  it('trims the name, muscle group and equipment', async () => {
    const dto = await accept({ name: '  Bench press  ', muscleGroup: ' Chest ', equipment: ' Barbell\t' });

    expect(dto).toMatchObject({ name: 'Bench press', muscleGroup: 'Chest', equipment: 'Barbell' });
  });

  it('turns an empty description into null', async () => {
    const dto = await accept({ ...validBody, description: '' });

    expect(dto.description).toBeNull();
  });

  it('turns a whitespace-only description into null', async () => {
    const dto = await accept({ ...validBody, description: '   ' });

    expect(dto.description).toBeNull();
  });

  it('trims a non-empty description', async () => {
    const dto = await accept({ ...validBody, description: '  Flat bench.  ' });

    expect(dto.description).toBe('Flat bench.');
  });

  it('accepts a description of exactly 1000 characters', async () => {
    const dto = await accept({ ...validBody, description: 'a'.repeat(1000) });

    expect(dto.description).toHaveLength(1000);
  });

  it('rejects a description of 1001 characters with the field named', async () => {
    const details = await rejectWith({ ...validBody, description: 'a'.repeat(1001) });

    expect(details).toEqual([{ field: 'description', message: 'description must be at most 1000 characters' }]);
  });

  it('rejects an empty name after trimming', async () => {
    const details = await rejectWith({ ...validBody, name: '   ' });

    expect(details).toEqual([{ field: 'name', message: 'name must be between 1 and 100 characters' }]);
  });

  it('rejects a name longer than 100 characters', async () => {
    const details = await rejectWith({ ...validBody, name: 'a'.repeat(101) });

    expect(details.map((detail) => detail.field)).toEqual(['name']);
  });

  it('reports a missing name once, with the "required" message', async () => {
    const details = await rejectWith({ muscleGroup: 'Chest', equipment: 'Barbell' });

    expect(details).toEqual([{ field: 'name', message: 'name is required' }]);
  });

  it('rejects a name that is not a string', async () => {
    const details = await rejectWith({ ...validBody, name: 42 });

    expect(details).toEqual([{ field: 'name', message: 'name must be a string' }]);
  });

  it('rejects a muscle group outside the approved list', async () => {
    const details = await rejectWith({ ...validBody, muscleGroup: 'Legs' });

    expect(details.map((detail) => detail.field)).toEqual(['muscleGroup']);
    expect(details[0].message).toContain('Full body');
  });

  it('rejects an equipment type outside the approved list', async () => {
    const details = await rejectWith({ ...validBody, equipment: 'Rowing machine' });

    expect(details.map((detail) => detail.field)).toEqual(['equipment']);
  });

  it('rejects an unknown field and names it', async () => {
    const details = await rejectWith({ ...validBody, nickname: 'Bench' });

    expect(details.map((detail) => detail.field)).toContain('nickname');
  });
});
