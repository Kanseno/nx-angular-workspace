import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import {
  Api,
  createMerchant,
  deleteMerchant,
  deleteMerchantLogo,
  listMerchants,
  MerchantDto,
  updateMerchant,
  uploadMerchantLogo,
} from '@nx-angular-workspace/api-client-ts';
import type { MerchantFormValue } from '@nx-angular-workspace/backoffice-util-merchants';
import { MerchantsStore } from './merchants.store';

function merchant(overrides: Partial<MerchantDto> = {}): MerchantDto {
  return {
    id: 'fournil',
    name: 'Le Fournil d’Élise',
    template: 'artisanale',
    active: true,
    logoUrl: null,
    rewardName: 'Une viennoiserie offerte',
    stampsRequired: 10,
    colors: {
      background: '#f6ede1',
      surface: '#fffaf3',
      onSurface: '#3b2414',
      primary: '#9a3f12',
      onPrimary: '#ffffff',
      stampEmpty: '#8a7563',
    },
    createdAt: '2026-11-29T10:00:00.000Z',
    updatedAt: '2026-11-29T10:00:00.000Z',
    ...overrides,
  };
}

const FOURNIL = merchant();
const LUMIERE = merchant({
  id: 'lumiere',
  name: 'Café Lumière',
  template: 'premium',
});

const serverError = new HttpErrorResponse({ status: 500 });
const unreachable = new HttpErrorResponse({ status: 0 });

type Invoke = (fn: unknown, params?: unknown) => Promise<unknown>;

