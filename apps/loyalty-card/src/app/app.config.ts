import { DOCUMENT } from '@angular/common';
import { provideHttpClient, withFetch } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  provideClientHydration,
  withEventReplay,
} from '@angular/platform-browser';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { ApiConfiguration } from '@nx-angular-workspace/api-client-ts';
import { appRoutes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideClientHydration(withEventReplay()),
    provideBrowserGlobalErrorListeners(),
    provideRouter(appRoutes, withComponentInputBinding()),
    provideHttpClient(withFetch()),
    // Same origin (`/api` goes through the dev server proxy). Absolute, so the request matches
    // the one rendered on the server (see app.config.server.ts) in the HTTP transfer cache.
    {
      provide: ApiConfiguration,
      useFactory: (): ApiConfiguration =>
        Object.assign(new ApiConfiguration(), {
          rootUrl: inject(DOCUMENT).location.origin,
        }),
    },
  ],
};
