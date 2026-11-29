import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import {
  provideApiClient,
  RedeemResultDto,
  StampCodeDto,
} from '@nx-angular-workspace/api-client-ts';
import { memoryStorage, throwingStorage } from './memory-storage.testing';
import { ScanPage } from './scan-page';

const CODE = '6b1f0c2a-3d4e-4f5a-8b6c-7d8e9f0a1b2c';
const TOKEN = '3f2a9c1e-5b7d-4e8f-9a0b-1c2d3e4f5a6b';
const ROOT = 'http://api.test/api/stamp-codes';

const PENDING: StampCodeDto = {
  code: CODE,
  merchantId: 'fournil',
  stamps: 2,
  expiresAt: '2026-11-29T12:05:00.000Z',
  status: 'pending',
};

const REDEEMED: RedeemResultDto = {
  card: { token: TOKEN, merchantId: 'fournil', stamps: 2 },
  added: 2,
};

describe('ScanPage', () => {
  let fixture: ComponentFixture<ScanPage>;
  let http: HttpTestingController;
  let navigate: ReturnType<typeof vi.spyOn>;

  let storage: Storage;

  beforeEach(() => {
    storage = memoryStorage();
    vi.stubGlobal('localStorage', storage);
    TestBed.configureTestingModule({
      imports: [ScanPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        provideApiClient({ rootUrl: 'http://api.test' }),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    navigate = vi
      .spyOn(TestBed.inject(Router), 'navigate')
      .mockResolvedValue(true);
    fixture = TestBed.createComponent(ScanPage);
    fixture.componentRef.setInput('code', CODE);
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  /** Lets pending promises run (requests are sent from async code). */
  const settle = async (): Promise<void> => {
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };

  const status = (): string =>
    (fixture.nativeElement as HTMLElement)
      .querySelector('[role="status"]')
      ?.textContent?.trim() ?? '';

  async function answerCode(dto: StampCodeDto = PENDING): Promise<void> {
    await settle();
    http.expectOne(`${ROOT}/${CODE}`).flush(dto);
    await settle();
  }

  async function answerRedeem(
    respond: (req: ReturnType<HttpTestingController['expectOne']>) => void,
  ): Promise<unknown> {
    const req = http.expectOne(`${ROOT}/${CODE}/redeem`);
    const body = req.request.body;
    respond(req);
    await settle();
    return body;
  }

  it('shows the pending message first', async () => {
    fixture.detectChanges();
    expect(status()).toBe('Ajout de vos coches…');
    await answerCode();
    await answerRedeem((req) => req.flush(REDEEMED));
  });

  it('redeems onto a new card, keeps its token and replaces the URL', async () => {
    await answerCode();
    const body = await answerRedeem((req) => req.flush(REDEEMED));

    expect(body).toEqual({});
    expect(storage.getItem('lc.card.fournil')).toBe(TOKEN);
    expect(navigate).toHaveBeenCalledWith(['/card', TOKEN], {
      queryParams: { added: 2 },
      replaceUrl: true,
    });
  });

  it('sends the card token kept for this merchant', async () => {
    storage.setItem('lc.card.fournil', TOKEN);
    await answerCode();
    const body = await answerRedeem((req) => req.flush(REDEEMED));

    expect(body).toEqual({ cardToken: TOKEN });
  });

  it('still redeems when storage throws', async () => {
    vi.stubGlobal('localStorage', throwingStorage());
    await answerCode();
    const body = await answerRedeem((req) => req.flush(REDEEMED));

    expect(body).toEqual({});
    expect(navigate).toHaveBeenCalled();
  });

  it('says the code was already used on 409', async () => {
    await answerCode();
    await answerRedeem((req) =>
      req.flush(null, { status: 409, statusText: 'Conflict' }),
    );

    expect(status()).toBe('Ce QR code a déjà été utilisé');
    expect(navigate).not.toHaveBeenCalled();
  });

  it('says the code expired on 410', async () => {
    await answerCode();
    await answerRedeem((req) =>
      req.flush(null, { status: 410, statusText: 'Gone' }),
    );

    expect(status()).toBe('Ce QR code a expiré, demandez-en un nouveau');
  });

  it('says the code expired without redeeming it when its status is expired', async () => {
    await answerCode({ ...PENDING, status: 'expired' });

    expect(status()).toBe('Ce QR code a expiré, demandez-en un nouveau');
  });

  it('says the code is invalid on 404', async () => {
    await settle();
    http
      .expectOne(`${ROOT}/${CODE}`)
      .flush(null, { status: 404, statusText: 'Not Found' });
    await settle();

    expect(status()).toBe('QR code invalide ou service indisponible');
  });
});
