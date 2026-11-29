import {
  makeEnvironmentProviders,
  type EnvironmentProviders,
} from '@angular/core';
import { provideApiConfiguration } from './generated';

export interface ApiClientConfig {
  /** Origin of the API, without the `/api` prefix ('' = same origin, e.g. behind the dev proxy). */
  readonly rootUrl: string;
}

/** Configures the generated API client (functions invoked through `Api`). */
export function provideApiClient(
  config: ApiClientConfig,
): EnvironmentProviders {
  return makeEnvironmentProviders([provideApiConfiguration(config.rootUrl)]);
}
