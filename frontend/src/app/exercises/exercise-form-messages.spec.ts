import { fieldErrorMessage, isFormField, serverFieldMessage } from './exercise-form-messages';

describe('exercise form messages', () => {
  it('maps each client error key to a friendly message for its field', () => {
    expect(fieldErrorMessage('name', { required: true })).toBe('Please enter a name.');
    expect(fieldErrorMessage('name', { maxlength: true })).toBe(
      'Name must be 100 characters or fewer.',
    );
    expect(fieldErrorMessage('muscleGroup', { required: true })).toBe(
      'Please select a muscle group.',
    );
    expect(fieldErrorMessage('equipment', { required: true })).toBe('Please select equipment.');
    expect(fieldErrorMessage('description', { maxlength: true })).toBe(
      'Description must be 1000 characters or fewer.',
    );
  });

  it('returns null when a field has no error it knows about', () => {
    expect(fieldErrorMessage('name', {})).toBeNull();
    expect(fieldErrorMessage('description', { unknownRule: true })).toBeNull();
  });

  it('prefers a server error over a client error on the same field', () => {
    expect(
      fieldErrorMessage('name', {
        required: true,
        server: 'An exercise with this name already exists.',
      }),
    ).toBe('An exercise with this name already exists.');
  });

  it('gives each field one friendly server message', () => {
    expect(serverFieldMessage('name')).toBe('Please enter a name of 1 to 100 characters.');
    expect(serverFieldMessage('muscleGroup')).toBe('Please select a muscle group.');
    expect(serverFieldMessage('equipment')).toBe('Please select equipment.');
    expect(serverFieldMessage('description')).toBe('Description must be 1000 characters or fewer.');
  });

  it('recognises only the four form fields', () => {
    expect(isFormField('name')).toBe(true);
    expect(isFormField('description')).toBe(true);
    expect(isFormField('weight')).toBe(false);
    expect(isFormField('toString')).toBe(false);
  });
});
