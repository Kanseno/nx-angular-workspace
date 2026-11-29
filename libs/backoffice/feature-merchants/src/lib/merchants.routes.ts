import { Route } from '@angular/router';
import { MerchantsStore } from '@nx-angular-workspace/backoffice-data-access-merchants';
import { MerchantEditPage } from './merchant-edit-page/merchant-edit-page';
import { MerchantListPage } from './merchant-list-page/merchant-list-page';

/** Lazy-loaded under `restaurants`; the store lives as long as this part of the app. */
export const merchantsRoutes: Route[] = [
  {
    path: '',
    providers: [MerchantsStore],
    children: [
      {
        path: '',
        title: 'Restaurants · Backoffice',
        component: MerchantListPage,
      },
      {
        path: 'nouveau',
        title: 'Ajouter un restaurant · Backoffice',
        component: MerchantEditPage,
      },
      {
        path: ':id',
        title: 'Modifier un restaurant · Backoffice',
        component: MerchantEditPage,
      },
    ],
  },
];
