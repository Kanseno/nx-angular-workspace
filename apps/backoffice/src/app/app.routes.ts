import { Route } from '@angular/router';

export const appRoutes: Route[] = [
  { path: '', pathMatch: 'full', redirectTo: 'restaurants' },
  {
    path: 'restaurants',
    loadChildren: () =>
      import('@nx-angular-workspace/backoffice-feature-merchants').then(
        (m) => m.merchantsRoutes,
      ),
  },
  { path: '**', redirectTo: 'restaurants' },
];
