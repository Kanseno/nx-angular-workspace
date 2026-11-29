# nx-angular-workspace

Monorepo Nx 24.1 · Angular 22.3 (standalone, zoneless, OnPush par défaut) · NgRx 22 · Node 26 LTS · npm 11.

## Stack & commandes

- App : `apps/shell` (esbuild, SCSS, routing) — e2e : `apps/shell-e2e` (Playwright).
- App mobile : `apps/mobile` (Flutter iOS + Android, SDK figé dans `.fvmrc`, via FVM). Cibles inférées par le plugin local `tools/nx-flutter` : `lint` (`flutter analyze`), `format`, `test`, `build` (APK), `build-ios`, `run`. Voir la section Flutter du README.
- API : `apps/api` (NestJS, `@nx/nest`). Contrat OpenAPI committé dans `libs/api/contract`, clients générés et committés `libs/api/client-ts` (Angular) et `libs/api/client-dart` (Dart). Après un changement d'API : `npx nx run-many -t openapi generate` puis committer. Voir la section API du README.
- Tests unitaires : Vitest via le builder officiel Angular (`@angular/build:unit-test`).
- `npm start` · `npm run build` · `npm test` · `npm run lint` · `npm run e2e` · `npm run affected`.
- Toujours passer par Nx (`npx nx <target> <project>`, `npx nx affected -t ...`).

## Guidelines à respecter (obligatoires)

- Angular — règles officielles : @docs/ai/angular-best-practices.md
- Angular — guide complet officiel (persona, exemples, style guide) : @docs/ai/angular-guidelines.md
- NgRx (SignalStore, Events, Store, Effects) : @docs/ai/ngrx-guidelines.md
- Style guide Angular : https://angular.dev/style-guide — index LLM : https://angular.dev/llms.txt

Précisions propres au workspace :

- Les styles sont en **SCSS** (`.scss`), pas en `.css`.
- Application **zoneless** : ne jamais importer `zone.js` ni utiliser `NgZone`.
- Pas d'`any` (utiliser `unknown`), TypeScript strict activé.

## Architecture Nx (libs & tags)

Organiser le code en libs sous `libs/<scope>/<type>-<nom>` générées avec `@nx/angular:library`, toujours taggées :

- `type:feature` — composants conteneurs, routes lazy, injectent les stores.
- `type:ui` — composants de présentation purs (`input()`/`output()`), sans store ni service.
- `type:data-access` — services HTTP, SignalStores, état NgRx.
- `type:util` — fonctions pures, modèles, helpers.
- `scope:<domaine>` (ex. `scope:shell`) ou `scope:shared`.
- `platform:web` (Angular/navigateur), `platform:node` (Nest, outillage Node), `platform:shared` (neutre, ex. le contrat
  OpenAPI) ou `platform:dart` (Flutter). **Obligatoire** pour toute lib consommée par `shell` (`platform:web`) ou par
  `api` (`platform:node`) : web et node ne s'importent jamais l'un l'autre.
  Les contraintes sont appliquées par `@nx/enforce-module-boundaries` dans `eslint.config.mjs` (app → feature → ui/data-access → util,
  et cloisonnement web ↔ node).

## Outillage IA (Claude Code uniquement)

Le dépôt est configuré pour **Claude Code** (ADE : Orca), et seulement lui : pas de config Cursor, Codex, Gemini, OpenCode ni Copilot.

- `CLAUDE.md` : instructions du projet (pas d'`AGENTS.md`).
- `.claude/skills/` : skills du projet (`design`, `execute`).
- `.claude/settings.json` : active le plugin **Nx** (`nx@nx-claude-plugins`), qui fournit le serveur `nx-mcp`, les skills
  Nx (`nx-workspace`, `nx-generate`, `nx-run-tasks`, `monitor-ci`, ...) et le sous-agent CI. Accepter son installation à
  l'ouverture du dépôt, ou `/plugin install nx@nx-claude-plugins`.
- `.mcp.json` : serveurs MCP du projet (`angular-cli`, `context7`). Ne pas y redéclarer `nx-mcp` (doublon avec le plugin).
- Mettre à jour la config Nx : `npx nx configure-ai-agents --agents claude` (jamais d'autres agents).

### Serveurs MCP

- **nx-mcp** (plugin Nx) : Nx Cloud, suivi de CI, docs Nx. L'exploration du workspace passe par les skills Nx.
- **angular-cli** (`.mcp.json`) : best practices, recherche dans angular.dev, exemples, migrations zoneless/OnPush.
- **context7** (`.mcp.json`, serveur distant `https://mcp.context7.com/mcp`) :
  documentation à jour des librairies (Angular, Nx, NgRx, Playwright, RxJS, Vitest, ...) via `resolve-library-id` puis `query-docs`.
  L'utiliser avant d'écrire du code sur une API dont on n'est pas sûr, pour une migration de version ou une option de config,
  plutôt que de se fier aux données d'entraînement. Fonctionne sans clé (quota limité) ; pour une clé, la définir dans sa
  config MCP **utilisateur** (jamais dans le dépôt) ou via la variable d'environnement `CONTEXT7_API_KEY`.
- **playwright** (utilisateur) : piloter un navigateur pour vérifier l'app en vrai.

## Workflow

- Conception (nouvelle feature, changement) → skill `design` (`/design`) : brainstorming adapté, plan, création de
  l'issue via le bot.
- Exécution depuis une issue, dans un workspace Orca → skill `execute` (`/execute`) : part de `main` à jour, puis ouvre la PR.
- Désactivés : TDD, revue de code entre tâches, sous-agent par tâche, worktrees (gérés par Orca).
- Conservé : avant de déclarer une tâche terminée, `npx nx affected -t lint test build` doit passer.

<!-- nx configuration start-->
<!-- Leave the start & end comments to automatically receive updates. -->

## General Guidelines for working with Nx

- For navigating/exploring the workspace, invoke the `nx-workspace` skill first - it has patterns for querying projects, targets, and dependencies
- When running tasks (for example build, lint, test, e2e, etc.), always prefer running the task through `nx` (i.e. `nx run`, `nx run-many`, `nx affected`) instead of using the underlying tooling directly
- Prefix nx commands with the workspace's package manager (e.g., `pnpm nx build`, `npm exec nx test`) - avoids using globally installed CLI
- You have access to the Nx MCP server and its tools, use them to help the user
- For Nx plugin best practices, check `node_modules/@nx/<plugin>/PLUGIN.md`. Not all plugins have this file - proceed without it if unavailable.
- NEVER guess CLI flags - always check nx_docs or `--help` first when unsure

## Scaffolding & Generators

- For scaffolding tasks (creating apps, libs, project structure, setup), ALWAYS invoke the `nx-generate` skill FIRST before exploring or calling MCP tools

## When to use nx_docs

- USE for: advanced config options, unfamiliar flags, migration guides, plugin configuration, edge cases
- DON'T USE for: basic generator syntax (`nx g @nx/react:app`), standard commands, things you already know
- The `nx-generate` skill handles generator discovery internally - don't call nx_docs just to look up generator syntax

<!-- nx configuration end-->
