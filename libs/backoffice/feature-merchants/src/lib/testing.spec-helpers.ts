import { HttpErrorResponse } from '@angular/common/http';
import { Provider } from '@angular/core';
import {
  Api,
  listMerchants,
  MerchantDto,
} from '@nx-angular-workspace/api-client-ts';
import { MerchantsStore } from '@nx-angular-workspace/backoffice-data-access-merchants';

export function merchantDto(overrides: Partial<MerchantDto> = {}): MerchantDto {
  return {
    id: 'lumiere',
    name: 'Café Lumière',
    template: 'premium',
    active: true,
    logoUrl: null,
    rewardName: 'Un café filtre offert',
    stampsRequired: 8,
    colors: {
      background: '#0d1b28',
      surface: '#16293b',
      onSurface: '#f2f5f8',
      primary: '#f2b84b',
      onPrimary: '#1b1307',
      stampEmpty: '#8aa0b5',
    },
    createdAt: '2026-11-29T10:00:00.000Z',
    updatedAt: '2026-11-29T10:00:00.000Z',
    ...overrides,
  };
}

export type Answers = Map<unknown, (params: unknown) => unknown>;

/** A real MerchantsStore over a fake `Api` answering from `answers`. */
export function storeProviders(
  answers: Answers,
  calls: { fn: unknown; params: unknown }[] = [],
): Provider[] {
  return [
    MerchantsStore,
    {
      provide: Api,
      useValue: {
        invoke: async (fn: unknown, params?: unknown) => {
          calls.push({ fn, params });
          const answer = answers.get(fn);
          if (!answer) {
            throw new Error('Unexpected API call');
          }
          const result = answer(params);
          if (result instanceof HttpErrorResponse) {
            throw result;
          }
          return result;
        },
      },
    },
  ];
}

export const listOf = (merchants: MerchantDto[]): Answers =>
  new Map<unknown, (params: unknown) => unknown>([
    [listMerchants, () => merchants],
  ]);
