import { Component, inject, resource } from '@angular/core';
import { Api, getHealth } from '@nx-angular-workspace/api-client-ts';

/** Shows whether the backend answers, through the client generated from the OpenAPI contract. */
@Component({
  selector: 'app-api-status',
  templateUrl: './api-status.html',
  styleUrl: './api-status.scss',
  host: { role: 'status' },
})
export class ApiStatus {
  private readonly api = inject(Api);

  protected readonly health = resource({
    loader: () => this.api.invoke(getHealth),
  });
}
