# Backend NestJS, contrat OpenAPI et clients TS/Dart générés — design

- Date : 2026-11-29
- Issue : [#6 Add NestJS backend with an OpenAPI contract and generated TS/Dart clients](https://github.com/Kanseno/nx-angular-workspace/issues/6)
- Contexte : architecture cible du [design Flutter](./2026-11-29-flutter-nx-design.md), §7
- Statut : proposé

## 1. Intention

Un développeur solo porte tout le produit dans un seul monorepo. Un changement d'API doit tenir en un commit (API +
clients). Il doit aussi faire reconstruire et retester tous les clients via `nx affected`. Le contrat OpenAPI, versionné,
est la **source de vérité unique**, et les clients TypeScript (Angular) et Dart (Flutter) en sont générés.

## 2. Objectifs

- `apps/api` : app NestJS générée avec `@nx/nest`, avec les cibles `serve`, `build`, `lint`, `test` (et `typecheck`
  si inféré) via Nx.
- Un endpoint d'exemple `GET /api/health`, documenté avec `@nestjs/swagger`. Swagger UI est servi en dev sur `/api/docs`.
- Une cible Nx cachée qui émet le contrat **sans démarrer de serveur** dans `libs/api/contract/openapi.json` (committé).
- `libs/api/client-ts` (Angular, `type:data-access`) et `libs/api/client-dart` (package Dart) sont générés depuis le
  contrat, committés, et apparaissent dans `nx graph` comme dépendants du contrat.
- Modifier un DTO de l'API rend affected `api`, `api-contract`, `api-client-ts`, `api-client-dart`, `shell` et
  `mobile`.
- `shell` et `mobile` appellent `GET /api/health` via leur client respectif (preuve de bout en bout).
- Tags `platform:node|web|dart` et règles de module boundaries qui interdisent les imports web ↔ node.
- CI : lint, test et build de l'API. La CI échoue si le contrat ou un client committé est périmé.
- Le README documente comment modifier l'API et régénérer les clients.

## 3. Non-objectifs

BDD/ORM, auth, déploiement, CORS de production, renommage `shell` → `backoffice`, site `website`, publication
des clients (npm/pub), versionnage sémantique du contrat. Les libs `api/feature-*` ne sont pas créées : le module
health reste dans `apps/api`.

**Anti-objectifs** (échecs même si « ça marche ») :

- un contrat qui dépend de l'ordre d'exécution ou de l'heure, ce qui le rendrait non déterministe et la CI instable ;
- du code généré édité à la main ;
- un cache Nx qui rejoue un contrat ou un client périmé parce que ses inputs sont incomplets ;
- une API qui casse la configuration TypeScript d'Angular, puisque Nest a besoin des décorateurs legacy ;
- ralentir ou casser la CI existante.

## 4. Approches considérées (générateurs de clients)

|                                                                                | TS                                    | Dart                                                           | Verdict                                                                                                                                     |
| ------------------------------------------------------------------------------ | ------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| **A. `ng-openapi-gen` + `openapi-generator` (`dart`)**                         | services `HttpClient` idiomatiques    | client `http`, sans `build_runner`                             | **Retenu (choix du 2026-11-29)** : code TS idiomatique Angular, client Dart lisible sans étape de codegen supplémentaire. Java requis pour Dart (déjà en CI, Java 11+ en local). |
| B. `orval` + `swagger_parser`                                                  | client Angular                        | retrofit + freezed, `build_runner`                             | Écarté : pas de Java, mais ajoute une chaîne `build_runner` et des dépendances lourdes côté Dart.                                           |
| C. `openapi-generator` pour les deux (`typescript-angular` + `dart-dio`)       | style NgModule/`@Injectable` daté     | built_value + `build_runner`                                   | Écarté : un seul outil, mais TS non idiomatique Angular 22 et codegen Dart en deux temps.                                                    |

Les clients générés sont **committés** : la CI vérifie qu'ils sont à jour, et `mobile` se construit sans Java.

## 5. Design

### 5.1 Projets, tags et graphe

