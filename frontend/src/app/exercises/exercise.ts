/** Mirrors MUSCLE_GROUPS in backend/src/exercises/exercise.types.ts. Keep the values identical. */
export type MuscleGroup =
  | 'Chest'
  | 'Back'
  | 'Shoulders'
  | 'Biceps'
  | 'Triceps'
  | 'Forearms'
  | 'Quadriceps'
  | 'Hamstrings'
  | 'Glutes'
  | 'Calves'
  | 'Core'
  | 'Full body';

/** Mirrors EQUIPMENT in backend/src/exercises/exercise.types.ts. Keep the values identical. */
export type Equipment =
  | 'Bodyweight'
  | 'Barbell'
  | 'Dumbbell'
  | 'Kettlebell'
  | 'Machine'
  | 'Cable'
  | 'Resistance band'
  | 'Bench'
  | 'Pull-up bar'
  | 'Other';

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
