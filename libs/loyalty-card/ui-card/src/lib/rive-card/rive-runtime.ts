import { InjectionToken } from '@angular/core';

/** The `@rive-app/canvas` module, loaded on demand (never part of the initial bundle). */
export type RiveRuntime = typeof import('@rive-app/canvas');

/** Loads the Rive runtime. Override it in tests to keep Rive out of them. */
export const RIVE_RUNTIME_LOADER = new InjectionToken<
  () => Promise<RiveRuntime>
>('RIVE_RUNTIME_LOADER', {
  providedIn: 'root',
  factory: () => () => import('@rive-app/canvas'),
});

/** Served by the app from `public/rive/` (the wasm is copied from the package at build time). */
export const RIVE_CARD_FILE_URL = '/rive/loyalty-card.riv';
export const RIVE_WASM_URL = '/rive/rive.wasm';
