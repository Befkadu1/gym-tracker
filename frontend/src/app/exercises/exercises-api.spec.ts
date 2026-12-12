import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Exercise, ExerciseInput } from './exercise';
import { ExercisesApi, readApiError } from './exercises-api';

const EXERCISE: Exercise = {
  id: '6f1c2c1e-0000-4000-8000-000000000001',
  name: 'Bench press',
  muscleGroup: 'Chest',
  equipment: 'Barbell',
  description: null,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

describe('ExercisesApi', () => {
  let api: ExercisesApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(ExercisesApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
  });

  it('sends GET /exercises', () => {
    api.list().subscribe();

    const request = http.expectOne('/exercises');
    expect(request.request.method).toBe('GET');
    request.flush({ items: [] });
  });

  it('returns the items array from the { items } body', () => {
    let result: Exercise[] | undefined;
    api.list().subscribe((items) => (result = items));

    http.expectOne('/exercises').flush({ items: [EXERCISE] });

    expect(result).toEqual([EXERCISE]);
  });

  it('surfaces an error response as an error', () => {
    let error: unknown;
    api.list().subscribe({ error: (e: unknown) => (error = e) });

    http
      .expectOne('/exercises')
      .flush(
        { statusCode: 500, code: 'internal_error', message: 'An unexpected error occurred.' },
        { status: 500, statusText: 'Internal Server Error' },
      );

    expect(error).toBeInstanceOf(HttpErrorResponse);
    expect((error as HttpErrorResponse).status).toBe(500);
  });
  it('sends GET /exercises/:id and returns the exercise', () => {
    let result: Exercise | undefined;
    api.get(EXERCISE.id).subscribe((exercise) => (result = exercise));

    const request = http.expectOne(`/exercises/${EXERCISE.id}`);
    expect(request.request.method).toBe('GET');
    request.flush(EXERCISE);

    expect(result).toEqual(EXERCISE);
  });

  it('passes a 404 from GET /exercises/:id through as an error', () => {
    let error: unknown;
    api.get('missing').subscribe({ error: (e: unknown) => (error = e) });

    http
      .expectOne('/exercises/missing')
      .flush(
        { statusCode: 404, code: 'exercise_not_found', message: 'Exercise not found.' },
        { status: 404, statusText: 'Not Found' },
      );

    expect((error as HttpErrorResponse).status).toBe(404);
    expect(readApiError(error)?.code).toBe('exercise_not_found');
  });

  it('sends POST /exercises with the input as the JSON body', () => {
    const input: ExerciseInput = {
      name: 'Squat',
      muscleGroup: 'Quadriceps',
      equipment: 'Barbell',
      description: null,
    };
    let result: Exercise | undefined;
    api.create(input).subscribe((exercise) => (result = exercise));

    const request = http.expectOne('/exercises');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(input);
    request.flush(EXERCISE, { status: 201, statusText: 'Created' });

    expect(result).toEqual(EXERCISE);
  });

  it('passes a 409 from POST /exercises through as an error', () => {
    let error: unknown;
    api
      .create({
        name: 'Bench press',
        muscleGroup: 'Chest',
        equipment: 'Barbell',
        description: null,
      })
      .subscribe({
        error: (e: unknown) => (error = e),
      });

    http.expectOne('/exercises').flush(
      {
        statusCode: 409,
        code: 'exercise_name_taken',
        message: 'An exercise with this name already exists.',
      },
      { status: 409, statusText: 'Conflict' },
    );

    expect((error as HttpErrorResponse).status).toBe(409);
    expect(readApiError(error)?.code).toBe('exercise_name_taken');
  });

  it('sends PUT /exercises/:id with the full input as the JSON body', () => {
    const input: ExerciseInput = {
      name: 'Bench press',
      muscleGroup: 'Chest',
      equipment: 'Dumbbell',
      description: 'Flat',
    };
    let result: Exercise | undefined;
    api.update(EXERCISE.id, input).subscribe((exercise) => (result = exercise));

    const request = http.expectOne(`/exercises/${EXERCISE.id}`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual(input);
    request.flush({ ...EXERCISE, equipment: 'Dumbbell', description: 'Flat' });

    expect(result?.equipment).toBe('Dumbbell');
  });

  it('encodes the id in the URL', () => {
    api.get('a/b c').subscribe();

    http.expectOne('/exercises/a%2Fb%20c').flush(EXERCISE);
  });

  it('readApiError returns null for a network failure with no body', () => {
    const error = new HttpErrorResponse({ status: 0 });

    expect(readApiError(error)).toBeNull();
    expect(readApiError(new Error('boom'))).toBeNull();
  });
});