describe('MerchantsStore', () => {
  let invoke: ReturnType<typeof vi.fn<Invoke>>;
  /** Answers per API function; a function receives the call's params. */
  let answers: Map<unknown, (params: unknown) => unknown>;

  function setup(): InstanceType<typeof MerchantsStore> {
    TestBed.configureTestingModule({
      providers: [MerchantsStore, { provide: Api, useValue: { invoke } }],
    });
    return TestBed.inject(MerchantsStore);
  }

  async function loaded(): Promise<InstanceType<typeof MerchantsStore>> {
    const store = setup();
    await vi.waitFor(() => expect(store.status()).toBe('loaded'));
    return store;
  }

  const calls = (fn: unknown): unknown[] =>
    invoke.mock.calls.filter(([called]) => called === fn).map(([, p]) => p);

  beforeEach(() => {
    answers = new Map<unknown, (params: unknown) => unknown>([
      [listMerchants, () => [LUMIERE, FOURNIL]],
    ]);
    invoke = vi.fn<Invoke>(async (fn, params) => {
      const answer = answers.get(fn);
      if (!answer) {
        throw new Error('Unexpected API call');
      }
      const result = answer(params);
      if (result instanceof Error || result instanceof HttpErrorResponse) {
        throw result;
      }
      return result;
    });
  });

  it('loads the merchants on init, sorted by name', async () => {
    const store = await loaded();

    expect(store.merchants().map((m) => m.id)).toEqual(['lumiere', 'fournil']);
  });

  it('reports a load error', async () => {
    answers.set(listMerchants, () => unreachable);
    const store = setup();

    await vi.waitFor(() =>
      expect(store.status()).toEqual({
        error: 'API injoignable — lancez `npx nx serve api`.',
      }),
    );
  });

  describe('setActive', () => {
    it('switches at once and keeps the server answer', async () => {
      const store = await loaded();
      let resolve!: (dto: MerchantDto) => void;
      answers.set(
        updateMerchant,
        () => new Promise<MerchantDto>((r) => (resolve = r)),
      );

      const pending = store.setActive('fournil', false);

      expect(store.entityMap()['fournil'].active).toBe(false);
      expect(store.isPending('fournil')).toBe(true);
      resolve(merchant({ active: false }));
      await pending;
      expect(store.isPending('fournil')).toBe(false);
      expect(calls(updateMerchant)).toEqual([
        { id: 'fournil', body: { active: false } },
      ]);
    });

    it('restores the previous value and reports the error on failure', async () => {
      const store = await loaded();
      answers.set(updateMerchant, () => serverError);

      await store.setActive('fournil', false);

      expect(store.entityMap()['fournil'].active).toBe(true);
      expect(store.lastError()).toContain('Le Fournil d’Élise');
      expect(store.isPending('fournil')).toBe(false);
    });
  });

  describe('create', () => {
    const value: MerchantFormValue = {
      name: 'Chez Margot',
      template: 'artisanale',
      active: false,
      logo: null,
    };
    const created = merchant({
      id: 'chez-margot',
      name: 'Chez Margot',
      active: false,
    });

    it('creates the merchant then uploads its logo', async () => {
      const store = await loaded();
      const file = new File(['png'], 'logo.png', { type: 'image/png' });
      const withLogo = {
        ...created,
        logoUrl: '/api/merchant-logos/chez-margot-a1b2c3.png',
      };
      answers.set(createMerchant, () => created);
      answers.set(uploadMerchantLogo, () => withLogo);

      const result = await store.create({ ...value, logo: file });

      expect(calls(createMerchant)).toEqual([
        { body: { name: 'Chez Margot', template: 'artisanale' } },
      ]);
      expect(calls(uploadMerchantLogo)).toEqual([
        { id: 'chez-margot', body: { file } },
      ]);
      expect(result).toEqual(withLogo);
      expect(store.entityMap()['chez-margot']).toEqual(withLogo);
    });

    it('does not upload anything without a logo', async () => {
      const store = await loaded();
      answers.set(createMerchant, () => created);

      await store.create(value);

      expect(calls(uploadMerchantLogo)).toEqual([]);
    });

    it('keeps the merchant when only the logo fails', async () => {
      const store = await loaded();
      answers.set(createMerchant, () => created);
      answers.set(
        uploadMerchantLogo,
        () => new HttpErrorResponse({ status: 415 }),
      );

      const result = await store.create({
        ...value,
        logo: new File(['x'], 'logo.png', { type: 'image/png' }),
      });

      expect(result).toEqual(created);
      expect(store.entityMap()['chez-margot']).toBeDefined();
      expect(store.lastError()).toMatch(/Restaurant créé.*PNG, JPEG ou WebP/);
    });

    it('rejects with a French message when creation fails', async () => {
      const store = await loaded();
      answers.set(createMerchant, () => new HttpErrorResponse({ status: 400 }));

      await expect(store.create(value)).rejects.toThrow(/Données refusées/);
      expect(store.lastError()).toMatch(/Données refusées/);
    });
  });

  describe('save', () => {
    const value: MerchantFormValue = {
      name: 'Le Fournil',
      template: 'premium',
      active: true,
      logo: 'remove',
    };

    it("updates the fields then removes the logo with 'remove'", async () => {
      const store = await loaded();
      answers.set(updateMerchant, () => merchant({ name: 'Le Fournil' }));
      answers.set(deleteMerchantLogo, () =>
        merchant({ name: 'Le Fournil', logoUrl: null }),
      );

      await store.save('fournil', value);

      expect(calls(updateMerchant)).toEqual([
        {
          id: 'fournil',
          body: { name: 'Le Fournil', template: 'premium', active: true },
        },
      ]);
      expect(calls(deleteMerchantLogo)).toEqual([{ id: 'fournil' }]);
      expect(store.entityMap()['fournil'].name).toBe('Le Fournil');
    });

    it("leaves the logo alone with 'keep'", async () => {
      const store = await loaded();
      answers.set(updateMerchant, () => merchant());

      await store.save('fournil', { ...value, logo: 'keep' });

      expect(calls(deleteMerchantLogo)).toEqual([]);
      expect(calls(uploadMerchantLogo)).toEqual([]);
    });

    it('rejects and reports the error', async () => {
      const store = await loaded();
      answers.set(updateMerchant, () => serverError);

      await expect(store.save('fournil', value)).rejects.toThrow(/500/);
      expect(store.isPending('fournil')).toBe(false);
    });
  });

  describe('remove', () => {
    it('deletes the merchant', async () => {
      const store = await loaded();
      answers.set(deleteMerchant, () => undefined);

      await store.remove('lumiere');

      expect(store.merchants().map((m) => m.id)).toEqual(['fournil']);
    });

    it('keeps it and reports the error on failure', async () => {
      const store = await loaded();
      answers.set(deleteMerchant, () => serverError);

      await store.remove('lumiere');

      expect(store.entityMap()['lumiere']).toBeDefined();
      expect(store.lastError()).toMatch(/500/);
    });
  });
});
