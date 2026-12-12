import type { ExerciseFields } from '../../exercises/exercise.types';

/**
 * The starter exercises the seed script inserts. Each value is typed as MuscleGroup and Equipment through
 * ExerciseFields, so a misspelt value is a compile error. Keep this list in this one file.
 * The first 34 entries were approved in GitHub issue #28. The owner later asked for the bodyweight and
 * circuit exercises at the end of the list.
 */
export const EXERCISE_SEED: readonly ExerciseFields[] = [
  // Chest
  { name: 'Bench press', muscleGroup: 'Chest', equipment: 'Barbell', description: null },
  { name: 'Push-up', muscleGroup: 'Chest', equipment: 'Bodyweight', description: null },
  { name: 'Dumbbell fly', muscleGroup: 'Chest', equipment: 'Dumbbell', description: null },
  { name: 'Cable crossover', muscleGroup: 'Chest', equipment: 'Cable', description: null },
  // Back
  { name: 'Pull-up', muscleGroup: 'Back', equipment: 'Pull-up bar', description: null },
  { name: 'Lat pulldown', muscleGroup: 'Back', equipment: 'Cable', description: null },
  { name: 'Barbell row', muscleGroup: 'Back', equipment: 'Barbell', description: null },
  { name: 'Seated cable row', muscleGroup: 'Back', equipment: 'Cable', description: null },
  // Shoulders
  { name: 'Overhead press', muscleGroup: 'Shoulders', equipment: 'Barbell', description: null },
  { name: 'Lateral raise', muscleGroup: 'Shoulders', equipment: 'Dumbbell', description: null },
  { name: 'Face pull', muscleGroup: 'Shoulders', equipment: 'Cable', description: null },
  // Biceps
  { name: 'Dumbbell curl', muscleGroup: 'Biceps', equipment: 'Dumbbell', description: null },
  { name: 'Barbell curl', muscleGroup: 'Biceps', equipment: 'Barbell', description: null },
  // Triceps
  { name: 'Triceps pushdown', muscleGroup: 'Triceps', equipment: 'Cable', description: null },
  { name: 'Dips', muscleGroup: 'Triceps', equipment: 'Bodyweight', description: null },
  { name: 'Skull crusher', muscleGroup: 'Triceps', equipment: 'Barbell', description: null },
  // Forearms
  { name: 'Wrist curl', muscleGroup: 'Forearms', equipment: 'Dumbbell', description: null },
  { name: "Farmer's carry", muscleGroup: 'Forearms', equipment: 'Dumbbell', description: null },
  // Quadriceps
  { name: 'Back squat', muscleGroup: 'Quadriceps', equipment: 'Barbell', description: null },
  { name: 'Goblet squat', muscleGroup: 'Quadriceps', equipment: 'Kettlebell', description: null },
  { name: 'Leg press', muscleGroup: 'Quadriceps', equipment: 'Machine', description: null },
  { name: 'Leg extension', muscleGroup: 'Quadriceps', equipment: 'Machine', description: null },
  // Hamstrings
  { name: 'Romanian deadlift', muscleGroup: 'Hamstrings', equipment: 'Barbell', description: null },
  { name: 'Leg curl', muscleGroup: 'Hamstrings', equipment: 'Machine', description: null },
  // Glutes
  { name: 'Hip thrust', muscleGroup: 'Glutes', equipment: 'Barbell', description: null },
  { name: 'Glute bridge', muscleGroup: 'Glutes', equipment: 'Bodyweight', description: null },
  // Calves
  { name: 'Standing calf raise', muscleGroup: 'Calves', equipment: 'Machine', description: null },
  { name: 'Seated calf raise', muscleGroup: 'Calves', equipment: 'Machine', description: null },
  // Core
  { name: 'Plank', muscleGroup: 'Core', equipment: 'Bodyweight', description: null },
  { name: 'Hanging leg raise', muscleGroup: 'Core', equipment: 'Pull-up bar', description: null },
  { name: 'Cable crunch', muscleGroup: 'Core', equipment: 'Cable', description: null },
  // Full body
  { name: 'Deadlift', muscleGroup: 'Full body', equipment: 'Barbell', description: null },
  { name: 'Kettlebell swing', muscleGroup: 'Full body', equipment: 'Kettlebell', description: null },
  { name: 'Burpee', muscleGroup: 'Full body', equipment: 'Bodyweight', description: null },
  // Added later: bodyweight and circuit exercises
  { name: 'Bodyweight squat', muscleGroup: 'Quadriceps', equipment: 'Bodyweight', description: null },
  { name: 'Lunge', muscleGroup: 'Quadriceps', equipment: 'Bodyweight', description: null },
  { name: 'Squat jump', muscleGroup: 'Quadriceps', equipment: 'Bodyweight', description: null },
  { name: 'Mountain climber', muscleGroup: 'Core', equipment: 'Bodyweight', description: null },
  { name: 'Sit-up', muscleGroup: 'Core', equipment: 'Bodyweight', description: null },
  { name: 'Lying leg raise', muscleGroup: 'Core', equipment: 'Bodyweight', description: null },
  { name: 'Russian twist', muscleGroup: 'Core', equipment: 'Bodyweight', description: null },
  { name: 'Side plank', muscleGroup: 'Core', equipment: 'Bodyweight', description: null },
  { name: 'Jumping jack', muscleGroup: 'Full body', equipment: 'Bodyweight', description: null },
  { name: 'Run in place', muscleGroup: 'Full body', equipment: 'Bodyweight', description: null },
  { name: 'High knees', muscleGroup: 'Full body', equipment: 'Bodyweight', description: null },
  { name: 'Skater hop', muscleGroup: 'Full body', equipment: 'Bodyweight', description: null },
  { name: 'Dumbbell thruster', muscleGroup: 'Full body', equipment: 'Dumbbell', description: null },
  { name: 'Dumbbell renegade row', muscleGroup: 'Back', equipment: 'Dumbbell', description: null },
];
