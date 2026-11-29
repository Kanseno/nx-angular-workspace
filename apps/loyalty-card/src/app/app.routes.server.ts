import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  // Public, identical for everyone: generated at build time (SSG).
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'mentions-legales', renderMode: RenderMode.Prerender },
  // One page per customer: rendered on each request (SSR).
  { path: 'card/:token', renderMode: RenderMode.Server },
  // Redeems a one-time code with the card token kept in the browser: client only.
  { path: 'scan/:code', renderMode: RenderMode.Client },
  { path: '**', renderMode: RenderMode.Server },
];
