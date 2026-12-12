import { Routes } from '@angular/router';

/**
 * Each feature page is loaded only when its route is visited (lazy loading), so the first download
 * stays small as more features are added.
 */
export const routes: Routes = [
  { path: '', redirectTo: 'exercises', pathMatch: 'full' },
  {
    path: 'exercises',
    loadComponent: () => import('./exercises/exercise-list-page').then((m) => m.ExerciseListPage),
  },
  // Create and edit share one page. The page reads the optional :id route parameter to choose its mode.
  {
    path: 'exercises/new',
    loadComponent: () => import('./exercises/exercise-form-page').then((m) => m.ExerciseFormPage),
  },
  {
    path: 'exercises/:id/edit',
    loadComponent: () => import('./exercises/exercise-form-page').then((m) => m.ExerciseFormPage),
  },
];
