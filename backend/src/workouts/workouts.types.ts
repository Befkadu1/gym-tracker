/** A workout as the API returns it. performedOn is a calendar date (YYYY-MM-DD), not a timestamp. */
export interface Workout {
  readonly id: string;
  readonly performedOn: string;
  /** Optional short label such as "Push Day". Null when the workout has no name. */
  readonly name: string | null;
  readonly notes: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/** What a caller provides to create a workout. The id and timestamps are assigned by the database. */
export type WorkoutFields = Pick<Workout, 'performedOn' | 'name' | 'notes'>;
