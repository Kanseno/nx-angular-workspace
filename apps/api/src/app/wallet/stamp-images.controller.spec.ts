import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../app.module';
import { configureApp } from '../configure-app';
import { DATA_DIR } from '../storage/data-dir';
import { temporaryDataDir } from '../storage/testing';

describe('Stamp images HTTP API', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(DATA_DIR)
      .useValue(temporaryDataDir())
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
  });

  afterEach(() => app.close());

  const http = () => request(app.getHttpServer());

  it('sert le PNG des coches, en cache pour toujours', async () => {
    const response = await http()
      .get('/api/wallet/images/fournil/3.png?v=abc')
      .buffer(true)
      .expect(200);

    expect(response.headers['content-type']).toBe('image/png');
    expect(response.headers['cache-control']).toBe(
      'public, max-age=31536000, immutable',
    );
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect([...(response.body as Buffer).subarray(0, 4)]).toEqual([
      0x89, 0x50, 0x4e, 0x47,
    ]);
  });

  it('sert 0.png et 10.png sur 10 emplacements', async () => {
    await http().get('/api/wallet/images/fournil/0.png').expect(200);
    await http().get('/api/wallet/images/fournil/10.png').expect(200);
  });

  it('404 pour un restaurant inconnu ou inactif', async () => {
    await http().get('/api/wallet/images/inconnu/3.png').expect(404);
    await http()
      .patch('/api/admin/merchants/lumiere')
      .send({ active: false })
      .expect(200);
    await http().get('/api/wallet/images/lumiere/3.png').expect(404);
  });

  it.each(['11.png', 'abc.png', '3.jpg', '-1.png', '1000.png'])(
    '404 pour %s',
    async (file) => {
      await http().get(`/api/wallet/images/fournil/${file}`).expect(404);
    },
  );
});
