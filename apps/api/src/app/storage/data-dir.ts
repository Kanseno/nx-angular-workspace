import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

/** Injection token of the resolved `DataDir` (override it in tests). */
export const DATA_DIR = Symbol('DATA_DIR');

export interface DataDir {
  /** SQLite file, or `:memory:`. */
  databasePath: string;
  /** Uploaded logos. */
  logosDir: string;
}

/** Default when `API_DATA_DIR` is unset; resolved from the current directory (the workspace root under Nx). */
export const DEFAULT_DATA_DIR = 'apps/api/.data';

/** Resolves `API_DATA_DIR` and creates it with its `logos/` subdirectory. */
export function resolveDataDir(env: NodeJS.ProcessEnv = process.env): DataDir {
  const root = resolve(env['API_DATA_DIR'] || DEFAULT_DATA_DIR);
  const logosDir = join(root, 'logos');
  mkdirSync(logosDir, { recursive: true });
  return { databasePath: join(root, 'merchants.sqlite'), logosDir };
}
