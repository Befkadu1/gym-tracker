import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Exercise, MuscleGroup } from './exercise';
import { ExercisesApi } from './exercises-api';

const GENERIC_ERROR = 'Could not load exercises. Please try again.';

/** The chip that shows every exercise. It is not a muscle group, so it is a separate constant. */
const ALL_GROUPS = 'All';
type GroupFilter = typeof ALL_GROUPS | MuscleGroup;

@Component({
  selector: 'app-exercise-list-page',
  templateUrl: './exercise-list-page.html',
  styleUrl: './exercise-list-page.css',
})
export class ExerciseListPage {
  private readonly api = inject(ExercisesApi);

  // Local state as signals. Each one is written in one place: the subscription below or a template event.
  protected readonly items = signal<Exercise[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly query = signal('');
  protected readonly selectedGroup = signal<GroupFilter>(ALL_GROUPS);

  // Derived state: recomputed automatically whenever a signal it reads changes. Nothing sets it by hand.
  protected readonly isEmpty = computed(
    () => !this.loading() && this.error() === null && this.items().length === 0,
  );

  /** Chip labels: "All" first, then each muscle group present in the loaded data, alphabetically. */
  protected readonly muscleGroups = computed<GroupFilter[]>(() => {
    const groups = [...new Set(this.items().map((exercise) => exercise.muscleGroup))];
    groups.sort((a, b) => a.localeCompare(b));
    return [ALL_GROUPS, ...groups];
  });

  /**
   * The group that is actually applied. If the selected group is no longer in the data, fall back to
   * "All" so the page never filters by a group it cannot show as a chip.
   */
  protected readonly activeGroup = computed<GroupFilter>(() => {
    const selected = this.selectedGroup();
    return this.muscleGroups().includes(selected) ? selected : ALL_GROUPS;
  });

  /**
   * What the page shows: filter by name (case-insensitive substring) AND by group, then sort by name.
   * filter() returns a new array, so sort() never reorders the stored items.
   */
  protected readonly visibleItems = computed(() => {
    const term = this.query().trim().toLowerCase();
    const group = this.activeGroup();

    return this.items()
      .filter(
        (exercise) =>
          (group === ALL_GROUPS || exercise.muscleGroup === group) &&
          exercise.name.toLowerCase().includes(term),
      )
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
  });

  constructor() {
    // takeUntilDestroyed unsubscribes if the user leaves the page before the request finishes.
    this.api
      .list()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (items) => {
          this.items.set(items);
          this.loading.set(false);
        },
        error: (error: unknown) => {
          this.error.set(errorMessage(error));
          this.loading.set(false);
        },
      });
  }
}

/** Uses the backend's { message } when the error body has one, otherwise a generic text (for example, when offline). */
function errorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse && hasMessage(error.error)) {
    return error.error.message;
  }
  return GENERIC_ERROR;
}

function hasMessage(body: unknown): body is { message: string } {
  return typeof body === 'object' && body !== null && 'message' in body && typeof body.message === 'string';
}