| Projet (nom Nx)   | Racine                 | Tags                                                | Dépend de                                     |
| ----------------- | ---------------------- | --------------------------------------------------- | --------------------------------------------- |
| `api`             | `apps/api`             | `scope:api`, `type:app`, `platform:node`            | —                                             |
| `api-contract`    | `libs/api/contract`    | `scope:api`, `type:util`, `platform:shared`         | `api` (implicite)                             |
| `api-client-ts`   | `libs/api/client-ts`   | `scope:api`, `type:data-access`, `platform:web`     | `api-contract` (implicite)                    |
| `api-client-dart` | `libs/api/client-dart` | `scope:api`, `type:data-access`, `platform:dart`    | `api-contract` (implicite)                    |
| `shell`           | `apps/shell`           | + `platform:web`                                    | `api-client-ts` (import TS)                   |
| `mobile`          | `apps/mobile`          | `platform:dart` (déjà)                              | `api-client-dart` (`path:` dans le pubspec)   |

Chaîne affected : un DTO dans `apps/api` → `api` → `api-contract` → `api-client-ts` → `shell`, et
`api-contract` → `api-client-dart` → `mobile`. Les dépendances implicites sont posées dans les `project.json` : le
contrat ne contient pas de code importable, et la dépendance Dart → JSON n'est pas détectable autrement.

`api-contract` est un projet Nx minimal (`project.json` + `openapi.json` + `README.md`) sans code. `platform:shared`
signifie « neutre », importable par toutes les plateformes.

### 5.2 `apps/api` (NestJS)

- Généré avec `@nx/nest:application` (`--directory apps/api --name api`). On garde le bundler et le runner de tests
  proposés par défaut par le générateur, et on ajoute les tags.
- Décorateurs legacy (`experimentalDecorators`, `emitDecoratorMetadata`) activés **uniquement** dans les tsconfig
  de `apps/api`. `tsconfig.base.json` n'est pas modifié pour Angular.
- `main.ts` : préfixe global `api`, `ValidationPipe` global, Swagger UI sur `/api/docs`, port `PORT` (défaut 3000).
- Module `health` : `HealthController` `GET /api/health` → `HealthDto { status: 'ok'; uptime: number }`, décoré avec
  `@ApiProperty` et `@ApiOkResponse`, avec un `operationId` explicite (`getHealth`) pour des noms de méthodes clients stables.
  Pas de plugin CLI Swagger : les décorateurs sont explicites.
- Une fonction pure `buildOpenApiDocument(app)` partagée entre `main.ts` et l'émetteur garantit un seul endroit pour
  la config Swagger (titre, version `1.0.0`, préfixe).

### 5.3 Émission du contrat (cible `api:openapi`)

- Le script `apps/api/src/openapi.ts` crée l'app Nest **sans `listen()`** (`NestFactory.create(AppModule, { preview: true, logger: false })`
  ou équivalent), construit le document, puis écrit `libs/api/contract/openapi.json`. Le JSON est indenté (2 espaces),
  les clés sont triées récursivement et le fichier se termine par un saut de ligne, pour un diff stable et le formatage Prettier.
- Cible `openapi` sur `api` : `cache: true`, `inputs: ["production", "^production"]`,
  `outputs: ["{workspaceRoot}/libs/api/contract/openapi.json"]`. Le mécanisme d'exécution (point d'entrée de build
  supplémentaire ou exécution TS avec métadonnées de décorateurs) est laissé au builder, à deux conditions :
  métadonnées de décorateurs correctes et commande identique en local et en CI.

### 5.4 `libs/api/client-ts`

- Lib créée avec `@nx/angular:library` (Vitest, sans composant). Code généré dans `src/lib/generated/` par
  `ng-openapi-gen` (version figée en devDependency), avec la config `libs/api/client-ts/ng-openapi-gen.json`
  (`input` → `../contract/openapi.json`).
- Cible `generate` : `ng-openapi-gen` puis `prettier --write` sur le dossier généré. Cachée,
  `inputs: ["{workspaceRoot}/libs/api/contract/openapi.json", "{projectRoot}/ng-openapi-gen.json"]`,
  `outputs: ["{projectRoot}/src/lib/generated"]`.
- `src/index.ts` réexporte le code généré et expose `provideApiClient({ rootUrl })`. Ce provider fournit la
  configuration racine attendue par le code généré.
- ESLint ignore `src/lib/generated/**`. Le code généré est quand même typecheck et build par Nx.
- Alias TS `@nx-angular-workspace/api-client-ts` (ou celui produit par le générateur) dans `tsconfig.base.json`.

