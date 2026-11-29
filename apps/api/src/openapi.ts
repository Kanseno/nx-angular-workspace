/**
 * Writes the OpenAPI contract without starting an HTTP server.
 * Usage: node dist/apps/api/openapi.js <output-file>
 */
import { NestFactory } from '@nestjs/core';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { AppModule } from './app/app.module';
import {
  buildOpenApiDocument,
  serializeOpenApi,
} from './openapi/openapi-document';
import { GLOBAL_PREFIX } from './app/global-prefix';

async function emit(output: string): Promise<void> {
  // Describing the API must not create or touch the local database.
  process.env['API_DATA_DIR'] = mkdtempSync(join(tmpdir(), 'api-openapi-'));
  const app = await NestFactory.create(AppModule, { logger: false });
  app.setGlobalPrefix(GLOBAL_PREFIX);
  await app.init();
  const json = serializeOpenApi(buildOpenApiDocument(app));
  await app.close();
  mkdirSync(dirname(output), { recursive: true });
  writeFileSync(output, json);
}

const output = process.argv[2];
if (!output) {
  console.error('Usage: node openapi.js <output-file>');
  process.exit(1);
}
emit(output).catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
