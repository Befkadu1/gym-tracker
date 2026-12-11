import { describe, expect, it } from 'vitest';
import { EQUIPMENT } from './equipment';
import { MUSCLE_GROUPS } from './muscle-group';

// These lists are the approved product decisions. A change here must also change the database
// constraint in a new migration, which the integration test checks.
describe('exercise vocabulary', () => {
  it('has the 12 approved muscle groups, with no duplicates', () => {
    expect(MUSCLE_GROUPS).toEqual([
      'Chest',
      'Back',
      'Shoulders',
      'Biceps',
      'Triceps',
      'Forearms',
      'Quadriceps',
      'Hamstrings',
      'Glutes',
      'Calves',
      'Core',
      'Full body',
    ]);
    expect(new Set(MUSCLE_GROUPS).size).toBe(MUSCLE_GROUPS.length);
  });

  it('has the 10 approved equipment types, with no duplicates', () => {
    expect(EQUIPMENT).toEqual([
      'Bodyweight',
      'Barbell',
      'Dumbbell',
      'Kettlebell',
      'Machine',
      'Cable',
      'Resistance band',
      'Bench',
      'Pull-up bar',
      'Other',
    ]);
    expect(new Set(EQUIPMENT).size).toBe(EQUIPMENT.length);
  });
});
