import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DataDir } from './data-dir';

/** In-memory database and a fresh temporary logos directory, for tests and the contract emitter. */
export function temporaryDataDir(): DataDir {
  return {
    databasePath: ':memory:',
    logosDir: mkdtempSync(join(tmpdir(), 'api-logos-')),
  };
}
