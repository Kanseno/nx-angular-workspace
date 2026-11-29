import { InjectionToken } from '@angular/core';

/** The `@rive-app/canvas` module, loaded on demand (never part of the initial bundle). */
export type RiveRuntime = typeof import('@rive-app/canvas');

/**
 * `@rive-app/canvas` ships as a UMD/CommonJS bundle: once bundled for the browser,
 * `import()` hands back its exports under `default` only.
 */
export function riveRuntimeFromModule(
  module: RiveRuntime | { default: RiveRuntime },
): RiveRuntime {
  return 'RuntimeLoader' in module && module.RuntimeLoader
    ? module
    : (module as { default: RiveRuntime }).default;
}

/** Loads the Rive runtime. Override it in tests to keep Rive out of them. */
export const RIVE_RUNTIME_LOADER = new InjectionToken<
  () => Promise<RiveRuntime>
>('RIVE_RUNTIME_LOADER', {
  providedIn: 'root',
  factory: () => () => import('@rive-app/canvas').then(riveRuntimeFromModule),
});

/** Served by the app from `public/rive/` (the wasm is copied from the package at build time). */
export const RIVE_CARD_FILE_URL = '/rive/loyalty-card.riv';
export const RIVE_WASM_URL = '/rive/rive.wasm';
