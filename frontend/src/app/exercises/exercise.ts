/**
 * Mirror MUSCLE_GROUPS and EQUIPMENT in backend/src/exercises/exercise.types.ts. Keep the values identical.
 * They are runtime arrays (not only types) so the form can render one <option> per value.
 * `as const` keeps each literal, and the union type is derived from the array so the two cannot drift.
 */
export const MUSCLE_GROUPS = [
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
] as const;

export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

export const EQUIPMENT = [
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
] as const;

export type Equipment = (typeof EQUIPMENT)[number];

/**
 * The fields a client sends to create or replace an exercise. There is no id or timestamp: the server
 * assigns those. description is null when the user leaves it blank.
 */
export interface ExerciseInput {
  name: string;
  muscleGroup: MuscleGroup;
  equipment: Equipment;
  description: string | null;
}

/**
 * An exercise as the JSON API returns it. Dates arrive as ISO 8601 strings, not Date objects,
 * because JSON has no date type. Convert them only if a screen needs to format them.
 */
export interface Exercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: Equipment;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}
