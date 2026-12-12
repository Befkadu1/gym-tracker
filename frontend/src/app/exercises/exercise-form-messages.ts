import { ValidationErrors } from '@angular/forms';

/**
 * The one place where the form's user-facing text lives. The backend keeps its own wording in API responses.
 * This file turns each problem into a friendly message for the field it belongs to.
 */

export type FormField = 'name' | 'muscleGroup' | 'equipment' | 'description';

/** The error key the form uses for a server-side problem. The value is the message to show. */
export const SERVER_ERROR_KEY = 'server';

/** Friendly text for each client validation error, by field. Keys match the validators' error keys. */
const CLIENT_MESSAGES: Record<FormField, Record<string, string>> = {
  name: {
    required: 'Please enter a name.',
    maxlength: 'Name must be 100 characters or fewer.',
  },
  muscleGroup: { required: 'Please select a muscle group.' },
  equipment: { required: 'Please select equipment.' },
  description: { maxlength: 'Description must be 1000 characters or fewer.' },
};

/**
 * Friendly text for a validation_failed detail, by field. The server reports the field but not the rule, so
 * each field gets one message that covers its rules.
 */
const SERVER_MESSAGES: Record<FormField, string> = {
  name: 'Please enter a name of 1 to 100 characters.',
  muscleGroup: 'Please select a muscle group.',
  equipment: 'Please select equipment.',
  description: 'Description must be 1000 characters or fewer.',
};

/** Shown on the name field when the server reports exercise_name_taken. */
export const NAME_TAKEN_MESSAGE = 'An exercise with this name already exists.';

export function isFormField(field: string): field is FormField {
  return Object.hasOwn(SERVER_MESSAGES, field);
}

/** The friendly message for a server detail on the given field. */
export function serverFieldMessage(field: FormField): string {
  return SERVER_MESSAGES[field];
}

/**
 * The message for a field's current errors, or null. A server error wins. Otherwise the first client rule in
 * the table (in its key order) that has an error is used.
 */
export function fieldErrorMessage(field: FormField, errors: ValidationErrors): string | null {
  const server = errors[SERVER_ERROR_KEY];
  if (typeof server === 'string') {
    return server;
  }
  const key = Object.keys(CLIENT_MESSAGES[field]).find((candidate) => errors[candidate]);
  return key ? CLIENT_MESSAGES[field][key] : null;
}
