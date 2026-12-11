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
