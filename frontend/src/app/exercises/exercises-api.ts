import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Exercise, ExerciseInput } from './exercise';

/**
 * Talks to the exercises endpoints. Methods return Observable because an HTTP call is a stream
 * that emits once and then completes. Keeping the service on RxJS lets callers choose how to consume it.
 * The page converts the stream to state signals, so the service has no UI state of its own.
 */
@Injectable({ providedIn: 'root' })
export class ExercisesApi {
  private readonly http = inject(HttpClient);

  /** GET /exercises. The backend wraps the array as { items }, and this method returns just the array. */
  list(): Observable<Exercise[]> {
    return this.http.get<{ items: Exercise[] }>('/exercises').pipe(map((body) => body.items));
  }

  /** GET /exercises/:id. A missing id fails with a 404 HttpErrorResponse. */
  get(id: string): Observable<Exercise> {
    return this.http.get<Exercise>(exerciseUrl(id));
  }

  /** POST /exercises. Emits the created exercise. */
  create(input: ExerciseInput): Observable<Exercise> {
    return this.http.post<Exercise>('/exercises', input);
  }

  /** PUT /exercises/:id. Replaces every field, so the input must contain all of them. */
  update(id: string, input: ExerciseInput): Observable<Exercise> {
    return this.http.put<Exercise>(exerciseUrl(id), input);
  }
}

function exerciseUrl(id: string): string {
  return `/exercises/${encodeURIComponent(id)}`;
}

/** The error body every backend failure uses (see backend/src/common/http-error.filter.ts). */
export interface ApiErrorBody {
  message: string;
  code?: string;
  details?: readonly { field: string; message: string }[];
}

/**
 * Returns the backend's error body, or null when the error has none (for example, when the server is
 * unreachable). Callers then fall back to their own generic message.
 */
export function readApiError(error: unknown): ApiErrorBody | null {
  if (!(error instanceof HttpErrorResponse) || !hasMessage(error.error)) {
    return null;
  }
  return error.error;
}

function hasMessage(body: unknown): body is ApiErrorBody {
  return (
    typeof body === 'object' &&
    body !== null &&
    'message' in body &&
    typeof body.message === 'string'
  );
}
