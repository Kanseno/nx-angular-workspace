import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** `/mentions-legales` — prerendered at build time. Content to be provided. */
@Component({
  selector: 'lc-legal',
  imports: [RouterLink],
  template: `
    <main class="static-page">
      <h1>Mentions légales</h1>
      <p>Les mentions légales du service seront publiées ici.</p>
      <footer>
        <a routerLink="/">Accueil</a>
      </footer>
    </main>
  `,
})
export class Legal {}
