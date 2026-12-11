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