### 5.5 `libs/api/client-dart`

- Package Dart pur (`name: api_client`). Code généré par `openapi-generator` via `@openapitools/openapi-generator-cli`
  (devDependency npm, version du JAR figée dans `openapitools.json`), avec le générateur `dart`.
- Cible `generate` (dans le `project.json`, fusionnée avec les cibles inférées par `tools/nx-flutter`) : génération,
  puis nettoyage des fichiers non souhaités (docs, `.travis.yml`, `git_push.sh`, etc., via
  `.openapi-generator-ignore`), puis `dart format`. Cachée, avec les mêmes `inputs` que la cible TS sur le contrat.
- Les cibles inférées `lint` (`flutter analyze`), `format` et `test` s'appliquent. Si le code généré produit des
  avertissements d'analyse, on les exclut via `analysis_options.yaml`, sans éditer le code généré.
- `apps/mobile/pubspec.yaml` : `api_client: { path: ../../libs/api/client-dart }`. Le plugin crée la dépendance Nx.

### 5.6 Consommation

- **shell** : `provideHttpClient(withFetch())` et `provideApiClient({ rootUrl: '' })` dans `app.config.ts`. Un petit
  composant affiche l'état de l'API (« API : ok » / « API indisponible ») en appelant le service généré via une resource
  Angular. Il est accessible (région `aria-live="polite"`). `serve` utilise un `proxy.conf.json` `/api` →
  `http://localhost:3000`. Le test unitaire utilise `HttpTestingController`. Le e2e existant n'est pas modifié.
- **mobile** : un widget affiche l'état de l'API via `api_client`. L'URL de base vient de
  `--dart-define=API_URL=...`. Par défaut : `http://10.0.2.2:3000` sur Android et `http://localhost:3000` ailleurs.
  Test widget avec un client mocké (`package:http/testing.dart`). Android : permission `INTERNET` déjà présente en
  debug ; cleartext autorisé **en debug uniquement**.

### 5.7 Module boundaries (`eslint.config.mjs`)

- `platform:web` → `platform:web`, `platform:shared` ; `platform:node` → `platform:node`, `platform:shared`.
  Un import Nest depuis Angular, ou l'inverse, est donc une erreur de lint.
- `scope:shell` peut dépendre de `scope:api` (pour `api-client-ts`). Le cloisonnement par plateforme empêche
  d'importer l'API Nest elle-même. Ajout de `scope:api` → `scope:api`, `scope:shared`.
- `platform:dart` reste hors de portée d'ESLint et documente le graphe.
- Un test (ou une vérification manuelle documentée dans le plan) prouve qu'un import interdit échoue au lint.

### 5.8 CI

- La job `ci` (nom inchangé, check requis) exécute déjà `nx affected -t lint format typecheck test build e2e`, ce qui
  couvre `api` et les clients.
- Nouvelle étape avant `nx affected` : `npx nx run-many -t openapi generate`, puis `git diff --exit-code -- libs/api`
  (avec `git status --porcelain` pour les fichiers non suivis). Un message explicite indique la commande de
  régénération. Elle tourne à chaque fois, car le cache Nx la rend peu coûteuse.
- Java 17 est déjà installé dans la job `ci`. `nx format:check` couvre `openapi.json` et le TS généré. Le Dart
  généré est exclu de Prettier comme `apps/mobile/`.

### 5.9 Documentation

Section README « API & contrat » :
- lancer `nx serve api` et `nx serve shell` ;
- workflow « modifier un DTO → `npx nx run-many -t openapi generate` → committer API + contrat + clients » ;
- pourquoi les clients sont committés ;
- ce qu'il faut installer (Java 11+).

## 6. Laissé au builder

- Mécanisme exact d'exécution de l'émetteur OpenAPI (§5.3), dans les contraintes posées.
- Options précises de `ng-openapi-gen` et d'`openapi-generator` (noms de classes, `pubName`, etc.).
- Versions exactes, choisies parmi les dernières stables compatibles (Nest 12, `@nestjs/swagger` 12, `ng-openapi-gen` 1.x,
  openapi-generator 7.x).
- Structure des fichiers du module health, du composant shell et du widget mobile.
