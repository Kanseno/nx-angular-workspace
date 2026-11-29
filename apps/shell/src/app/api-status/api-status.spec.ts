import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideApiClient } from '@nx-angular-workspace/api-client-ts';
import { ApiStatus } from './api-status';

describe('ApiStatus', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ApiStatus],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideApiClient({ rootUrl: '' }),
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  async function render(respond: (url: string) => void): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(ApiStatus);
    fixture.detectChanges();
    await Promise.resolve();
    respond('/api/health');
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows "API : ok" when the health endpoint answers', async () => {
    const el = await render((url) =>
      http.expectOne(url).flush({ status: 'ok', uptime: 1 }),
    );

    expect(el.textContent).toContain('API : ok');
  });

  it('shows "API indisponible" when the request fails', async () => {
    const el = await render((url) =>
      http.expectOne(url).error(new ProgressEvent('error')),
    );

    expect(el.textContent).toContain('API indisponible');
  });

  it('announces its state politely to assistive technologies', async () => {
    const el = await render((url) =>
      http.expectOne(url).flush({ status: 'ok', uptime: 1 }),
    );

    expect(el.getAttribute('role')).toBe('status');
  });
});
