# Fiche web — site Angular

## Questions à couvrir

- Qui arrive sur la page et que doit-il pouvoir faire en premier ?
- Mobile-first : comportement sur petit écran d'abord, puis tablette / desktop.
- SEO / partage : la page doit-elle être indexée, avoir des métadonnées / Open Graph, du SSR ?
- Accessibilité : parcours clavier, focus, contrastes, lecteurs d'écran (AXE + WCAG AA obligatoires).
- Performance : contenu au-dessus de la ligne de flottaison, images (`NgOptimizedImage`), lazy loading des routes.
- États : chargement, vide, erreur, hors ligne.

## Contraintes du workspace

- App : `apps/shell` (Angular zoneless, standalone, OnPush par défaut, SCSS). E2E : `apps/shell-e2e` (Playwright).
- Règles : `docs/ai/angular-best-practices.md`, `docs/ai/ngrx-guidelines.md`.
- Code en libs `libs/<scope>/<type>-<nom>` taggées `type:feature|ui|data-access|util` et `scope:<domaine>|shared`.

## Nx & labels

- Projets : `shell`, `shell-e2e`, libs du scope concerné.
- Labels d'issue : `area: web`, + `scope: shell` ou `scope: <domaine>` existant.
