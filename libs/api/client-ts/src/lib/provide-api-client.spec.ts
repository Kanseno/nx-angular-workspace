import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Api, getHealth } from './generated';
import { provideApiClient } from './provide-api-client';

describe('provideApiClient', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideApiClient({ rootUrl: 'http://x' }),
      ],
    });
  });

  it('calls GET <rootUrl>/api/health and resolves with the body', async () => {
    const api = TestBed.inject(Api);
    const http = TestBed.inject(HttpTestingController);

    const health = api.invoke(getHealth);
    const req = http.expectOne('http://x/api/health');
    expect(req.request.method).toBe('GET');
    req.flush({ status: 'ok', uptime: 1 });

    await expect(health).resolves.toEqual({ status: 'ok', uptime: 1 });
    http.verify();
  });
});
