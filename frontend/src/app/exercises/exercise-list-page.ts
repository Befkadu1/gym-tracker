import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Exercise } from './exercise';
import { ExercisesApi } from './exercises-api';

const GENERIC_ERROR = 'Could not load exercises. Please try again.';

@Component({
  selector: 'app-exercise-list-page',
  templateUrl: './exercise-list-page.html',
})
export class ExerciseListPage {
  private readonly api = inject(ExercisesApi);

  // Local state as signals. Each one is written in one place: the subscription below.
  protected readonly items = signal<Exercise[]>([]);
  protected readonly count = signal<number>(0);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  // Derived state: recomputed automatically whenever a signal it reads changes. Nothing sets it by hand.
  protected readonly isEmpty = computed(
    () => !this.loading() && this.error() === null && this.items().length === 0,
  );

  constructor() {
    // takeUntilDestroyed unsubscribes if the user leaves the page before the request finishes.
    this.api
      .list()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (items) => {
          this.items.set(items);
          this.count.set(items.length);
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
