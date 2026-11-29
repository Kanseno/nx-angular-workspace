# Backoffice des restaurants — plan d'implémentation

> **Pour les agents :** exécuter avec `superpowers:executing-plans` via le skill `dev-flow-execute` (Orca).
> Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** un backoffice local (`apps/backoffice`) pour créer, supprimer, activer/désactiver les restaurants, choisir
leur modèle de carte et modifier nom et logo ; l'API les persiste en SQLite et `apps/loyalty-card` les lit.

**Architecture :** module NestJS `merchants` (SQLite via `node:sqlite`, logos sur disque) exposant `/api/admin/merchants`
et `/api/merchants/:id`, décrit dans le contrat OpenAPI → client TS généré. Le backoffice (Angular, sans SSR) consomme
le client via un SignalStore. L'app carte résout `/card/:token` en appelant l'API publique (SSR + cache de transfert).

**Stack :** NestJS 12, `node:sqlite` (Node 26), `@nestjs/platform-express` (`FileInterceptor`), Angular 22 zoneless,
Signal Forms, NgRx SignalStore 22, `ng-openapi-gen`, Playwright, Vitest / Jest selon le projet existant.

**Spec :** `docs/superpowers/specs/2026-11-29-backoffice-restaurants-design.md` (dans l'issue, bloc « Design »).

## Contraintes globales

- Tout est local : pas d'auth, pas de déploiement. Endpoints admin sous `/api/admin/...` (garde ajoutable plus tard).
- Données dans `API_DATA_DIR` (défaut `apps/api/.data/`, ajouté au `.gitignore`) : `merchants.sqlite` + `logos/`.
- `template` ∈ `'premium' | 'artisanale'`. Logos : `image/png`, `image/jpeg`, `image/webp`, **1 Mo max** (413 si trop
  gros, 415 si mauvais type). Nom : 1–80 caractères (après trim).
- Nouveau restaurant : `active = false`, `rewardName = 'Une récompense offerte'`, `stampsRequired = 10`,
  `colors` = palette Fournil (`background #f6ede1`, `surface #fffaf3`, `onSurface #3b2414`, `primary #9a3f12`,
  `onPrimary #ffffff`, `stampEmpty #8a7563`). `id` = slug du nom (minuscules, sans accents, `-`), suffixe `-2`, `-3`…
  si pris ; immuable.
- Amorçage si table vide : `fournil` (`artisanale`) et `lumiere` (`premium`), actifs, sans logo, mêmes nom / récompense
  / cases / couleurs que `MOCK_MERCHANT_THEMES` actuel.
- `logoUrl` dans l'API = chemin **relatif** `/api/merchant-logos/<fichier>` ou `null`.
- Public `GET /api/merchants/:id` : 404 si inexistant **ou** inactif.
- Après tout changement d'API : `npx nx run-many -t openapi generate`, committer contrat + clients TS et Dart.
- Angular : zoneless, pas de `NgZone`, pas d'`any`, SCSS, `input()`/`output()`, Signal Forms, `@Service`, WCAG AA / AXE,
  UI en français. Libs taggées `scope:*`, `type:*`, `platform:web` (backoffice, loyalty-card) / `platform:node` (api).
- Toujours via Nx (`npx nx ...`). CI : job `ci` requis sur `main`, ne pas le renommer.

## Points d'attention en revue

1. API arrêtée pendant que l'app carte tourne : `/card/demo-fournil` affiche une page d'erreur (503 en SSR), pas de
   crash du serveur → test du resolver (Tâche 4).
2. Token `demo-<id>` pour un restaurant inactif ou inexistant → 404 « Carte introuvable », identique à un token
   inconnu → test du resolver (Tâche 4) + e2e (Tâche 6).
3. Remplacement / suppression de logo et suppression du restaurant : l'ancien fichier est supprimé du disque, l'URL
   change (pas d'image en cache périmée) → test du service (Tâche 1).
4. Interrupteur « Actif » en échec réseau : l'état revient en arrière et un message s'affiche → test du store (Tâche 5).
5. Deux restaurants au même nom (« Café Lumière » ×2) → ids distincts `cafe-lumiere`, `cafe-lumiere-2` → test du
   service (Tâche 1).

---

### Tâche 1 : persistance et service `merchants` (API)

**Fichiers :**

- Créer : `apps/api/src/app/merchants/merchant.model.ts`, `merchants.repository.ts`, `merchants.service.ts`,
  `merchant-defaults.ts`, `slugify.ts`, `merchants.service.spec.ts`
- Créer : `apps/api/src/app/storage/data-dir.ts` (résout `API_DATA_DIR`, crée `logos/`)
- Modifier : `.gitignore` (`apps/api/.data/`)

**Interfaces :**

- Produit :
  - `type CardTemplate = 'premium' | 'artisanale'`
  - `interface MerchantColors { background; surface; onSurface; primary; onPrimary; stampEmpty: string }`
  - `interface MerchantRecord { id: string; name: string; template: CardTemplate; active: boolean; logoFile: string | null; rewardName: string; stampsRequired: number; colors: MerchantColors; createdAt: string; updatedAt: string }`
  - `MerchantsService` : `list(): MerchantRecord[]` (tri par nom, `localeCompare` fr), `get(id): MerchantRecord`
    (lève `NotFoundException`), `getActive(id): MerchantRecord` (404 si inactif), `create({ name, template })`,
    `update(id, { name?, template?, active? })`, `remove(id): void`, `setLogo(id, { buffer, mimetype }): MerchantRecord`,
    `removeLogo(id): MerchantRecord`, `logoPath(file): string`.
  - Jeton d'injection `MERCHANTS_DB` (`DatabaseSync` de `node:sqlite`), fourni par le module (Tâche 2).

- [ ] **Étape 1 : vérifier `node:sqlite`** sous Node 26 (stable ou flag requis ?) et que le build esbuild/webpack de
      `api` le laisse en externe (`npx nx build api` puis `node dist/apps/api/main.js` démarre). Noter le résultat dans le
      commit si un flag est nécessaire.
- [ ] **Étape 2 : repository** — `CREATE TABLE IF NOT EXISTS merchants (...)` (colonnes de `MerchantRecord`, `colors`
      en texte JSON, `active` en entier 0/1), amorçage Fournil/Lumière si vide, requêtes préparées.
- [ ] **Étape 3 : service** — slug unique, valeurs par défaut (`merchant-defaults.ts`), `updatedAt` à chaque écriture.
      Logos : nom `<id>-<6 hex aléatoires>.<png|jpg|webp>`, écrit dans `logos/`, ancien fichier supprimé au remplacement,
      au retrait et à la suppression du restaurant. Type / taille revalidés dans le service (`UnsupportedMediaTypeException`,
      `PayloadTooLargeException`).
- [ ] **Étape 4 : tests** (`merchants.service.spec.ts`, base `:memory:` + dossier temporaire) :
  - amorçage : `list()` renvoie `fournil` et `lumiere`, actifs, `logoFile === null` ;
  - `create({ name: 'Café Lumière', template: 'premium' })` → `id === 'cafe-lumiere'`, `active === false`,
    `stampsRequired === 10` ; un second → `'cafe-lumiere-2'` ;
  - `getActive` sur un restaurant inactif → `NotFoundException` ;
  - `setLogo` deux fois → le premier fichier n'existe plus, `logoFile` change ; `remove` supprime le fichier ;
  - `setLogo` avec `image/svg+xml` → 415 ; avec 1 Mo + 1 octet → 413.
- [ ] **Étape 5 :** `npx nx test api` passe. Commit `feat(api): persist merchants in SQLite`.

### Tâche 2 : endpoints, contrat OpenAPI et clients générés

**Fichiers :**

- Créer : `apps/api/src/app/merchants/merchants.module.ts`, `admin-merchants.controller.ts`,
  `public-merchants.controller.ts`, `merchant-logos.controller.ts`, `dto/merchant.dto.ts`,
  `dto/create-merchant.dto.ts`, `dto/update-merchant.dto.ts`, `merchant.mapper.ts`, `*.controller.spec.ts`
- Modifier : `apps/api/src/app/app.module.ts` (import `MerchantsModule`)
- Régénérer : `libs/api/contract/openapi.json`, `libs/api/client-ts/src/lib/generated/**`, `libs/api/client-dart/**`

**Interfaces :**

- Consomme : `MerchantsService` (Tâche 1).
- Produit (operationIds, deviennent les fonctions du client TS) :

| Méthode / chemin                        | operationId          | Corps / réponse                                               |
| --------------------------------------- | -------------------- | ------------------------------------------------------------- |
| `GET /api/admin/merchants`              | `listMerchants`      | → `MerchantDto[]`                                             |
| `POST /api/admin/merchants`             | `createMerchant`     | `CreateMerchantDto { name, template }` → 201                  |
| `GET /api/admin/merchants/{id}`         | `getMerchant`        | → `MerchantDto`                                               |
| `PATCH /api/admin/merchants/{id}`       | `updateMerchant`     | `UpdateMerchantDto { name?, template?, active? }`             |
| `DELETE /api/admin/merchants/{id}`      | `deleteMerchant`     | → 204                                                         |
| `PUT /api/admin/merchants/{id}/logo`    | `uploadMerchantLogo` | multipart, champ `file` → `MerchantDto`                       |
| `DELETE /api/admin/merchants/{id}/logo` | `deleteMerchantLogo` | → `MerchantDto`                                               |
| `GET /api/merchants/{id}`               | `getActiveMerchant`  | → `MerchantDto`, 404 si absent/inactif                        |
| `GET /api/merchant-logos/{file}`        | (exclu du contrat)   | fichier, `Cache-Control: public, max-age=31536000, immutable` |

`MerchantDto { id, name, template (enum CardTemplate), active, logoUrl: string | null, rewardName, stampsRequired, colors: MerchantColorsDto, createdAt, updatedAt }`.
Tags Swagger `admin-merchants` et `merchants`.

- [ ] **Étape 1 :** DTO avec `class-validator` (`name` : `IsString`, trim, `Length(1, 80)` ; `template` : `IsIn`),
      décorateurs Swagger (`ApiConsumes('multipart/form-data')` + schéma `file: binary` pour l'upload).
- [ ] **Étape 2 :** contrôleurs ; upload via `FileInterceptor('file', { limits: { fileSize: 1_048_576 } })` (mémoire),
      la limite multer doit renvoyer **413**. `merchant-logos` : `ApiExcludeController`, refuse tout nom hors
      `^[a-z0-9-]+\.(png|jpg|webp)$` (404).
- [ ] **Étape 3 : tests contrôleurs** (supertest sur l'app Nest, base en mémoire) : `POST` sans nom → 400 ;
      `PATCH active: true` puis `GET /api/merchants/{id}` → 200 ; `PATCH active: false` → 404 public ; upload PNG →
      `logoUrl` commence par `/api/merchant-logos/` et `GET` de cette URL → 200 `image/png`.
- [ ] **Étape 4 :** `npx nx run-many -t openapi generate` ; vérifier que `libs/api/client-ts/src/lib/generated/fn`
      contient `admin-merchants/*` et `merchants/get-active-merchant.ts`. Le test existant
      `openapi-document.spec.ts` passe.
- [ ] **Étape 5 :** `npx nx run-many -t lint test build -p api api-client-ts api-client-dart`. Commit
      `feat(api): merchants admin and public endpoints`.

### Tâche 3 : modèle de thème et lib `loyalty-card/data-access-merchant`

**Fichiers :**

- Modifier : `libs/loyalty-card/util-theme/src/lib/merchant-theme.ts` — ajouter
  `readonly template: CardTemplate` (type local `'premium' | 'artisanale'`, pas d'import du client),
  `DEFAULT_MERCHANT_LOGO: MerchantLogo = { src: '/merchants/default.svg', width: 64, height: 64 }`.
- Modifier : `mock-merchant-themes.ts` — ajouter `template`, déplacer vers un fichier `testing` réservé aux specs (ou
  supprimer si plus utilisé hors tests).
- Créer : `apps/loyalty-card/public/merchants/default.svg` (pastille neutre, contraste suffisant).
- Générer : `npx nx g @nx/angular:library --directory=libs/loyalty-card/data-access-merchant --name=loyalty-card-data-access-merchant --tags=scope:loyalty-card,type:data-access,platform:web` (vérifier les options avec `--help`).
- Créer : `merchant-theme.mapper.ts` (+ spec), `merchant-api.ts` (+ spec).

**Interfaces :**

- Consomme : `MerchantDto`, `Api`, `getActiveMerchant` (client TS, Tâche 2).
- Produit :
  - `toMerchantTheme(dto: MerchantDto): MerchantTheme` — `logo = dto.logoUrl ? { src: dto.logoUrl, width: 64, height: 64 } : DEFAULT_MERCHANT_LOGO`.
  - `@Service() class MerchantApi { findActive(id: string): Promise<MerchantLookup> }`
    avec `type MerchantLookup = { status: 'found'; theme: MerchantTheme } | { status: 'not-found' } | { status: 'unavailable' }`
    (404 → `not-found`, erreur réseau / 5xx → `unavailable`).

- [ ] **Étape 1 :** modèle + logo par défaut ; adapter `loyalty-card.html` / scss si besoin (`object-fit: contain`
      sur `.card__logo`). Les specs existantes de `ui-card` / `util-theme` passent avec `template` ajouté.
- [ ] **Étape 2 :** lib + mapper + `MerchantApi`. Tests : mapper avec et sans `logoUrl` ; `findActive` → les trois
      statuts (`HttpTestingController`, 404 et 0/500).
- [ ] **Étape 3 :** `npx nx run-many -t lint test -p loyalty-card-util-theme loyalty-card-ui-card loyalty-card-data-access-merchant`.
      Commit `feat(loyalty-card): merchant theme from the API`.

### Tâche 4 : l'app carte lit l'API (resolver, token de démo, proxy, SSR)

**Fichiers :**

- Modifier : `apps/loyalty-card/src/app/card/mock-cards.ts` — `MOCK_CARDS: Record<string, { merchantId: string; stamps: number }>` (tokens actuels inchangés) ; `findMockCardRef(token): { merchantId: string; stamps: number } | null` qui, à défaut d'entrée explicite, reconnaît `^demo-(.+)$` → `{ merchantId: $1, stamps: 3 }`.
- Modifier : `card.resolver.ts` (+ spec), `card-page.ts`, `app.config.ts`, `app.config.server.ts`, `project.json`
  (`proxyConfig`), créer `apps/loyalty-card/proxy.conf.json` (`/api` → `http://localhost:3000`, calqué sur `apps/shell/proxy.conf.json`).

**Interfaces :**

- Consomme : `MerchantApi.findActive`, `toMerchantTheme` (Tâche 3).
- Produit : `type CardResolution = { status: 'found'; card: CustomerCard } | { status: 'not-found' } | { status: 'unavailable' }` ;
  `cardResolver: ResolveFn<CardResolution>` (async) ; `CardPage.card = input<CardResolution>()`.

- [ ] **Étape 1 :** `provideHttpClient(withFetch())` + `provideApiClient` : navigateur `rootUrl: ''` ; serveur
      `rootUrl: process.env['API_URL'] ?? 'http://localhost:3000'` dans `app.config.server.ts`. Cache de transfert HTTP
      actif (`provideClientHydration` l'inclut ; vérifier qu'aucun second appel n'a lieu à l'hydratation).
- [ ] **Étape 2 :** resolver : token → ref mock → `findActive` ; `not-found` → status SSR 404 ; `unavailable` →
      status 503. `CardPage` : trois états, message d'erreur « Service momentanément indisponible, réessayez dans un
      instant. » pour `unavailable`.
- [ ] **Étape 3 : tests resolver** : `demo-fournil` + API trouvée → `found` avec 3 tampons ; `demo-pizzapero` (pas
      d'entrée explicite) + trouvé → `found`, 3 tampons ; inactif → `not-found` et `RESPONSE_INIT.status === 404` ;
      token `abc` (pas de préfixe) → `not-found` sans appel HTTP ; API injoignable → `unavailable` et status 503.
- [ ] **Étape 4 : e2e** — `apps/loyalty-card-e2e/playwright.config.mts` : `webServer` en tableau, d'abord l'API
      (`npx nx run api:serve`, env `API_DATA_DIR` = dossier temporaire neuf par exécution, prêt sur
      `http://localhost:3000/api/health`), puis l'app. Les tests existants de `card.spec.ts` passent sans modification de
      leurs attentes ; ajouter : `/card/demo-inconnu` → 404.
- [ ] **Étape 5 :** `npx nx run-many -t lint test build e2e -p loyalty-card loyalty-card-e2e`. Commit
      `feat(loyalty-card): resolve cards through the merchants API`.

### Tâche 5 : libs backoffice (data-access + ui)

**Fichiers :**

- Générer (tags `scope:backoffice`, `platform:web`) : `libs/backoffice/data-access-merchants` (`type:data-access`),
  `libs/backoffice/ui-merchants` (`type:ui`).
- Créer : `merchants.store.ts` (+ spec) ; composants `merchant-table`, `merchant-form`, `logo-field`, `confirm-dialog`
  (+ specs).

**Interfaces :**

- Consomme : fonctions `listMerchants`, `createMerchant`, `updateMerchant`, `deleteMerchant`, `uploadMerchantLogo`,
  `deleteMerchantLogo`, type `MerchantDto` (Tâche 2).
- Produit :
  - `MerchantsStore` (`signalStore`, non `providedIn: 'root'`) : `withEntities<MerchantDto>()`, état
    `{ status: 'idle' | 'loading' | 'loaded' | { error: string }; pendingIds: string[]; lastError: string | null }`,
    computed `merchants` (tri par nom), `isPending(id)` ; méthodes `load()`, `create(input: MerchantFormValue): Promise<MerchantDto>`,
    `save(id: string, input: MerchantFormValue): Promise<void>`, `setActive(id: string, active: boolean)`
    (optimiste, rollback + `lastError` en cas d'échec), `remove(id: string)`. Chargement dans `withHooks.onInit`.
  - `interface MerchantFormValue { name: string; template: 'premium' | 'artisanale'; active: boolean; logo: File | null | 'keep' | 'remove' }`.
  - `MerchantTable` : inputs `merchants: MerchantDto[]`, `pendingIds: string[]` ; outputs `activeChange: { id; active }`,
    `edit: string`, `delete: MerchantDto`.
  - `MerchantForm` : inputs `initial: MerchantFormValue`, `mode: 'create' | 'edit'`, `logoUrl: string | null`,
    `saving: boolean` ; output `submitted: MerchantFormValue`. Signal Forms : nom requis 1–80 ; logo : PNG/JPEG/WebP,
    ≤ 1 048 576 octets, messages d'erreur associés (`aria-describedby`).
  - `ConfirmDialog` : `<dialog>` natif, inputs `title`, `message`, outputs `confirmed`, `cancelled` ; focus sur
    « Annuler » à l'ouverture, retour du focus au déclencheur.

- [ ] **Étape 1 :** store + tests : `load` → `loaded` ; `setActive` en échec → valeur initiale restaurée et
      `lastError` non nul ; `create` avec un `File` → `createMerchant` puis `uploadMerchantLogo` ; `save` avec `'remove'`
      → `deleteMerchantLogo`.
- [ ] **Étape 2 :** composants UI + tests : formulaire invalide avec nom vide (pas d'émission) ; fichier SVG refusé
      avec message ; tableau émet `activeChange` ; interrupteur `role="switch"` + `aria-checked`, libellé incluant le nom
      du restaurant.
- [ ] **Étape 3 :** `npx nx run-many -t lint test -p backoffice-data-access-merchants backoffice-ui-merchants`.
      Commit `feat(backoffice): merchants store and UI components`.

### Tâche 6 : app `apps/backoffice`, feature et e2e

**Fichiers :**

- Générer : `npx nx g @nx/angular:application --directory=apps/backoffice --name=backoffice --style=scss --routing --ssr=false --e2eTestRunner=playwright --bundler=esbuild --tags=scope:backoffice,type:app,platform:web` (vérifier avec `--help`). Port libre (ex. 4400), `proxy.conf.json` `/api` → `http://localhost:3000`.
- Générer : `libs/backoffice/feature-merchants` (`type:feature`, `scope:backoffice`, `platform:web`).
- Créer : `merchants.routes.ts`, `merchant-list-page.ts`, `merchant-edit-page.ts` (+ specs).
- Modifier : `apps/backoffice/src/app/app.routes.ts`, `app.config.ts` (`provideHttpClient`, `provideApiClient({ rootUrl: '' })`), coquille d'app (en-tête « Backoffice — Restaurants », `<main>`), `apps/backoffice-e2e/playwright.config.mts`, `README.md` (section Backoffice : démarrer `api`, `backoffice`, `loyalty-card` ; `API_DATA_DIR` ; `/card/demo-<id>`).

**Interfaces :**

- Consomme : `MerchantsStore`, composants UI (Tâche 5).
- Produit : routes `''` → redirect `restaurants` ; `restaurants` (liste) ; `restaurants/nouveau` ; `restaurants/:id`
  — `MerchantsStore` fourni dans `providers` de la route parente `restaurants`, chargement lazy (`loadChildren`).

- [ ] **Étape 1 :** générer app + lib feature, supprimer le contenu de bienvenue Nx.
- [ ] **Étape 2 :** pages : liste (états chargement / vide « Aucun restaurant. » / erreur « API injoignable — lancez
      `npx nx serve api`. », bouton « Ajouter », dialogue de suppression rappelant que les cartes associées ne
      s'afficheront plus) ; édition / création (titre de page explicite, retour à la liste après succès, message d'erreur
      serveur sinon). `lastError` annoncé via une région `aria-live="polite"`.
- [ ] **Étape 3 : e2e** (`webServer` : API avec `API_DATA_DIR` temporaire + backoffice) : la liste affiche
      « Le Fournil d’Élise » ; créer « Pizzapéro » (Artisanale) → apparaît inactif ; l'activer → `GET /api/merchants/pizzapero`
      répond 200 ; le supprimer via le dialogue → disparaît de la liste. Vérification AXE (`@axe-core/playwright` si
      présent, sinon l'ajouter en devDependency) sur la liste et le formulaire : zéro violation.
- [ ] **Étape 4 :** vérification manuelle (Playwright MCP) : les trois serveurs lancés, créer un restaurant avec un
      logo PNG, l'activer, ouvrir `http://localhost:4300/card/demo-<id>` → nom et logo affichés ; le désactiver → 404.
- [ ] **Étape 5 :** `npx nx run-many -t lint test build e2e -p backoffice backoffice-e2e backoffice-feature-merchants`.
      Commit `feat(backoffice): merchants admin app`.

### Tâche 7 : vérification finale

- [ ] **Étape 1 :** `npx nx affected -t lint test build` passe (et `e2e` des projets affectés, comme en CI).
- [ ] **Étape 2 :** `git status` : aucun fichier de `apps/api/.data/` suivi ; contrat et clients générés committés et
      à jour (`npx nx run-many -t openapi generate` ne produit aucun diff).
