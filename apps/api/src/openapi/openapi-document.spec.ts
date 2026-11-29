import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../app/app.module';
import { GLOBAL_PREFIX } from '../app/global-prefix';
import { buildOpenApiDocument, serializeOpenApi } from './openapi-document';
import { sortKeys } from './sort-keys';

describe('sortKeys', () => {
  it('sorts object keys recursively and keeps array order', () => {
    const sorted = sortKeys({ b: 1, a: { d: 1, c: [{ z: 1, y: 2 }, 3] } });

    expect(Object.keys(sorted)).toEqual(['a', 'b']);
    expect(Object.keys(sorted.a)).toEqual(['c', 'd']);
    expect(Object.keys(sorted.a.c[0] as object)).toEqual(['y', 'z']);
    expect(sorted.a.c[1]).toBe(3);
  });
});

describe('OpenAPI document', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    app.setGlobalPrefix(GLOBAL_PREFIX);
    await app.init();
  });

  afterAll(() => app.close());

  it('documents GET /api/health as getHealth in version 1.0.0', () => {
    const doc = buildOpenApiDocument(app);

    expect(doc.info.version).toBe('1.0.0');
    expect(doc.paths['/api/health']?.get?.operationId).toBe('getHealth');
  });

  it('serializes deterministically with a trailing newline', () => {
    const first = serializeOpenApi(buildOpenApiDocument(app));
    const second = serializeOpenApi(buildOpenApiDocument(app));

    expect(first.endsWith('}\n')).toBe(true);
    expect(first).toBe(second);
  });
});
