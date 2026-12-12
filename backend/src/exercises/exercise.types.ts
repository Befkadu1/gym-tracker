/** The primary muscle group an exercise trains. The database CHECK constraint must list the same values. */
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

/** The equipment an exercise needs. The database CHECK constraint must list the same values. */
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

/** A catalogue exercise as the API returns it. */
export interface Exercise {
  readonly id: string;
  readonly name: string;
  readonly muscleGroup: MuscleGroup;
  readonly equipment: Equipment;
  readonly description: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/** What a caller provides to create or replace an exercise. The id and timestamps are assigned by the database. */
export type ExerciseFields = Pick<Exercise, 'name' | 'muscleGroup' | 'equipment' | 'description'>;
