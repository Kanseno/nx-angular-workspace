import { HttpErrorResponse } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import {
  Api,
  getActiveMerchant,
  listActiveMerchants,
} from '@nx-angular-workspace/api-client-ts';
import type { MerchantTheme } from '@nx-angular-workspace/loyalty-card-util-theme';
import { toMerchantTheme } from './merchant-theme.mapper';

/** Outcome of looking up a merchant: a missing and an inactive merchant are both `not-found`. */
export type MerchantLookup =
  | { readonly status: 'found'; readonly theme: MerchantTheme }
  | { readonly status: 'not-found' }
  | { readonly status: 'unavailable' };

/** Reads active merchants from the public API. Never throws. */
@Service()
export class MerchantApi {
  private readonly api = inject(Api);

  async findActive(id: string): Promise<MerchantLookup> {
    try {
      const dto = await this.api.invoke(getActiveMerchant, { id });
      return { status: 'found', theme: toMerchantTheme(dto) };
    } catch (error: unknown) {
      return error instanceof HttpErrorResponse && error.status === 404
        ? { status: 'not-found' }
        : { status: 'unavailable' };
    }
  }

  /** Active merchants sorted by name, or an empty list when the API cannot answer. */
  async listActive(): Promise<MerchantTheme[]> {
    try {
      const dtos = await this.api.invoke(listActiveMerchants);
      return dtos.map(toMerchantTheme);
    } catch {
      return [];
    }
  }
}
