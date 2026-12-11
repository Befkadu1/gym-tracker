import { ArgumentMetadata, ValidationPipe } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { VALIDATION_PIPE_OPTIONS } from '../../../common/configure-app';
import { ValidationFailedException } from '../../../common/validation-failed.exception';
import { ExerciseIdParamDto } from './exercise-id-param.dto';

const pipe = new ValidationPipe(VALIDATION_PIPE_OPTIONS);
const metadata: ArgumentMetadata = { type: 'param', metatype: ExerciseIdParamDto, data: 'id' };

describe('ExerciseIdParamDto validation', () => {
  it('accepts a UUID', async () => {
    const result: unknown = await pipe.transform({ id: '3f1c2a3e-9b1d-4c8e-8a4f-2d6b7e9f0a11' }, metadata);

    expect(result).toMatchObject({ id: '3f1c2a3e-9b1d-4c8e-8a4f-2d6b7e9f0a11' });
  });

  it('rejects a value that is not a UUID, with the field named', async () => {
    await expect(pipe.transform({ id: 'not-a-uuid' }, metadata)).rejects.toMatchObject({
      details: [{ field: 'id', message: 'id must be a UUID' }],
    });
    await expect(pipe.transform({ id: 'not-a-uuid' }, metadata)).rejects.toBeInstanceOf(ValidationFailedException);
  });
});
