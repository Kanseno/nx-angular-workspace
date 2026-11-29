import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** `/` — prerendered at build time. */
@Component({
  selector: 'lc-home',
  imports: [RouterLink],
  template: `
    <main class="static-page">
      <h1>Votre carte fidélité</h1>
      <p>
        Scannez le QR code affiché en caisse pour retrouver votre carte et
        suivre vos tampons, sans application à installer.
      </p>
      <footer>
        <a routerLink="/mentions-legales">Mentions légales</a>
      </footer>
    </main>
  `,
})
export class Home {}
