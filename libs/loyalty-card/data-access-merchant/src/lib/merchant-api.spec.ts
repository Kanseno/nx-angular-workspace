import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideApiClient } from '@nx-angular-workspace/api-client-ts';
import { MerchantApi } from './merchant-api';
import { FOURNIL_DTO } from './merchant-dto.fixture';

describe('MerchantApi', () => {
  let api: MerchantApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideApiClient({ rootUrl: 'http://api.test' }),
      ],
    });
    api = TestBed.inject(MerchantApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function answer<T>(
    pending: Promise<T>,
    url: string,
    respond: (req: ReturnType<HttpTestingController['expectOne']>) => void,
  ): Promise<T> {
    await Promise.resolve();
    respond(http.expectOne(url));
    return pending;
  }

  describe('findActive', () => {
    const url = 'http://api.test/api/merchants/fournil';

    it('returns the theme of an active merchant', async () => {
      const result = await answer(api.findActive('fournil'), url, (req) =>
        req.flush(FOURNIL_DTO),
      );

      expect(result).toEqual({
        status: 'found',
        theme: expect.objectContaining({
          id: 'fournil',
          name: 'Le Fournil d’Élise',
          cardStyle: 'artisanale',
        }),
      });
    });

    it('answers not-found on 404', async () => {
      const result = await answer(api.findActive('fournil'), url, (req) =>
        req.flush(null, { status: 404, statusText: 'Not Found' }),
      );

      expect(result).toEqual({ status: 'not-found' });
    });

    it('answers unavailable on a server error', async () => {
      const result = await answer(api.findActive('fournil'), url, (req) =>
        req.flush(null, { status: 500, statusText: 'Server Error' }),
      );

      expect(result).toEqual({ status: 'unavailable' });
    });

    it('answers unavailable when the API cannot be reached', async () => {
      const result = await answer(api.findActive('fournil'), url, (req) =>
        req.error(new ProgressEvent('error'), { status: 0 }),
      );

      expect(result).toEqual({ status: 'unavailable' });
    });
  });

  describe('listActive', () => {
    const url = 'http://api.test/api/merchants';

    it('maps every merchant to a theme', async () => {
      const themes = await answer(api.listActive(), url, (req) =>
        req.flush([FOURNIL_DTO]),
      );

      expect(themes.map((t) => t.id)).toEqual(['fournil']);
    });

    it('returns an empty list on error', async () => {
      const themes = await answer(api.listActive(), url, (req) =>
        req.error(new ProgressEvent('error'), { status: 0 }),
      );

      expect(themes).toEqual([]);
    });
  });
});
