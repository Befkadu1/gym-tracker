import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { Exercise } from './exercise';
import { ExerciseListPage } from './exercise-list-page';
import { ExercisesApi } from './exercises-api';

const BENCH: Exercise = {
  id: '1',
  name: 'Bench press',
  muscleGroup: 'Chest',
  equipment: 'Barbell',
  description: null,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

const SQUAT: Exercise = {
  id: '2',
  name: 'Squat',
  muscleGroup: 'Quadriceps',
  equipment: 'Barbell',
  description: null,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

/** Stub for the API service. The page under test never makes an HTTP call. */
class ExercisesApiStub {
  list = vi.fn<() => Observable<Exercise[]>>();
}

describe('ExerciseListPage', () => {
  let api: ExercisesApiStub;

  beforeEach(() => {
    api = new ExercisesApiStub();
    TestBed.configureTestingModule({
      imports: [ExerciseListPage],
      providers: [{ provide: ExercisesApi, useValue: api }],
    });
  });

  function create(): ComponentFixture<ExerciseListPage> {
    const fixture = TestBed.createComponent(ExerciseListPage);
    fixture.detectChanges();
    return fixture;
  }

  function text(fixture: ComponentFixture<ExerciseListPage>, selector: string): string {
    return (fixture.nativeElement as HTMLElement).querySelector(selector)?.textContent?.trim() ?? '';
  }

  it('shows the loading message while the request is pending', () => {
    api.list.mockReturnValue(new Subject<Exercise[]>());

    const fixture = create();

    expect(text(fixture, '[role="status"]')).toBe('Loading exercises...');
    expect(fixture.nativeElement.querySelector('table')).toBeNull();
  });

  it('renders one row per exercise, in the order the API returns', () => {
    api.list.mockReturnValue(of([BENCH, SQUAT]));

    const fixture = create();
    const rows = fixture.nativeElement.querySelectorAll('tbody tr') as NodeListOf<HTMLTableRowElement>;

    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Bench press');
    expect(rows[0].textContent).toContain('Chest');
    expect(rows[0].textContent).toContain('Barbell');
    expect(rows[1].textContent).toContain('Squat');
    expect(text(fixture, '[role="status"]')).toBe('');
  });

  it('shows the empty-state message when the API returns no items', () => {
    api.list.mockReturnValue(of([]));

    const fixture = create();

    expect(text(fixture, 'p')).toBe('No exercises yet.');
    expect(fixture.nativeElement.querySelector('table')).toBeNull();
  });

  it('shows the backend error message when the error body has one', () => {
    api.list.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 500,
            error: { statusCode: 500, code: 'internal_error', message: 'Database is down.' },
          }),
      ),
    );

    const fixture = create();

    expect(text(fixture, '[role="alert"]')).toBe('Database is down.');
    expect(fixture.nativeElement.querySelector('table')).toBeNull();
  });

  it('shows a generic error message when the error has no message field', () => {
    api.list.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 0 })));

    const fixture = create();

    expect(text(fixture, '[role="alert"]')).toBe('Could not load exercises. Please try again.');
  });
});
