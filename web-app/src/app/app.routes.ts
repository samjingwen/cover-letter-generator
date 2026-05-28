import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/cover-letter-generator/cover-letter-generator').then(
        (m) => m.CoverLetterGenerator,
      ),
  },
];
