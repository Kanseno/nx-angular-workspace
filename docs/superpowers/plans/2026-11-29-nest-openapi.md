# Backend NestJS + contrat OpenAPI + clients générés — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** ajouter `apps/api` (NestJS). Son contrat OpenAPI est committé dans `libs/api/contract`, et deux clients
générés et committés (`libs/api/client-ts`, `libs/api/client-dart`) sont consommés par `shell` et `mobile`.

**Architecture :** `api` est bundlé par webpack avec un second point d'entrée `openapi.js`. Ce point d'entrée écrit le
contrat sans `listen()`. Les cibles `generate` des clients lisent ce fichier. Des dépendances implicites Nx relient
`api → api-contract → clients`, et `path:`/imports relient les clients aux apps. La CI régénère tout puis vérifie
`git diff`.

**Tech Stack :** Nx 24.1, `@nx/nest` 24.1, NestJS 12, `@nestjs/swagger` 12, Vitest + `unplugin-swc` (métadonnées de
décorateurs), `ng-openapi-gen` 1.x, `@openapitools/openapi-generator-cli` (générateur `dart`), Angular 22, Flutter 3.50.1.

**Spec :** `docs/superpowers/specs/2026-11-29-nest-openapi-design.md`

## Global Constraints

- Noms Nx : `api`, `api-contract`, `api-client-ts`, `api-client-dart`. Tags exacts du §5.1 du spec.
- `tsconfig.base.json` : aucun changement de `experimentalDecorators` ni de `emitDecoratorMetadata`. Ces options sont
  activées seulement dans `apps/api/tsconfig*.json`.
- Endpoint : `GET /api/health` → `{ status: 'ok', uptime: number }`, `operationId: 'getHealth'`, tag `health`.
- Contrat : `libs/api/contract/openapi.json`, version `1.0.0`, titre `API`, clés triées récursivement, indentation de
  2 espaces, saut de ligne final.
- Le code généré n'est jamais édité à la main. Il est committé.
- Le nom de la job CI `ci` est inchangé.
- Pas d'`any`, pas de `zone.js`/`NgZone`, SCSS, OnPush implicite (pas de `changeDetection`), pas de `standalone: true`.
- Fin de tâche : `npx nx affected -t lint test build` doit passer.

## Review Focus

1. **API éteinte** : `shell` affiche « API indisponible » et `mobile` affiche « API indisponible », sans exception non
   gérée. Couvert par des tests aux tâches 6 et 7.
2. **Contrat non déterministe** : deux exécutions de `nx run api:openapi --skip-nx-cache` produisent un fichier
   identique. Vérifié à la tâche 2, step 6.
3. **Nouveau fichier généré non suivi par git** : la vérification CI détecte aussi les fichiers _untracked_, pas
   seulement les fichiers modifiés. Vérifié à la tâche 8, step 2.
4. **Formatage** : `nx format:check` passe sur `openapi.json` et sur le TS généré, et `dart format` passe sur le Dart
   généré. Chaque cible `generate`/`openapi` formate sa sortie (tâches 2, 3 et 4).
5. **Graphe affected** : toucher `apps/api/src/app/health/health.dto.ts` rend affected les 6 projets du spec. Vérifié
   à la tâche 8, step 3.

---

### Task 1 : app `api` + endpoint health

**Files :**

- Create (générateur) : `apps/api/**`
- Create : `apps/api/src/app/health/health.dto.ts`, `health.controller.ts`, `health.module.ts`, `health.controller.spec.ts`
- Modify : `apps/api/project.json` (tags), `apps/api/tsconfig.app.json`, `apps/api/tsconfig.spec.json` (décorateurs), `apps/api/vite(st).config.mts` (plugin swc), `package.json`

**Interfaces :**

- Produces : `HealthDto { status: 'ok'; uptime: number }` ; `HealthModule` ; `AppModule` importe `HealthModule`.

- [ ] **Step 1 : installer `@nx/nest@24.1.0` puis générer l'app**
      `npx nx g @nx/nest:application --directory=apps/api --name=api --unitTestRunner=vitest --e2eTestRunner=none --linter=eslint --strict --useProjectJson=true --tags="scope:api,type:app,platform:node"`.
      Ajouter `@nestjs/swagger`, `unplugin-swc` et `class-validator`/`class-transformer` (pairs de swagger/ValidationPipe).
