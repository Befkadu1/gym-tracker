import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  EMPTY,
  Observable,
  Subject,
  Subscription,
  catchError,
  map,
  merge,
  switchMap,
  tap,
} from 'rxjs';
import {
  EQUIPMENT,
  Equipment,
  Exercise,
  ExerciseInput,
  MUSCLE_GROUPS,
  MuscleGroup,
} from './exercise';
import {
  FormField,
  NAME_TAKEN_MESSAGE,
  SERVER_ERROR_KEY,
  fieldErrorMessage,
  isFormField,
  serverFieldMessage,
} from './exercise-form-messages';
import { ExercisesApi, readApiError } from './exercises-api';

const LIST_ROUTE = '/exercises';
const GENERIC_SAVE_ERROR = 'Could not save the exercise. Please try again.';

/** What the page knows about its exercise. Create mode never loads, so it stays 'idle'. */
type LoadStatus = 'idle' | 'loading' | 'loaded' | 'not-found' | 'error';

/**
 * The create and edit form. The FormGroup holds the field values and validation. Signals hold the page state
 * that is not part of the form: the load status, whether a save is running, and the form-level error.
 */
@Component({
  selector: 'app-exercise-form-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './exercise-form-page.html',
  styleUrl: './exercise-form-page.css',
})
export class ExerciseFormPage {
  private readonly api = inject(ExercisesApi);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  /**
   * The exercise id from the route (/exercises/:id/edit). With withComponentInputBinding() the router sets
   * this input. No id means create mode.
   */
  readonly id = input<string>();
  protected readonly isEditMode = computed(() => this.id() !== undefined);

  protected readonly muscleGroups = MUSCLE_GROUPS;
  protected readonly equipmentOptions = EQUIPMENT;

  /**
   * Empty selects use '' as "nothing chosen". nonNullable keeps each control's value a string, so the template
   * never sees null. The validators' error keys (required, maxlength) are the ones the messages table uses.
   */
  protected readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [notBlank(), trimmedMaxLength(100)],
    }),
    muscleGroup: new FormControl<MuscleGroup | ''>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    equipment: new FormControl<Equipment | ''>('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    description: new FormControl('', {
      nonNullable: true,
      validators: [trimmedMaxLength(1000)],
    }),
  });

  protected readonly loadStatus = signal<LoadStatus>('idle');
  /** True from the moment a save starts until it fails. A success navigates away, so it stays true. */
  protected readonly saving = signal(false);
  /** Errors appear after the first submit, not while the user is still typing the first field. */
  protected readonly submitAttempted = signal(false);
  /** An error that is not about one field, such as a network failure. */
  protected readonly formError = signal<string | null>(null);

  /** Emits when the user presses "Try again" in the error state. */
  private readonly retryRequests = new Subject<void>();
  /** The save request in flight, if any, so a route change can cancel it. */
  private save: Subscription | null = null;

  constructor() {
    // One stream drives loading. It emits the current id whenever the route changes, and again on each retry.
    // switchMap unsubscribes from the previous GET, so a late response for an old id is ignored.
    merge(toObservable(this.id), this.retryRequests.pipe(map(() => this.id())))
      .pipe(
        tap(() => this.cancelSave()),
        switchMap((id) => (id === undefined ? EMPTY : this.loadExercise(id))),
        takeUntilDestroyed(),
      )
      .subscribe();
  }

  protected submit(): void {
    this.submitAttempted.set(true);
    this.formError.set(null);
    if (this.saving() || this.form.invalid) {
      return;
    }

    const input = this.readInput();
    if (input === null) {
      return;
    }

    const id = this.id();
    const request = id === undefined ? this.api.create(input) : this.api.update(id, input);

    this.saving.set(true);
    this.save = request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => void this.router.navigateByUrl(LIST_ROUTE),
      error: (error: unknown) => this.handleSaveError(error),
    });
  }

  /** Re-runs the load for the current id. Only the error state shows the button. */
  protected retry(): void {
    this.retryRequests.next();
  }

  /**
   * The message to show under one field, or null. It appears after the user touches the field or submits.
   * A server error wins over a client error, and it clears when the user edits the field.
   */
  protected fieldError(field: FormField): string | null {
    const control = this.form.controls[field];
    if (!control.errors || !(control.touched || this.submitAttempted())) {
      return null;
    }
    return fieldErrorMessage(field, control.errors);
  }

  /**
   * Fetches one exercise and copies it into the form. Returns an Observable that never errors: a failed load
   * sets the status instead. That keeps the outer stream alive, so a later id change or retry still works.
   */
  private loadExercise(id: string): Observable<Exercise> {
    this.loadStatus.set('loading');
    this.submitAttempted.set(false);
    this.formError.set(null);

    return this.api.get(id).pipe(
      tap((exercise) => {
        this.form.reset({
          name: exercise.name,
          muscleGroup: exercise.muscleGroup,
          equipment: exercise.equipment,
          description: exercise.description ?? '',
        });
        this.loadStatus.set('loaded');
      }),
      catchError((error: unknown) => {
        this.loadStatus.set(isNotFound(error) ? 'not-found' : 'error');
        return EMPTY;
      }),
    );
  }

  /**
   * Stops a save in flight. The cancelled request cannot navigate or touch the form. Cancelling is the only
   * way to stop it: the server may already have applied the change, so the user sees no result in this case.
   */
  private cancelSave(): void {
    this.save?.unsubscribe();
    this.save = null;
    this.saving.set(false);
  }

  /** Converts the form into the API shape: trims text, and stores a blank description as null. */
  private readInput(): ExerciseInput | null {
    const { name, muscleGroup, equipment, description } = this.form.getRawValue();
    if (muscleGroup === '' || equipment === '') {
      return null;
    }
    return {
      name: name.trim(),
      muscleGroup,
      equipment,
      description: description.trim() || null,
    };
  }

  /**
   * Maps the backend's error body onto the form. A field error goes to its control, with a friendly message.
   * A name clash goes to the name field. Anything else goes to the form-level alert.
   */
  private handleSaveError(error: unknown): void {
    this.saving.set(false);
    this.save = null;
    const body = readApiError(error);

    if (body?.code === 'exercise_name_taken') {
      this.form.controls.name.setErrors({ [SERVER_ERROR_KEY]: NAME_TAKEN_MESSAGE });
      return;
    }

    if (body?.code === 'validation_failed' && body.details) {
      let hasUnknownField = false;
      for (const detail of body.details) {
        if (isFormField(detail.field)) {
          this.form.controls[detail.field].setErrors({
            [SERVER_ERROR_KEY]: serverFieldMessage(detail.field),
          });
        } else {
          hasUnknownField = true;
        }
      }
      this.formError.set(hasUnknownField ? GENERIC_SAVE_ERROR : null);
      return;
    }

    this.formError.set(body?.message ?? GENERIC_SAVE_ERROR);
  }
}

/** Rejects text that is empty after trimming. Error key: required. */
function notBlank(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null =>
    String(control.value ?? '').trim() === '' ? { required: true } : null;
}

/**
 * Rejects text longer than max after trimming, the same way the backend counts. Error key: maxlength.
 * Trimming first means 100 letters with spaces around them are accepted.
 */
function trimmedMaxLength(max: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null =>
    String(control.value ?? '').trim().length > max ? { maxlength: true } : null;
}

function isNotFound(error: unknown): boolean {
  return error instanceof HttpErrorResponse && error.status === 404;
}
