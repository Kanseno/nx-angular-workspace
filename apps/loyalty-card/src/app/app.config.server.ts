import { HTTP_TRANSFER_CACHE_ORIGIN_MAP } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  mergeApplicationConfig,
  REQUEST,
} from '@angular/core';
import { provideServerRendering, withRoutes } from '@angular/ssr';
import { provideApiClient } from '@nx-angular-workspace/api-client-ts';
import { appConfig } from './app.config';
import { serverRoutes } from './app.routes.server';

/** The server calls the API directly (no proxy); `API_URL` defaults to the local API. */
const apiUrl = new URL(process.env['API_URL'] ?? 'http://localhost:3000')
  .origin;

const serverConfig: ApplicationConfig = {
  providers: [
    provideServerRendering(withRoutes(serverRoutes)),
    provideApiClient({ rootUrl: apiUrl }),
    // Store API responses under the page's origin, where the browser will ask for them,
    // so hydration reuses them instead of calling the API a second time.
    {
      provide: HTTP_TRANSFER_CACHE_ORIGIN_MAP,
      useFactory: (): Record<string, string> => {
        const request = inject(REQUEST, { optional: true });
        return request ? { [apiUrl]: new URL(request.url).origin } : {};
      },
    },
  ],
};

export const config = mergeApplicationConfig(appConfig, serverConfig);
