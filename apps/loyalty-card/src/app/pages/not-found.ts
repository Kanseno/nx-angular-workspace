import { Component, inject, RESPONSE_INIT } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'lc-not-found',
  imports: [RouterLink],
  template: `
    <main class="static-page">
      <h1>Page introuvable</h1>
      <p>Cette page n’existe pas.</p>
      <footer>
        <a routerLink="/">Accueil</a>
      </footer>
    </main>
  `,
})
export class NotFound {
  constructor() {
    const responseInit = inject(RESPONSE_INIT, { optional: true });
    if (responseInit) {
      responseInit.status = 404;
    }
  }
}
