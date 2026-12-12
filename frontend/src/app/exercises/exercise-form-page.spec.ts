import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Observable, Subject, of, throwError } from 'rxjs';
import { Exercise, ExerciseInput } from './exercise';
import { ExerciseFormPage } from './exercise-form-page';
import { ExercisesApi } from './exercises-api';

const SQUAT: Exercise = {
  id: '6f1c2c1e-0000-4000-8000-000000000002',
  name: 'Squat',
  muscleGroup: 'Quadriceps',
  equipment: 'Barbell',
  description: null,
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

const DEADLIFT: Exercise = {
  id: '6f1c2c1e-0000-4000-8000-000000000003',
  name: 'Deadlift',
  muscleGroup: 'Back',
  equipment: 'Barbell',
  description: 'Conventional',
  createdAt: '2026-01-01T10:00:00.000Z',
  updatedAt: '2026-01-01T10:00:00.000Z',
};

/** Stub for the API service. The page under test never makes an HTTP call. */
class ExercisesApiStub {
  get = vi.fn<(id: string) => Observable<Exercise>>();
  create = vi.fn<(input: ExerciseInput) => Observable<Exercise>>();
  update = vi.fn<(id: string, input: ExerciseInput) => Observable<Exercise>>();
}

function httpError(status: number, body?: unknown): HttpErrorResponse {
  return new HttpErrorResponse({ status, error: body });
}

describe('ExerciseFormPage', () => {
  let api: ExercisesApiStub;
  let navigateByUrl: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    api = new ExercisesApiStub();
    TestBed.configureTestingModule({
      imports: [ExerciseFormPage],
      providers: [{ provide: ExercisesApi, useValue: api }, provideRouter([])],
    });
    navigateByUrl = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  });

  function createPage(): ComponentFixture<ExerciseFormPage> {
    const fixture = TestBed.createComponent(ExerciseFormPage);
    fixture.detectChanges();
    return fixture;
  }

  /** Creates the page in edit mode. The router would set the id input the same way. */
  function createEditPage(id: string = SQUAT.id): ComponentFixture<ExerciseFormPage> {
    const fixture = TestBed.createComponent(ExerciseFormPage);
    fixture.componentRef.setInput('id', id);
    fixture.detectChanges();
    TestBed.flushEffects();
    return fixture;
  }

  /** Changes the route id the way navigation does. The id signal emits on the next effect flush. */
  function changeId(fixture: ComponentFixture<ExerciseFormPage>, id: string): void {
    fixture.componentRef.setInput('id', id);
    fixture.detectChanges();
    TestBed.flushEffects();
  }

  function element(fixture: ComponentFixture<ExerciseFormPage>): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function query<T extends HTMLElement>(
    fixture: ComponentFixture<ExerciseFormPage>,
    selector: string,
  ): T {
    const found = element(fixture).querySelector<T>(selector);
    if (!found) throw new Error(`No element matches "${selector}"`);
    return found;
  }

  function text(fixture: ComponentFixture<ExerciseFormPage>, selector: string): string | null {
    return element(fixture).querySelector(selector)?.textContent?.trim() ?? null;
  }

  /** Sets a field the way a user does, then runs change detection. Selects fire "change", text fields "input". */
  function fill(fixture: ComponentFixture<ExerciseFormPage>, id: string, value: string): void {
    const field = query<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
      fixture,
      `#${id}`,
    );
    field.value = value;
    field.dispatchEvent(new Event(field instanceof HTMLSelectElement ? 'change' : 'input'));
    fixture.detectChanges();
  }

  /** Blurs a field, which marks it as touched, the same as leaving it in a browser. */
  function blur(fixture: ComponentFixture<ExerciseFormPage>, id: string): void {
    query(fixture, `#${id}`).dispatchEvent(new Event('blur'));
    fixture.detectChanges();
  }

  function submit(fixture: ComponentFixture<ExerciseFormPage>): void {
    query(fixture, 'form').dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }

  function submitButton(fixture: ComponentFixture<ExerciseFormPage>): HTMLButtonElement {
    return query<HTMLButtonElement>(fixture, 'button[type="submit"]');
  }

  function fillValidForm(fixture: ComponentFixture<ExerciseFormPage>): void {
    fill(fixture, 'exercise-name', 'Squat');
    fill(fixture, 'exercise-muscle-group', 'Quadriceps');
    fill(fixture, 'exercise-equipment', 'Barbell');
  }

  function nameValue(fixture: ComponentFixture<ExerciseFormPage>): string {
    return query<HTMLInputElement>(fixture, '#exercise-name').value;
  }

  describe('create mode', () => {
    it('shows an empty form with a Save button and no messages, and does not load anything', () => {
      const fixture = createPage();

      expect(text(fixture, 'h1')).toBe('New exercise');
      expect(nameValue(fixture)).toBe('');
      expect(submitButton(fixture).disabled).toBe(false);
      expect(element(fixture).querySelectorAll('.field-error').length).toBe(0);
      expect(element(fixture).querySelector('[role="status"]')).toBeNull();
      expect(api.get).not.toHaveBeenCalled();
    });

    it('shows friendly required messages and does not call the API when the empty form is submitted', () => {
      const fixture = createPage();

      submit(fixture);

      expect(text(fixture, '#exercise-name-error')).toBe('Please enter a name.');
      expect(text(fixture, '#exercise-muscle-group-error')).toBe('Please select a muscle group.');
      expect(text(fixture, '#exercise-equipment-error')).toBe('Please select equipment.');
      expect(api.create).not.toHaveBeenCalled();
    });

    it('shows the required message when a field is left empty', () => {
      const fixture = createPage();

      blur(fixture, 'exercise-name');

      expect(text(fixture, '#exercise-name-error')).toBe('Please enter a name.');
      expect(query(fixture, '#exercise-name').getAttribute('aria-invalid')).toBe('true');
    });

    it('treats a name of only spaces as empty', () => {
      const fixture = createPage();

      fill(fixture, 'exercise-name', '    ');
      blur(fixture, 'exercise-name');

      expect(text(fixture, '#exercise-name-error')).toBe('Please enter a name.');
    });

    it('counts the name after trimming, so 100 letters with spaces around them is accepted', () => {
      const fixture = createPage();

      fill(fixture, 'exercise-name', `  ${'a'.repeat(100)}  `);
      blur(fixture, 'exercise-name');

      expect(element(fixture).querySelector('#exercise-name-error')).toBeNull();
    });

    it('shows a friendly message for a name longer than 100 characters', () => {
      const fixture = createPage();

      fill(fixture, 'exercise-name', 'a'.repeat(101));
      blur(fixture, 'exercise-name');

      expect(text(fixture, '#exercise-name-error')).toBe('Name must be 100 characters or fewer.');
    });

    it('shows a friendly message for a description longer than 1000 characters', () => {
      const fixture = createPage();

      fill(fixture, 'exercise-description', 'd'.repeat(1001));
      blur(fixture, 'exercise-description');

      expect(text(fixture, '#exercise-description-error')).toBe(
        'Description must be 1000 characters or fewer.',
      );
    });

    it('creates the exercise with trimmed text, saves a blank description as null, then goes to the list', () => {
      api.create.mockReturnValue(of(SQUAT));
      const fixture = createPage();
      fill(fixture, 'exercise-name', '  Squat  ');
      fill(fixture, 'exercise-muscle-group', 'Quadriceps');
      fill(fixture, 'exercise-equipment', 'Barbell');
      fill(fixture, 'exercise-description', '   ');

      submit(fixture);

      expect(api.create).toHaveBeenCalledOnce();
      expect(api.create).toHaveBeenCalledWith({
        name: 'Squat',
        muscleGroup: 'Quadriceps',
        equipment: 'Barbell',
        description: null,
      });
      expect(navigateByUrl).toHaveBeenCalledWith('/exercises');
    });

    it('sends a non-blank description trimmed', () => {
      api.create.mockReturnValue(of(SQUAT));
      const fixture = createPage();
      fillValidForm(fixture);
      fill(fixture, 'exercise-description', '  Flat bench  ');

      submit(fixture);

      expect(api.create).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'Flat bench' }),
      );
    });

    it('disables Save and ignores a second submit while the request is pending', () => {
      const pending = new Subject<Exercise>();
      api.create.mockReturnValue(pending);
      const fixture = createPage();
      fillValidForm(fixture);

      submit(fixture);
      submit(fixture);

      expect(api.create).toHaveBeenCalledOnce();
      expect(submitButton(fixture).disabled).toBe(true);
      expect(text(fixture, 'button[type="submit"]')).toBe('Saving...');

      pending.next(SQUAT);
      pending.complete();
      expect(navigateByUrl).toHaveBeenCalledWith('/exercises');
    });

    it('maps validation_failed details to friendly messages on the matching fields', () => {
      api.create.mockReturnValue(
        throwError(() =>
          httpError(400, {
            statusCode: 400,
            code: 'validation_failed',
            message: 'Request validation failed.',
            details: [
              { field: 'name', message: 'name must be between 1 and 100 characters' },
              { field: 'muscleGroup', message: 'muscleGroup must be one of: Chest, Back' },
            ],
          }),
        ),
      );
      const fixture = createPage();
      fillValidForm(fixture);

      submit(fixture);

      expect(text(fixture, '#exercise-name-error')).toBe(
        'Please enter a name of 1 to 100 characters.',
      );
      expect(text(fixture, '#exercise-muscle-group-error')).toBe('Please select a muscle group.');
      expect(element(fixture).querySelector('[role="alert"]')).toBeNull();
      expect(navigateByUrl).not.toHaveBeenCalled();
    });

    it('shows a generic form-level message when a validation detail names a field the form does not have', () => {
      api.create.mockReturnValue(
        throwError(() =>
          httpError(400, {
            statusCode: 400,
            code: 'validation_failed',
            message: 'Request validation failed.',
            details: [{ field: 'weight', message: 'weight is required' }],
          }),
        ),
      );
      const fixture = createPage();
      fillValidForm(fixture);

      submit(fixture);

      expect(text(fixture, '[role="alert"]')).toBe(
        'Could not save the exercise. Please try again.',
      );
    });

    it('puts the friendly name-taken message on the name field for exercise_name_taken, with no form alert', () => {
      api.create.mockReturnValue(
        throwError(() =>
          httpError(409, {
            statusCode: 409,
            code: 'exercise_name_taken',
            message: 'An exercise with this name already exists.',
          }),
        ),
      );
      const fixture = createPage();
      fillValidForm(fixture);

      submit(fixture);

      expect(text(fixture, '#exercise-name-error')).toBe(
        'An exercise with this name already exists.',
      );
      expect(element(fixture).querySelector('[role="alert"]')).toBeNull();
      expect(submitButton(fixture).disabled).toBe(false);
    });

    it('clears a server error on a field as soon as the user edits that field', () => {
      api.create.mockReturnValue(
        throwError(() =>
          httpError(409, { statusCode: 409, code: 'exercise_name_taken', message: 'taken' }),
        ),
      );
      const fixture = createPage();
      fillValidForm(fixture);
      submit(fixture);
      expect(text(fixture, '#exercise-name-error')).not.toBeNull();

      fill(fixture, 'exercise-name', 'Squat two');

      expect(element(fixture).querySelector('#exercise-name-error')).toBeNull();
    });

    it('shows the backend message in a form-level alert for other errors, and re-enables Save', () => {
      api.create.mockReturnValue(
        throwError(() =>
          httpError(500, { statusCode: 500, code: 'internal_error', message: 'Database is down.' }),
        ),
      );
      const fixture = createPage();
      fillValidForm(fixture);

      submit(fixture);

      expect(text(fixture, '[role="alert"]')).toBe('Database is down.');
      expect(submitButton(fixture).disabled).toBe(false);
      expect(navigateByUrl).not.toHaveBeenCalled();
    });

    it('shows a generic message when the error has no body, such as when offline', () => {
      api.create.mockReturnValue(throwError(() => httpError(0)));
      const fixture = createPage();
      fillValidForm(fixture);

      submit(fixture);

      expect(text(fixture, '[role="alert"]')).toBe(
        'Could not save the exercise. Please try again.',
      );
    });
  });

  describe('edit mode loading', () => {
    it('shows a loading message and no form while the GET is pending', () => {
      api.get.mockReturnValue(new Subject<Exercise>());

      const fixture = createEditPage();

      expect(api.get).toHaveBeenCalledWith(SQUAT.id);
      expect(text(fixture, 'h1')).toBe('Edit exercise');
      expect(text(fixture, '[role="status"]')).toBe('Loading exercise...');
      expect(element(fixture).querySelector('form')).toBeNull();
    });

    it('prefills every field from the loaded exercise', () => {
      api.get.mockReturnValue(of(DEADLIFT));

      const fixture = createEditPage(DEADLIFT.id);

      expect(nameValue(fixture)).toBe('Deadlift');
      expect(query<HTMLSelectElement>(fixture, '#exercise-muscle-group').value).toBe('Back');
      expect(query<HTMLSelectElement>(fixture, '#exercise-equipment').value).toBe('Barbell');
      expect(query<HTMLTextAreaElement>(fixture, '#exercise-description').value).toBe(
        'Conventional',
      );
    });

    it('shows a blank description when the exercise has none', () => {
      api.get.mockReturnValue(of(SQUAT));

      const fixture = createEditPage();

      expect(query<HTMLTextAreaElement>(fixture, '#exercise-description').value).toBe('');
    });

    it('shows a not-found message with no form and no retry button when the GET returns 404', () => {
      api.get.mockReturnValue(
        throwError(() => httpError(404, { code: 'exercise_not_found', message: 'x' })),
      );

      const fixture = createEditPage();

      expect(text(fixture, '[role="alert"]')).toBe(
        'This exercise does not exist. It may have been deleted.',
      );
      expect(element(fixture).querySelector('form')).toBeNull();
      expect(element(fixture).querySelector('button.primary-button')).toBeNull();
    });

    it('shows a generic error with a Try again button for other failures', () => {
      api.get.mockReturnValue(throwError(() => httpError(500)));

      const fixture = createEditPage();

      expect(text(fixture, '[role="alert"]')).toBe(
        'Could not load this exercise. Please try again.',
      );
      expect(text(fixture, 'button')).toBe('Try again');
      expect(element(fixture).querySelector('form')).toBeNull();
    });

    it('retries the load for the same id when Try again is pressed, and shows the form on success', () => {
      api.get.mockReturnValueOnce(throwError(() => httpError(500))).mockReturnValueOnce(of(SQUAT));
      const fixture = createEditPage();

      query<HTMLButtonElement>(fixture, 'button').click();
      fixture.detectChanges();

      expect(api.get).toHaveBeenCalledTimes(2);
      expect(api.get).toHaveBeenLastCalledWith(SQUAT.id);
      expect(nameValue(fixture)).toBe('Squat');
      expect(element(fixture).querySelector('[role="alert"]')).toBeNull();
    });

    it('shows the error again when a retry fails', () => {
      api.get.mockReturnValue(throwError(() => httpError(500)));
      const fixture = createEditPage();

      query<HTMLButtonElement>(fixture, 'button').click();
      fixture.detectChanges();

      expect(api.get).toHaveBeenCalledTimes(2);
      expect(text(fixture, '[role="alert"]')).toBe(
        'Could not load this exercise. Please try again.',
      );
    });
  });

  describe('edit mode saving', () => {
    it('saves with PUT to the same id, with trimmed values, then goes to the list', () => {
      api.get.mockReturnValue(of(SQUAT));
      api.update.mockReturnValue(of(SQUAT));
      const fixture = createEditPage();
      fill(fixture, 'exercise-name', '  Front squat  ');

      submit(fixture);

      expect(api.update).toHaveBeenCalledWith(SQUAT.id, {
        name: 'Front squat',
        muscleGroup: 'Quadriceps',
        equipment: 'Barbell',
        description: null,
      });
      expect(api.create).not.toHaveBeenCalled();
      expect(navigateByUrl).toHaveBeenCalledWith('/exercises');
    });

    it('maps the name-taken error from PUT onto the name field with the friendly message', () => {
      api.get.mockReturnValue(of(SQUAT));
      api.update.mockReturnValue(
        throwError(() =>
          httpError(409, { statusCode: 409, code: 'exercise_name_taken', message: 'taken' }),
        ),
      );
      const fixture = createEditPage();

      submit(fixture);

      expect(text(fixture, '#exercise-name-error')).toBe(
        'An exercise with this name already exists.',
      );
      expect(navigateByUrl).not.toHaveBeenCalled();
    });

    it('cancels a PUT in flight when the id changes, so its response cannot navigate or change the new exercise', () => {
      const put = new Subject<Exercise>();
      const deadliftGet = new Subject<Exercise>();
      api.get.mockImplementation((id) => (id === SQUAT.id ? of(SQUAT) : deadliftGet));
      api.update.mockReturnValue(put);
      const fixture = createEditPage();
      submit(fixture);
      expect(submitButton(fixture).disabled).toBe(true);

      changeId(fixture, DEADLIFT.id);
      deadliftGet.next(DEADLIFT);
      deadliftGet.complete();
      fixture.detectChanges();

      expect(put.observed).toBe(false);
      expect(submitButton(fixture).disabled).toBe(false);

      put.next(SQUAT);
      put.complete();
      fixture.detectChanges();

      expect(navigateByUrl).not.toHaveBeenCalled();
      expect(nameValue(fixture)).toBe('Deadlift');
    });

    it('cancels a PUT in flight when the user leaves the page, so its response cannot navigate', () => {
      const put = new Subject<Exercise>();
      api.get.mockReturnValue(of(SQUAT));
      api.update.mockReturnValue(put);
      const fixture = createEditPage();
      submit(fixture);

      fixture.destroy();
      put.next(SQUAT);
      put.complete();

      expect(put.observed).toBe(false);
      expect(navigateByUrl).not.toHaveBeenCalled();
    });
  });

  describe('route id changes', () => {
    it('calls get again with the new id and shows that exercise', () => {
      api.get.mockImplementation((id) => of(id === SQUAT.id ? SQUAT : DEADLIFT));
      const fixture = createEditPage(SQUAT.id);
      expect(nameValue(fixture)).toBe('Squat');

      changeId(fixture, DEADLIFT.id);

      expect(api.get).toHaveBeenLastCalledWith(DEADLIFT.id);
      expect(api.get).toHaveBeenCalledTimes(2);
      expect(nameValue(fixture)).toBe('Deadlift');
      expect(query<HTMLTextAreaElement>(fixture, '#exercise-description').value).toBe(
        'Conventional',
      );
    });

    it('ignores a late response for the old id, so the form keeps showing the new exercise', () => {
      const squatGet = new Subject<Exercise>();
      const deadliftGet = new Subject<Exercise>();
      api.get.mockImplementation((id) => (id === SQUAT.id ? squatGet : deadliftGet));
      const fixture = createEditPage(SQUAT.id);
      expect(squatGet.observed).toBe(true);

      changeId(fixture, DEADLIFT.id);
      expect(squatGet.observed).toBe(false);

      // Deadlift arrives first, then the cancelled Squat request "arrives" late.
      deadliftGet.next(DEADLIFT);
      deadliftGet.complete();
      fixture.detectChanges();
      squatGet.next(SQUAT);
      squatGet.complete();
      fixture.detectChanges();

      expect(nameValue(fixture)).toBe('Deadlift');
      expect(text(fixture, 'h1')).toBe('Edit exercise');
    });

    it('shows the loading message again while the new id is loading', () => {
      api.get.mockImplementation((id) => (id === SQUAT.id ? of(SQUAT) : new Subject<Exercise>()));
      const fixture = createEditPage(SQUAT.id);

      changeId(fixture, DEADLIFT.id);

      expect(text(fixture, '[role="status"]')).toBe('Loading exercise...');
      expect(element(fixture).querySelector('form')).toBeNull();
    });
  });
});