- [ ] **Step 2 : activer les décorateurs legacy** (`experimentalDecorators`, `emitDecoratorMetadata`) dans les
      tsconfig de `apps/api`. Ajouter `swc.vite()` (`unplugin-swc`) au config Vitest de l'app. Supprimer le controller et
      le service d'exemple du générateur.
- [ ] **Step 3 : test qui échoue** `health.controller.spec.ts` : via `Test.createTestingModule({ imports: [HealthModule] })`,
      `controller.getHealth()` retourne `status === 'ok'` et `typeof uptime === 'number' && uptime >= 0`.
- [ ] **Step 4 :** `npx nx test api` → FAIL (module introuvable).
- [ ] **Step 5 : implémenter** `HealthDto` (`@ApiProperty({ enum: ['ok'] })` et `@ApiProperty()`) et
      `HealthController` (`@ApiTags('health')`, `@Controller('health')`, `@Get()`,
      `@ApiOkResponse({ type: HealthDto })`, `@ApiOperation({ operationId: 'getHealth' })`, `getHealth(): HealthDto`
      avec `process.uptime()`).
      `main.ts` : `setGlobalPrefix('api')`, `ValidationPipe` global, `SwaggerModule.setup('api/docs', app, buildOpenApiDocument(app))`
      (la fonction vient de la tâche 2, à brancher à ce moment-là).
- [ ] **Step 6 :** `npx nx run-many -t lint test build -p api` → PASS. `npx nx serve api` puis
      `curl localhost:3000/api/health` → `{"status":"ok",...}`.
- [ ] **Step 7 : commit** `feat(api): add NestJS api app with health endpoint`.

### Task 2 : émission du contrat + projet `api-contract`

**Files :**

- Create : `apps/api/src/openapi/openapi-document.ts`, `apps/api/src/openapi/sort-keys.ts`, `apps/api/src/openapi/openapi-document.spec.ts`, `apps/api/src/openapi.ts`
- Create : `libs/api/contract/project.json`, `libs/api/contract/README.md`, `libs/api/contract/openapi.json` (généré)
- Modify : `apps/api/webpack.config.js` (`additionalEntryPoints`), `apps/api/project.json` (cible `openapi`), `apps/api/src/main.ts`

**Interfaces :**

- Produces : `buildOpenApiDocument(app: INestApplication): OpenAPIObject` ; `sortKeys<T>(value: T): T` ;
  `serializeOpenApi(doc: OpenAPIObject): string` (JSON trié, indenté sur 2 espaces, `\n` final) ; cible
  `api:openapi` ; fichier `libs/api/contract/openapi.json`.

- [ ] **Step 1 : tests qui échouent** dans `openapi-document.spec.ts` :
  - `sortKeys({ b: 1, a: { d: 1, c: [ { z: 1, y: 2 } ] } })` → `Object.keys` donne `['a','b']` et `['c','d']`, et
    l'élément du tableau a les clés `['y','z']`. L'ordre des tableaux est conservé.
  - Avec une app Nest de test (`AppModule`, sans `listen`), `buildOpenApiDocument(app).paths['/api/health'].get.operationId === 'getHealth'`
    et `info.version === '1.0.0'`.
  - `serializeOpenApi(doc)` se termine par `'\n'`, et `serializeOpenApi(doc) === serializeOpenApi(doc)` après
    reconstruction.
- [ ] **Step 2 :** `npx nx test api` → FAIL.
- [ ] **Step 3 : implémenter** les trois fonctions. `buildOpenApiDocument` utilise `DocumentBuilder` (titre `API`,
      version `1.0.0`). Le document doit refléter le préfixe global `api` : l'appelant fait `setGlobalPrefix` avant.
      `src/openapi.ts` : `NestFactory.create(AppModule, { logger: false })`, `setGlobalPrefix('api')`, écriture de
      `serializeOpenApi(...)` dans le chemin passé en `process.argv[2]`, puis `app.close()`. Brancher `main.ts` sur
      `buildOpenApiDocument`.
- [ ] **Step 4 : cible** `openapi` dans `apps/api/project.json` : `dependsOn: ["build"]`, `cache: true`,
      `inputs: ["production", "^production"]`, `outputs: ["{workspaceRoot}/libs/api/contract/openapi.json"]`, commande
      `node dist/apps/api/openapi.js libs/api/contract/openapi.json && prettier --write libs/api/contract/openapi.json`
      (cwd racine). Ajouter `additionalEntryPoints: [{ entryName: 'openapi', entryPath: 'apps/api/src/openapi.ts' }]` au
      `NxAppWebpackPlugin`.
