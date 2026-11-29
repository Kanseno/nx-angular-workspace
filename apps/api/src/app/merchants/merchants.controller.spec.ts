import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { App } from 'supertest/types';
import request from 'supertest';
import { AppModule } from '../app.module';
import { configureApp } from '../configure-app';
import { DATA_DIR } from '../storage/data-dir';
import { temporaryDataDir } from '../storage/testing';
import type { MerchantDto } from './dto/merchant.dto';
import { MAX_LOGO_BYTES } from './merchant.model';

/** Smallest valid PNG (1×1, transparent). */
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

describe('Merchants HTTP API', () => {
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

  const create = async (name: string): Promise<MerchantDto> =>
    (
      await http()
        .post('/api/admin/merchants')
        .send({ name, template: 'artisanale' })
        .expect(201)
    ).body as MerchantDto;

  it('lists the seeded merchants', async () => {
    const res = await http().get('/api/admin/merchants').expect(200);

    expect((res.body as MerchantDto[]).map((m) => m.id)).toEqual([
      'lumiere',
      'fournil',
      'pizzapero',
    ]);
  });

  it('POST without a name answers 400', async () => {
    await http()
      .post('/api/admin/merchants')
      .send({ template: 'premium' })
      .expect(400);
    await http()
      .post('/api/admin/merchants')
      .send({ name: '   ', template: 'premium' })
      .expect(400);
  });

  it('POST with an unknown template answers 400', async () => {
    await http()
      .post('/api/admin/merchants')
      .send({ name: 'Chez Margot', template: 'gold' })
      .expect(400);
  });

  it('creates an inactive merchant, hidden from the public endpoint', async () => {
    const merchant = await create('Chez Margot');

    expect(merchant).toMatchObject({
      id: 'chez-margot',
      active: false,
      logoUrl: null,
    });
    await http().get('/api/merchants/chez-margot').expect(404);
  });

  it('exposes a merchant publicly while it is active', async () => {
    await create('Chez Margot');

    await http()
      .patch('/api/admin/merchants/chez-margot')
      .send({ active: true })
      .expect(200);
    const res = await http().get('/api/merchants/chez-margot').expect(200);
    expect((res.body as MerchantDto).name).toBe('Chez Margot');
    const list = await http().get('/api/merchants').expect(200);
    expect((list.body as MerchantDto[]).map((m) => m.id)).toContain(
      'chez-margot',
    );

    await http()
      .patch('/api/admin/merchants/chez-margot')
      .send({ active: false })
      .expect(200);
    await http().get('/api/merchants/chez-margot').expect(404);
  });

  it('DELETE answers 204 then 404', async () => {
    await http().delete('/api/admin/merchants/lumiere').expect(204);
    await http().get('/api/admin/merchants/lumiere').expect(404);
    await http().delete('/api/admin/merchants/lumiere').expect(404);
  });

  describe('logo', () => {
    it('uploads a PNG and serves it with a long cache', async () => {
      const res = await http()
        .put('/api/admin/merchants/fournil/logo')
        .attach('file', PNG, { filename: 'logo.png', contentType: 'image/png' })
        .expect(200);
      const { logoUrl } = res.body as MerchantDto;

      expect(logoUrl).toMatch(
        /^\/api\/merchant-logos\/fournil-[0-9a-f]{6}\.png$/,
      );
      const logo = await http()
        .get(logoUrl as string)
        .expect(200);
      expect(logo.headers['content-type']).toBe('image/png');
      expect(logo.headers['cache-control']).toBe(
        'public, max-age=31536000, immutable',
      );
    });

    it('removes the logo', async () => {
      const uploaded = await http()
        .put('/api/admin/merchants/fournil/logo')
        .attach('file', PNG, {
          filename: 'logo.png',
          contentType: 'image/png',
        });
      const { logoUrl } = uploaded.body as MerchantDto;

      const res = await http()
        .delete('/api/admin/merchants/fournil/logo')
        .expect(200);

      expect((res.body as MerchantDto).logoUrl).toBeNull();
      await http()
        .get(logoUrl as string)
        .expect(404);
    });

    it('answers 415 for an SVG', async () => {
      await http()
        .put('/api/admin/merchants/fournil/logo')
        .attach('file', Buffer.from('<svg/>'), {
          filename: 'logo.svg',
          contentType: 'image/svg+xml',
        })
        .expect(415);
    });

    it('answers 413 above 1 MB', async () => {
      await http()
        .put('/api/admin/merchants/fournil/logo')
        .attach('file', Buffer.alloc(MAX_LOGO_BYTES + 1), {
          filename: 'logo.png',
          contentType: 'image/png',
        })
        .expect(413);
    });

    it('answers 400 without a file', async () => {
      await http().put('/api/admin/merchants/fournil/logo').expect(400);
    });

    it('serves nothing but generated logo names', async () => {
      await http().get('/api/merchant-logos/..%2Fmerchants.sqlite').expect(404);
      await http().get('/api/merchant-logos/unknown.png').expect(404);
    });
  });
});
