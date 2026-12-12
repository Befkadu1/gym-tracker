# Gym Tracker (frontend)

The Angular web app for Gym Tracker. It shows the shared exercise catalogue from the backend API.
The app uses standalone components, lazy-loaded routes, Angular Signals for local state and HttpClient for API calls.

## Commands

Run these from the `frontend/` folder.

```bash
npm install     # install dependencies
npm start       # dev server on http://localhost:4200
npm run build   # production build into dist/
npm test        # unit tests (Vitest through the Angular unit-test builder)
```

## Backend

The backend must run on port 3000 before the app can load data. The dev server proxies `/exercises` and
`/health` to `http://localhost:3000` (see `proxy.conf.json`), so the app uses relative URLs and needs no CORS setup.

## Layout

```
src/app/
  app.ts, app.html, app.css      App shell: header with the app name and a link to /exercises, plus a router outlet
  app.routes.ts                  '' redirects to 'exercises'; 'exercises' lazy-loads the list page
  app.config.ts                  Application providers (router, HttpClient)
  exercises/
    exercise.ts                  Exercise interface and muscle group and equipment types (mirror the backend)
    exercises-api.ts             ExercisesApi service: GET /exercises, returns the items array as an Observable
    exercises-api.spec.ts        Service tests with HttpTestingController
    exercise-list-page.ts        List page: loading, error and empty state as signals
    exercise-list-page.html      List page template (@if and @for)
    exercise-list-page.spec.ts   Page tests with the API service stubbed
```