- [ ] **Step 5 : projet `api-contract`** : `project.json` avec `name: "api-contract"`, `projectType: "library"`, tags
      `scope:api`, `type:util`, `platform:shared`, et `implicitDependencies: ["api"]`. README de 5 lignes (« généré par
      `nx run api:openapi`, ne pas éditer »).
- [ ] **Step 6 :** `npx nx run api:openapi --skip-nx-cache` deux fois, puis `shasum` identique entre les deux
      exécutions. Le fichier contient `/api/health` et `HealthDto`. `npx nx format:check` → PASS. `npx nx test api` → PASS.
- [ ] **Step 7 : commit** `feat(api): emit OpenAPI contract into libs/api/contract`.

### Task 3 : client TypeScript `api-client-ts`

**Files :**

- Create (générateur) : `libs/api/client-ts/**`
- Create : `libs/api/client-ts/ng-openapi-gen.json`, `libs/api/client-ts/src/lib/provide-api-client.ts`, `.../provide-api-client.spec.ts`, `src/lib/generated/**` (généré)
- Modify : `libs/api/client-ts/project.json`, `libs/api/client-ts/src/index.ts`, `libs/api/client-ts/eslint.config.mjs`, `tsconfig.base.json` (alias généré), `package.json`

**Interfaces :**

- Consumes : `libs/api/contract/openapi.json`.
- Produces : import `@nx-angular-workspace/api-client-ts` (alias réel noté ici après génération) exportant
  `provideApiClient(config: { rootUrl: string }): EnvironmentProviders`, le service généré pour le tag `health`
  (méthode issue de `getHealth`, retour `Observable<HealthDto>`) et le type `HealthDto`.

- [ ] **Step 1 : générer la lib**
      `npx nx g @nx/angular:library --directory=libs/api/client-ts --name=api-client-ts --unitTestRunner=vitest-angular --skipModule --tags="scope:api,type:data-access,platform:web"`,
      puis supprimer le composant d'exemple. Installer `ng-openapi-gen` (version figée).
- [ ] **Step 2 : cible `generate`** : `ng-openapi-gen -c libs/api/client-ts/ng-openapi-gen.json && prettier --write libs/api/client-ts/src/lib/generated`.
      Config : `input` = contrat, `output` = `src/lib/generated`, `removeStaleFiles: true`. Cible avec `cache: true`,
      inputs `{workspaceRoot}/libs/api/contract/openapi.json` + `{projectRoot}/ng-openapi-gen.json`, outputs
      `{projectRoot}/src/lib/generated`. `implicitDependencies: ["api-contract"]`. ESLint ignore `src/lib/generated/**`.
- [ ] **Step 3 : test qui échoue** `provide-api-client.spec.ts` : avec `provideApiClient({ rootUrl: 'http://x' })`,
      `provideHttpClient()` et `provideHttpClientTesting()`, l'appel du service health émet une requête `GET` vers
      `http://x/api/health`. `flush({ status: 'ok', uptime: 1 })` → la valeur émise vaut `{ status: 'ok', uptime: 1 }`.
- [ ] **Step 4 :** `npx nx run api-client-ts:generate && npx nx test api-client-ts` → FAIL (`provideApiClient` absent).
- [ ] **Step 5 : implémenter** `provideApiClient` (`makeEnvironmentProviders`, fixe `rootUrl` sur la configuration
      générée) et l'exporter avec le code généré depuis `src/index.ts`.
