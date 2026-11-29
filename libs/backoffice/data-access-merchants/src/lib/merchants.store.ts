import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withState,
} from '@ngrx/signals';
import {
  removeEntity,
  setAllEntities,
  setEntity,
  updateEntity,
  withEntities,
} from '@ngrx/signals/entities';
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
import { errorMessage } from './error-message';

export type MerchantsStatus = 'idle' | 'loading' | 'loaded' | { error: string };

export interface MerchantsState {
  status: MerchantsStatus;
  /** Merchants with a write in flight (their controls are disabled). */
  pendingIds: string[];
  /** Last failed write, announced to the user; `null` once dismissed. */
  lastError: string | null;
}

export const initialMerchantsState: MerchantsState = {
  status: 'idle',
  pendingIds: [],
  lastError: null,
};

const collator = new Intl.Collator('fr');

/** Back-office merchants. Provided by the `restaurants` route, loaded on init. */
export const MerchantsStore = signalStore(
  withState<MerchantsState>(initialMerchantsState),
  withEntities<MerchantDto>(),
  withComputed(({ entities }) => ({
    /** Sorted by name, like the API. */
    merchants: computed(() =>
      [...entities()].sort((a, b) => collator.compare(a.name, b.name)),
    ),
  })),
  withMethods((store, api = inject(Api)) => {
    const setPending = (id: string, pending: boolean): void =>
      patchState(store, ({ pendingIds }) => ({
        pendingIds: pending
          ? [...pendingIds, id]
          : pendingIds.filter((pendingId) => pendingId !== id),
      }));

    const fail = (error: unknown, prefix = ''): string => {
      const message = `${prefix}${errorMessage(error)}`;
      patchState(store, { lastError: message });
      return message;
    };

    const applyLogo = async (
      id: string,
      logo: MerchantFormValue['logo'],
    ): Promise<MerchantDto | null> => {
      if (logo instanceof File) {
        return api.invoke(uploadMerchantLogo, { id, body: { file: logo } });
      }
      if (logo === 'remove') {
        return api.invoke(deleteMerchantLogo, { id });
      }
      return null;
    };

    return {
      isPending(id: string): boolean {
        return store.pendingIds().includes(id);
      },

      clearError(): void {
        patchState(store, { lastError: null });
      },

      async load(): Promise<void> {
        patchState(store, { status: 'loading' });
        try {
          const merchants = await api.invoke(listMerchants);
          patchState(store, setAllEntities(merchants), { status: 'loaded' });
        } catch (error: unknown) {
          patchState(store, { status: { error: errorMessage(error) } });
        }
      },

      /**
       * Creates the merchant, then uploads its logo. Rejects when the merchant cannot be created;
       * a failed logo upload keeps the merchant and only sets `lastError`.
       */
      async create(input: MerchantFormValue): Promise<MerchantDto> {
        patchState(store, { lastError: null });
        let created: MerchantDto;
        try {
          created = await api.invoke(createMerchant, {
            body: { name: input.name, template: input.template },
          });
        } catch (error: unknown) {
          throw new Error(fail(error), { cause: error });
        }
        patchState(store, setEntity(created));
        try {
          const withLogo = await applyLogo(created.id, input.logo);
          if (withLogo) {
            patchState(store, setEntity(withLogo));
            return withLogo;
          }
        } catch (error: unknown) {
          fail(error, 'Restaurant créé, mais le logo n’a pas été enregistré. ');
        }
        return created;
      },

      /** Saves name, template, active flag and logo. Rejects with a user-facing message. */
      async save(id: string, input: MerchantFormValue): Promise<void> {
        patchState(store, { lastError: null });
        setPending(id, true);
        try {
          const updated = await api.invoke(updateMerchant, {
            id,
            body: {
              name: input.name,
              template: input.template,
              active: input.active,
            },
          });
          patchState(store, setEntity(updated));
          const withLogo = await applyLogo(id, input.logo);
          if (withLogo) {
            patchState(store, setEntity(withLogo));
          }
        } catch (error: unknown) {
          throw new Error(fail(error), { cause: error });
        } finally {
          setPending(id, false);
        }
      },

      /** Optimistic: the switch moves at once and moves back if the API refuses. */
      async setActive(id: string, active: boolean): Promise<void> {
        const previous = store.entityMap()[id];
        if (!previous || store.pendingIds().includes(id)) {
          return;
        }
        patchState(store, updateEntity({ id, changes: { active } }), {
          lastError: null,
        });
        setPending(id, true);
        try {
          patchState(
            store,
            setEntity(
              await api.invoke(updateMerchant, { id, body: { active } }),
            ),
          );
        } catch (error: unknown) {
          patchState(
            store,
            updateEntity({ id, changes: { active: previous.active } }),
          );
          fail(error, `« ${previous.name} » n’a pas pu être modifié. `);
        } finally {
          setPending(id, false);
        }
      },

      async remove(id: string): Promise<void> {
        patchState(store, { lastError: null });
        setPending(id, true);
        try {
          await api.invoke(deleteMerchant, { id });
          patchState(store, removeEntity(id));
        } catch (error: unknown) {
          fail(error);
        } finally {
          setPending(id, false);
        }
      },
    };
  }),
  withHooks({
    onInit(store) {
      void store.load();
    },
  }),
);
