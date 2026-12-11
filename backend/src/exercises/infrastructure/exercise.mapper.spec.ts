import { describe, expect, it } from 'vitest';
import { toDomainExercise, type ExerciseRecord } from './exercise.mapper';

describe('toDomainExercise', () => {
  it('copies exactly the domain fields from the record', () => {
    const createdAt = new Date('2026-12-11T10:00:00Z');
    const updatedAt = new Date('2026-12-11T11:00:00Z');
    const record: ExerciseRecord = {
      id: '22222222-2222-4222-8222-222222222222',
      name: 'Plank',
      muscleGroup: 'Core',
      equipment: 'Bodyweight',
      description: 'Hold a straight line.',
      createdAt,
      updatedAt,
    };

    expect(toDomainExercise(record)).toEqual({
      id: '22222222-2222-4222-8222-222222222222',
      name: 'Plank',
      muscleGroup: 'Core',
      equipment: 'Bodyweight',
      description: 'Hold a straight line.',
      createdAt,
      updatedAt,
    });
  });

  it('keeps a null description as null', () => {
    const now = new Date();
    const mapped = toDomainExercise({
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Calf raise',
      muscleGroup: 'Calves',
      equipment: 'Machine',
      description: null,
      createdAt: now,
      updatedAt: now,
    });

    expect(mapped.description).toBeNull();
  });
});
