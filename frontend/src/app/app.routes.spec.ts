import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Observable, of } from 'rxjs';
import { Exercise, ExerciseInput } from './exercises/exercise';
import { ExerciseFormPage } from './exercises/exercise-form-page';
import { ExercisesApi } from './exercises/exercises-api';
import { routes } from './app.routes';

const EXERCISE: Exercise = {
  id: 'abc',
  name: 'Squat',
  muscleGroup: 'Quadriceps',
  equipment: 'Barbell',
  description: null,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

class ExercisesApiStub {
  get = vi.fn<(id: string) => Observable<Exercise>>(() => of(EXERCISE));
  create = vi.fn<(input: ExerciseInput) => Observable<Exercise>>();
  update = vi.fn<(id: string, input: ExerciseInput) => Observable<Exercise>>();
}

function heading(harness: RouterTestingHarness): string | undefined {
  return harness.routeNativeElement?.querySelector('h1')?.textContent?.trim();
}

/**
 * Runs the real route table with component input binding, so these tests prove that the :id route parameter
 * reaches the page's id input and that the two URLs choose the right mode.
 */
describe('exercise routes', () => {
  let api: ExercisesApiStub;

  beforeEach(() => {
    api = new ExercisesApiStub();
    TestBed.configureTestingModule({
      providers: [
        { provide: ExercisesApi, useValue: api },
        provideRouter(routes, withComponentInputBinding()),
      ],
    });
  });

  it('opens create mode at /exercises/new without loading anything', async () => {
    const harness = await RouterTestingHarness.create();

    await harness.navigateByUrl('/exercises/new', ExerciseFormPage);

    expect(api.get).not.toHaveBeenCalled();
    expect(heading(harness)).toBe('New exercise');
  });

  it('passes the :id segment to the page at /exercises/:id/edit, which loads that exercise', async () => {
    const harness = await RouterTestingHarness.create();

    const page = await harness.navigateByUrl('/exercises/abc/edit', ExerciseFormPage);

    expect(page.id()).toBe('abc');
    expect(heading(harness)).toBe('Edit exercise');
    expect(api.get).toHaveBeenCalledWith('abc');
  });
});
