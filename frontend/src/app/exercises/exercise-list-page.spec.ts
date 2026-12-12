import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Observable, Subject, of, throwError } from 'rxjs';
import { Exercise } from './exercise';
import { ExerciseListPage } from './exercise-list-page';
import { ExercisesApi } from './exercises-api';
import { provideRouter } from '@angular/router';

function exercise(
  id: string,
  name: string,
  muscleGroup: Exercise['muscleGroup'],
  equipment: Exercise['equipment'],
): Exercise {
  return {
    id,
    name,
    muscleGroup,
    equipment,
    description: null,
    createdAt: '2026-01-01T10:00:00.000Z',
    updatedAt: '2026-01-01T10:00:00.000Z',
  };
}

const BENCH = exercise('1', 'Bench press', 'Chest', 'Barbell');
const SQUAT = exercise('2', 'Squat', 'Quadriceps', 'Barbell');
const PLANK = exercise('3', 'Plank', 'Core', 'Bodyweight');
const DECLINE_PRESS = exercise('4', 'Decline press', 'Chest', 'Dumbbell');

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
      providers: [{ provide: ExercisesApi, useValue: api }, provideRouter([])],
    });
  });

  function create(
    items: Exercise[] = [BENCH, SQUAT, PLANK, DECLINE_PRESS],
  ): ComponentFixture<ExerciseListPage> {
    api.list.mockReturnValue(of(items));
    const fixture = TestBed.createComponent(ExerciseListPage);
    fixture.detectChanges();
    return fixture;
  }

  function element(fixture: ComponentFixture<ExerciseListPage>): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function text(fixture: ComponentFixture<ExerciseListPage>, selector: string): string {
    return element(fixture).querySelector(selector)?.textContent?.trim() ?? '';
  }

  function cardNames(fixture: ComponentFixture<ExerciseListPage>): string[] {
    return Array.from(element(fixture).querySelectorAll('.exercise-card h2')).map(
      (h) => h.textContent?.trim() ?? '',
    );
  }

  function chip(fixture: ComponentFixture<ExerciseListPage>, label: string): HTMLButtonElement {
    const chips = Array.from(element(fixture).querySelectorAll<HTMLButtonElement>('.chip'));
    const found = chips.find((button) => button.textContent?.trim() === label);
    if (!found) throw new Error(`No chip labelled "${label}"`);
    return found;
  }

  function typeSearch(fixture: ComponentFixture<ExerciseListPage>, value: string): void {
    const input = element(fixture).querySelector<HTMLInputElement>('input[type="search"]');
    if (!input) throw new Error('No search input');
    input.value = value;
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  function clickChip(fixture: ComponentFixture<ExerciseListPage>, label: string): void {
    chip(fixture, label).click();
    fixture.detectChanges();
  }

  it('shows the loading message while the request is pending', () => {
    api.list.mockReturnValue(new Subject<Exercise[]>());

    const fixture = TestBed.createComponent(ExerciseListPage);
    fixture.detectChanges();

    expect(text(fixture, '[role="status"]')).toBe('Loading exercises...');
    expect(element(fixture).querySelector('.exercise-grid')).toBeNull();
  });

  it('renders one card per exercise with its name, muscle group and equipment', () => {
    const fixture = create([BENCH, SQUAT]);
    const cards = element(fixture).querySelectorAll('.exercise-card');

    expect(cards.length).toBe(2);
    expect(cardNames(fixture)).toEqual(['Bench press', 'Squat']);
    expect(cards[0].querySelector('.tag-group')?.textContent?.trim()).toBe('Chest');
    expect(cards[0].querySelector('.tag:not(.tag-group)')?.textContent?.trim()).toBe('Barbell');
    expect(text(fixture, '[role="status"]')).toBe('');
  });

  it('lists the muscle-group chips as "All" followed by each group present, alphabetically', () => {
    const fixture = create();

    const labels = Array.from(element(fixture).querySelectorAll('.chip')).map((c) =>
      c.textContent?.trim(),
    );
    expect(labels).toEqual(['All', 'Chest', 'Core', 'Quadriceps']);
    expect(chip(fixture, 'All').getAttribute('aria-pressed')).toBe('true');
    expect(chip(fixture, 'Chest').getAttribute('aria-pressed')).toBe('false');
  });

  it('filters by name ignoring case', () => {
    const fixture = create();

    typeSearch(fixture, 'BENCH');

    expect(cardNames(fixture)).toEqual(['Bench press']);
    expect(text(fixture, '.result-count')).toBe('Showing 1 of 4 exercises.');
  });

  it('filters by muscle group when a chip is pressed', () => {
    const fixture = create();

    clickChip(fixture, 'Chest');

    expect(cardNames(fixture)).toEqual(['Bench press', 'Decline press']);
    expect(chip(fixture, 'Chest').getAttribute('aria-pressed')).toBe('true');
    expect(chip(fixture, 'All').getAttribute('aria-pressed')).toBe('false');
  });

  it('combines the search and the group chip with AND', () => {
    const fixture = create();

    clickChip(fixture, 'Chest');
    typeSearch(fixture, 'press');
    expect(cardNames(fixture)).toEqual(['Bench press', 'Decline press']);

    typeSearch(fixture, 'decline');
    expect(cardNames(fixture)).toEqual(['Decline press']);

    typeSearch(fixture, 'squat');
    expect(cardNames(fixture)).toEqual([]);
    expect(text(fixture, '[role="status"]')).toBe('No exercises match your filters.');
  });

  it('shows the no-match message, not the empty state, when filters remove every item', () => {
    const fixture = create();

    typeSearch(fixture, 'zzz');

    expect(text(fixture, '[role="status"]')).toBe('No exercises match your filters.');
    expect(element(fixture).textContent).not.toContain('No exercises yet.');
    expect(element(fixture).querySelector('.exercise-grid')).toBeNull();
  });

  it('sorts by name ignoring case, whatever order the API returns', () => {
    const fixture = create([SQUAT, exercise('5', 'deadlift', 'Back', 'Barbell'), BENCH]);

    expect(cardNames(fixture)).toEqual(['Bench press', 'deadlift', 'Squat']);
  });

  it('shows the empty-state message and an enabled "Add exercise" link to the create page when the API returns no items', () => {
    const fixture = create([]);
    const addLink = Array.from(element(fixture).querySelectorAll('a')).find(
      (link) => link.textContent?.trim() === 'Add exercise',
    );

    expect(element(fixture).textContent).toContain('No exercises yet.');
    expect(element(fixture).querySelector('.exercise-grid')).toBeNull();
    expect(element(fixture).textContent).not.toContain('Available in the next step.');
    expect(addLink?.getAttribute('href')).toBe('/exercises/new');
  });

  it('gives each card an "Edit" link to that exercise\'s edit page', () => {
    const fixture = create([BENCH, SQUAT]);
    const links = Array.from(
      element(fixture).querySelectorAll<HTMLAnchorElement>('.exercise-card .edit-link'),
    );

    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/exercises/1/edit',
      '/exercises/2/edit',
    ]);
    expect(links.map((link) => link.textContent?.trim())).toEqual(['Edit', 'Edit']);
    expect(links[0].getAttribute('aria-label')).toBe('Edit Bench press');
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

    const fixture = TestBed.createComponent(ExerciseListPage);
    fixture.detectChanges();

    expect(text(fixture, '[role="alert"]')).toBe('Database is down.');
    expect(element(fixture).querySelector('.exercise-grid')).toBeNull();
  });

  it('shows a generic error message when the error has no message field', () => {
    api.list.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 0 })));

    const fixture = TestBed.createComponent(ExerciseListPage);
    fixture.detectChanges();

    expect(text(fixture, '[role="alert"]')).toBe('Could not load exercises. Please try again.');
  });
});
