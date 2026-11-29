import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { App } from 'supertest/types';
import request from 'supertest';
import { AppModule } from '../app.module';
import { configureApp } from '../configure-app';
import { DATA_DIR } from '../storage/data-dir';
import { temporaryDataDir } from '../storage/testing';
import type { CardDto, RedeemResultDto, StampCodeDto } from './stamps.dto';

describe('Stamp codes HTTP API', () => {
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

  it.each([0, 6, 2.5, '2', null])(
    'POST /stamp-codes with stamps=%j answers 400',
    async (stamps) => {
      await http().post('/api/stamp-codes').send({ stamps }).expect(400);
    },
  );

  it('issues, redeems once and exposes the card', async () => {
    const code = (
      await http().post('/api/stamp-codes').send({ stamps: 2 }).expect(201)
    ).body as StampCodeDto;
    expect(code).toMatchObject({
      merchantId: 'fournil',
      stamps: 2,
      status: 'pending',
    });

    const redeemed = (
      await http()
        .post(`/api/stamp-codes/${code.code}/redeem`)
        .send({})
        .expect(200)
    ).body as RedeemResultDto;
    expect(redeemed.added).toBe(2);

    await http()
      .post(`/api/stamp-codes/${code.code}/redeem`)
      .send({ cardToken: redeemed.card.token })
      .expect(409);
    const status = (
      await http().get(`/api/stamp-codes/${code.code}`).expect(200)
    ).body as StampCodeDto;
    expect(status.status).toBe('redeemed');

    const card = (
      await http().get(`/api/cards/${redeemed.card.token}`).expect(200)
    ).body as CardDto;
    expect(card).toEqual(redeemed.card);
  });

  it('answers 400 on malformed ids and 404 on unknown ones', async () => {
    await http().get('/api/stamp-codes/not-a-uuid').expect(400);
    await http().get('/api/cards/not-a-uuid').expect(400);
    await http()
      .post('/api/stamp-codes/00000000-0000-4000-8000-000000000000/redeem')
      .send({})
      .expect(404);
    await http()
      .get('/api/cards/00000000-0000-4000-8000-000000000000')
      .expect(404);
  });

  it('rejects a malformed cardToken', async () => {
    const code = (
      await http().post('/api/stamp-codes').send({ stamps: 1 }).expect(201)
    ).body as StampCodeDto;

    await http()
      .post(`/api/stamp-codes/${code.code}/redeem`)
      .send({ cardToken: 'abc' })
      .expect(400);
  });
});
