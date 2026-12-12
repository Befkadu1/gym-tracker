import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Exercise } from './exercise';
import { ExercisesApi } from './exercises-api';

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
});
