import { Routes } from '@angular/router';

/**
 * Each feature page is loaded only when its route is visited (lazy loading), so the first download
 * stays small as more features are added.
 */
export const routes: Routes = [
  { path: '', redirectTo: 'exercises', pathMatch: 'full' },
  {
    path: 'exercises',
    loadComponent: () =>
      import('./exercises/exercise-list-page').then((m) => m.ExerciseListPage),
  },
];
