import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Exercise } from './exercise';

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
}
