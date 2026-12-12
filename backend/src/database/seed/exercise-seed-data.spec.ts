import { describe, expect, it } from 'vitest';
import { EQUIPMENT, MUSCLE_GROUPS } from '../../exercises/exercise.types';
import { EXERCISE_SEED } from './exercise-seed-data';

describe('EXERCISE_SEED (no database)', () => {
  it('has the 48 approved entries (34 from issue #28 plus 14 added later)', () => {
    expect(EXERCISE_SEED).toHaveLength(48);
  });

  it.each(EXERCISE_SEED.map((entry) => [entry.name, entry] as const))(
    '%s is valid under the same rules as the API',
    (_name, entry) => {
      // The API trims names before validating them, so the seed must already be trimmed.
      expect(entry.name).toBe(entry.name.trim());
      expect(entry.name.length).toBeGreaterThanOrEqual(1);
      expect(entry.name.length).toBeLessThanOrEqual(100);
      expect(MUSCLE_GROUPS).toContain(entry.muscleGroup);
      expect(EQUIPMENT).toContain(entry.equipment);
      expect(entry.description).toBeNull();
    },
  );

  it('has names that are unique when letter case is ignored', () => {
    const lowerNames = EXERCISE_SEED.map((entry) => entry.name.toLowerCase());

    expect(new Set(lowerNames).size).toBe(lowerNames.length);
  });
});
