import { Route } from '@angular/router';
import { cardResolver } from './card/card.resolver';

export const appRoutes: Route[] = [
  {
    path: '',
    title: 'Carte fidélité',
    loadComponent: () => import('./pages/home').then((m) => m.Home),
  },
  {
    path: 'mentions-legales',
    title: 'Mentions légales · Carte fidélité',
    loadComponent: () => import('./pages/legal').then((m) => m.Legal),
  },
  {
    path: 'card/:token',
    title: 'Ma carte fidélité',
    resolve: { card: cardResolver },
    loadComponent: () => import('./card/card-page').then((m) => m.CardPage),
  },
  {
    path: 'scan/:code',
    title: 'Ajout de coches · Carte fidélité',
    loadComponent: () => import('./scan/scan-page').then((m) => m.ScanPage),
  },
  {
    path: '**',
    title: 'Page introuvable · Carte fidélité',
    loadComponent: () => import('./pages/not-found').then((m) => m.NotFound),
  },
];