- [ ] **Step 6 :** `npx nx run-many -t lint test build -p api-client-ts` (avec `typecheck` s'il est inféré) et `npx nx format:check` → PASS.
      `npx nx graph --print` montre `api-client-ts → api-contract`.
- [ ] **Step 7 : commit** `feat(api-client-ts): generate Angular client from the contract`.

### Task 4 : client Dart `api-client-dart`

**Files :**

- Create : `libs/api/client-dart/{pubspec.yaml,project.json,analysis_options.yaml,.openapi-generator-ignore,lib/**,test/health_api_test.dart}`, `openapitools.json`
- Modify : `package.json` (`@openapitools/openapi-generator-cli`), `.prettierignore` (`libs/api/client-dart/`), `.gitignore` si besoin

**Interfaces :**

- Consumes : contrat.
- Produces : package Dart `api_client` (`import 'package:api_client/api.dart';`) avec `ApiClient(basePath: ...)`,
  `HealthApi(apiClient).getHealth()` → `Future<HealthDto?>`, et `HealthDto.status`/`uptime` (noms exacts relevés
  après génération et notés ici).

- [ ] **Step 1 : cible `generate`** dans `libs/api/client-dart/project.json` (`name: "api-client-dart"`, tags
      `scope:api`, `type:data-access`, `platform:dart`, `implicitDependencies: ["api-contract"]`) :
      `openapi-generator-cli generate -i libs/api/contract/openapi.json -g dart -o libs/api/client-dart --additional-properties=pubName=api_client,pubLibrary=api_client`,
      puis `tools/nx-flutter/bin/dart format libs/api/client-dart`. Cible avec `cache: true`, inputs contrat +
      `openapitools.json` + `.openapi-generator-ignore`, outputs `{projectRoot}/lib`, `{projectRoot}/pubspec.yaml`.
      `.openapi-generator-ignore` exclut `doc/**`, `test/**`, `.travis.yml`, `git_push.sh`, `README.md`, `.gitignore`,
      `analysis_options.yaml` et `pubspec.yaml`, pour garder ces fichiers sous notre contrôle. Le `pubspec.yaml` est écrit
      à la main (`publish_to: none`, SDK `^3.14.0`, deps `http`, `intl`, `meta`, ou celles exigées par le code généré).
- [ ] **Step 2 :** `npx nx run api-client-dart:generate`. `npx nx show project api-client-dart` liste `generate`
      ainsi que les cibles inférées `lint`, `format`, `test` et `pub-get`.
- [ ] **Step 3 : test qui échoue** `test/health_api_test.dart` : un `MockClient` (`package:http/testing.dart`) qui
      répond `{"status":"ok","uptime":1.5}` à `GET http://x/api/health`. `HealthApi(ApiClient(basePath: 'http://x')..client = mock).getHealth()`
      retourne `status == ok` et `uptime == 1.5`. Ce test est écrit à la main et exclu du générateur.
- [ ] **Step 4 :** `npx nx test api-client-dart` → FAIL avant d'ajouter `http` en dev/dep et le test complet, PASS ensuite.
- [ ] **Step 5 :** `npx nx run-many -t lint format test -p api-client-dart` → PASS. Si `analyze` signale le code
      généré, ajouter des exclusions dans `analysis_options.yaml` sans éditer `lib/`.
- [ ] **Step 6 : commit** `feat(api-client-dart): generate Dart client from the contract`.

### Task 5 : règles de module boundaries

**Files :** Modify `eslint.config.mjs`, `apps/shell/project.json` (+ `platform:web`), `apps/shell-e2e/project.json` (+ `platform:web` si besoin du lint).

- [ ] **Step 1 :** ajouter les contraintes : `platform:web` → `['platform:web','platform:shared']`,
      `platform:node` → `['platform:node','platform:shared']`, `scope:shell` → `[...,'scope:api']`,
      `scope:api` → `['scope:api','scope:shared']`. Vérifier que `nx-flutter` (`platform:node`, `scope:tooling`)
      n'importe rien de bloqué.
- [ ] **Step 2 : preuve** : ajouter temporairement dans `apps/shell/src/app/app.ts` un import de l'app api
      (chemin relatif) et un import Angular dans `apps/api/src/main.ts`, puis lancer `npx nx run-many -t lint -p shell api`.
      Résultat attendu : erreur `@nx/enforce-module-boundaries` sur les deux. Retirer les imports, relancer → PASS.
- [ ] **Step 3 : commit** `chore(lint): forbid web <-> node imports with platform tags`.

### Task 6 : `shell` consomme `api-client-ts`

**Files :** Create `apps/shell/src/app/api-status/api-status.ts` (+ `.html`, `.scss`, `.spec.ts`), `apps/shell/proxy.conf.json` ; Modify `apps/shell/src/app/app.config.ts`, `app.html`, `apps/shell/project.json` (`serve.options.proxyConfig`).

**Interfaces :** Consumes `provideApiClient` and the health service (task 3).

- [ ] **Step 1 : tests qui échouent** `api-status.spec.ts` (`provideHttpClientTesting`) :
  - réponse `{status:'ok',uptime:1}` → le texte contient `API : ok` ;
  - erreur réseau (`req.error(new ProgressEvent('error'))`) → le texte contient `API indisponible` ;
  - l'élément racine porte `role="status"` (ce qui implique `aria-live="polite"`).
- [ ] **Step 2 :** `npx nx test shell` → FAIL.
- [ ] **Step 3 : implémenter** le composant `ApiStatus` (sélecteur `app-api-status`) avec `rxResource` sur le
      service health, et `@if` sur `status()`/`error()`. Ajouter `provideHttpClient(withFetch())` et
      `provideApiClient({ rootUrl: '' })` dans `app.config.ts`, puis l'insérer dans `app.html`. Créer `proxy.conf.json`
      (`/api` → `http://localhost:3000`).
- [ ] **Step 4 :** `npx nx run-many -t lint test build -p shell` → PASS. `npx nx e2e shell-e2e` → PASS (inchangé).
      Avec `nx serve api` et `nx serve shell`, la page affiche « API : ok » (vérification Playwright MCP).
- [ ] **Step 5 : commit** `feat(shell): show API health through the generated client`.

### Task 7 : `mobile` consomme `api-client-dart`

**Files :** Create `apps/mobile/lib/api_status.dart`, `apps/mobile/test/api_status_test.dart` ; Modify `apps/mobile/pubspec.yaml` (+ `api_client: {path: ../../libs/api/client-dart}`, `http`), `apps/mobile/lib/main.dart`, `apps/mobile/pubspec.lock`, `apps/mobile/android/app/src/debug/AndroidManifest.xml` (`android:usesCleartextTraffic="true"`).

**Interfaces :** Consumes `HealthApi`/`ApiClient` (task 4). Produces `ApiStatus({super.key, required HealthApi api})` widget and `String defaultApiUrl()`.

- [ ] **Step 1 : tests qui échouent** `api_status_test.dart` avec `MockClient` :
  - réponse 200 `{"status":"ok","uptime":1}` → `find.text('API : ok')` ;
  - réponse 500, ou exception lancée par le client → `find.text('API indisponible')` ;
  - le test existant du compteur passe toujours.
- [ ] **Step 2 :** `npx nx test mobile` → FAIL.
- [ ] **Step 3 : implémenter** `ApiStatus` (`FutureBuilder` sur `api.getHealth()`, toute erreur affiche
      « API indisponible ») et `defaultApiUrl()`. Celle-ci renvoie `String.fromEnvironment('API_URL')` s'il est non vide,
      sinon `http://10.0.2.2:3000` sur Android, sinon `http://localhost:3000`. Insérer le widget dans la page d'accueil.
- [ ] **Step 4 :** `npx nx run-many -t lint format test build -p mobile` → PASS. `npx nx graph --print` montre
      `mobile → api-client-dart`.
- [ ] **Step 5 : commit** `feat(mobile): show API health through the generated client`.

### Task 8 : CI, README, vérification de bout en bout

**Files :** Modify `.github/workflows/ci.yml`, `README.md`, `CLAUDE.md` (une ligne Stack : `apps/api`).

- [ ] **Step 1 : CI** : dans la job `ci`, après `flutter-action` et avant `nx affected`, ajouter l'étape
      « Check generated API contract and clients » :
      `npx nx run-many -t openapi generate` puis
      `if [ -n "$(git status --porcelain -- libs/api)" ]; then git status --porcelain -- libs/api; git diff -- libs/api; echo "::error::Contrat/clients périmés : lancez npx nx run-many -t openapi generate et committez"; exit 1; fi`.
- [ ] **Step 2 : preuve de détection** en local : modifier un `@ApiProperty` (ex. ajouter `description`), lancer la
      commande de l'étape → exit 1. Ajouter un fichier vide `libs/api/client-ts/src/lib/generated/x.ts` → exit 1.
      Annuler les deux, relancer → exit 0.
- [ ] **Step 3 : preuve affected** : sur une branche jetable ou via `--files`,
      `npx nx show projects --affected --files=apps/api/src/app/health/health.dto.ts` liste `api`, `api-contract`,
      `api-client-ts`, `api-client-dart`, `shell` et `mobile`.
- [ ] **Step 4 : README**, section « API & contrat OpenAPI » : serve api/shell (proxy), Swagger `/api/docs`, workflow
      « modifier un DTO → `npx nx run-many -t openapi generate` → committer », clients committés et pourquoi, Java 11+
      requis pour le client Dart, URL mobile (`--dart-define=API_URL`), tableau des projets et tags.
- [ ] **Step 5 :** `npx nx affected -t lint format typecheck test build --base=main` et `npx nx format:check` → PASS.
- [ ] **Step 6 : commit** `ci: verify generated API contract and clients; docs: API workflow`.
