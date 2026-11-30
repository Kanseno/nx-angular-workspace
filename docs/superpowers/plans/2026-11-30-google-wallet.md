# Carte Google Wallet (test de faisabilité) — plan d'implémentation

> **Pour les agents :** exécuter avec la skill `execute` (qui s'appuie sur `superpowers:executing-plans`), tâche par
> tâche. Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** une carte client Le Fournil s'ajoute à Google Wallet depuis la carte web et y affiche une image de coches
qui se met à jour à chaque scan de QR.

**Architecture :** l'API NestJS persiste les cartes en SQLite, dessine l'image des coches (SVG → PNG) servie sur une
URL publique (tunnel Cloudflare), crée le modèle et les cartes Google via l'API REST Google Wallet et signe le lien
d'ajout (JWT RS256). Un nouveau module `wallet` écoute les crédits de coches émis par `StampsService`. Le site carte
affiche le bouton officiel « Ajouter à Google Wallet ».

**Stack :** NestJS 12, `node:sqlite`, `@resvg/resvg-js`, `google-auth-library`, `node:crypto`, Angular 22 (SSR,
zoneless), Vitest, client TS généré depuis OpenAPI.

**Spec :** [`docs/superpowers/specs/2026-11-30-google-wallet-design.md`](../specs/2026-11-30-google-wallet-design.md)

## Contraintes globales

- **Aucune notion d'argent** : `loyaltyPoints.balance.string` = `"N / M"`, `label` = `"Coches"` ; jamais `money`.
- Restaurant unique : `DEMO_MERCHANT_ID = 'fournil'` ; l'app mobile ne change pas.
- Variables : `GOOGLE_WALLET_ISSUER_ID`, `GOOGLE_WALLET_CREDENTIALS_FILE`, `PUBLIC_API_URL` (sans `/api`), `WEB_URL`
  (défaut `http://localhost:4300`). Si l'une des trois premières manque → fonction désactivée, log d'info, endpoint 503.
- La clé privée du compte de service n'est jamais commitée, loggée ni renvoyée dans une erreur.
- Image : PNG 1032 × 336, URL `${PUBLIC_API_URL}/api/wallet/images/{merchantId}/{stamps}.png?v={version}`,
  `Cache-Control: public, max-age=31536000, immutable`, hors contrat OpenAPI.
- Modèle Google : id `${issuerId}.fournil` ; carte Google : id `${issuerId}.${cardToken}`.
- Endpoint : `POST /api/cards/{token}/google-wallet`, operationId `createGoogleWalletSaveLink`, 201 `{ saveUrl }`,
  404 / 503 / 502.
- Un `redeem` ne dépend jamais de Google (mise à jour après réponse, erreurs loggées seulement) ; usage unique préservé
  (aucun `await` entre vérification et marquage du code).
- Contrat d'abord : après changement d'API, `npx nx run-many -t openapi generate`, API + contrat + clients committés
  ensemble.
- Libellés web : « Ajouter à Google Wallet », « Préparation de votre carte… »,
  « Impossible d'ajouter la carte à Google Wallet pour le moment ».
- SCSS, zoneless, OnPush par défaut, pas d'`any`, WCAG AA.

## Points d'attention en revue

- Un restaurant dont `stampsRequired` n'est pas 10 (8, 12) : l'image doit rester lisible et dans le cadre → test
  Tâche 2.
- Google lent ou en panne pendant un scan : la réponse de `redeem` part tout de suite, l'erreur est loggée → test
  Tâche 4.
- Bouton cliqué deux fois / carte déjà ajoutée : l'insertion Google répond 409, la carte existante est réutilisée →
  test Tâche 4.
- Google injoignable au démarrage (tunnel pas encore lancé) : l'API démarre quand même → test Tâche 4.
- Rendu SSR de `/card/:token` : aucune lecture de `navigator` côté serveur, bouton absent du HTML serveur → test
  Tâche 5.

---

### Tâche 1 : cartes clients persistées en SQLite

**Fichiers :**

- Créer : `apps/api/src/app/stamps/cards.repository.ts`, `apps/api/src/app/stamps/cards.repository.spec.ts`
- Modifier : `apps/api/src/app/stamps/stamps.service.ts`, `apps/api/src/app/stamps/stamps.module.ts`,
  `apps/api/src/app/merchants/merchants.module.ts` (exporter le provider `MERCHANTS_DB`),
  `apps/api/src/app/stamps/stamps.service.spec.ts`, `apps/api/src/app/stamps/stamps.controller.spec.ts`

**Interfaces :**

- Produit :
  - `interface CardRecord { token: string; merchantId: string; stamps: number; googleWallet: boolean }` (exporté par
    `cards.repository.ts`, remplace l'interface privée de `stamps.service.ts`).
  - `class CardsRepository` (`@Injectable`, `@Inject(MERCHANTS_DB) db: DatabaseSync`) :
    `find(token: string): CardRecord | null`, `save(card: CardRecord): void` (upsert, gère `created_at`/`updated_at`),
    `markGoogleWallet(token: string): void`, `findWithGoogleWallet(): CardRecord[]`.
  - `StampsService` : constructeur `(merchants: MerchantsService, cards: CardsRepository)` ;
    `readonly credited$: Observable<CardRecord>` (un `Subject` interne, émis après chaque `redeem` avec `added > 0`).
  - `StampsModule` exporte `StampsService` et `CardsRepository`.

- [ ] **Étape 1 : écrire `cards.repository.spec.ts`** sur un `new DatabaseSync(':memory:')` :
      `find` d'un token inconnu → `null` ; `save` puis `find` → mêmes valeurs, `googleWallet: false` ; `save` d'une carte
      existante met à jour `stamps` ; `markGoogleWallet` puis `findWithGoogleWallet` → la seule carte marquée.
- [ ] **Étape 2 : implémenter `CardsRepository`** — table créée dans le constructeur :
      `CREATE TABLE IF NOT EXISTS cards (token TEXT PRIMARY KEY, merchant_id TEXT NOT NULL, stamps INTEGER NOT NULL,
google_wallet INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)` ; upsert par
      `INSERT … ON CONFLICT(token) DO UPDATE SET stamps = excluded.stamps, updated_at = excluded.updated_at`.
- [ ] **Étape 3 : brancher `StampsService` sur le repository** (le `Map` des cartes disparaît, les codes restent en
      mémoire, toutes les méthodes restent synchrones). Adapter les specs existantes : un `CardsRepository` sur
      `:memory:` ; ajouter « émet `credited$` avec la carte créditée » et « n'émet pas quand `added` vaut 0 ».
- [ ] **Étape 4 : vérifier** — `npx nx test api` : PASS.
- [ ] **Étape 5 : commit** — `feat(api): persist customer cards in SQLite`

### Tâche 2 : image des coches

**Fichiers :**

- Créer : `apps/api/src/app/wallet/stamp-image.ts`, `apps/api/src/app/wallet/stamp-image.spec.ts`,
  `apps/api/src/app/wallet/stamp-images.controller.ts`, `apps/api/src/app/wallet/stamp-images.controller.spec.ts`,
  `apps/api/src/app/wallet/wallet.module.ts`
- Modifier : `apps/api/src/app/app.module.ts` (importer `WalletModule`), `package.json` (+ `@resvg/resvg-js`, et
  `apps/api/package.json` si le prune de l'API l'exige)

**Interfaces :**

- Produit :
  - `STAMP_IMAGE_WIDTH = 1032`, `STAMP_IMAGE_HEIGHT = 336`.
  - `stampImageSvg(colors: MerchantColors, stampsRequired: number, stamps: number): string`.
  - `renderStampImage(colors: MerchantColors, stampsRequired: number, stamps: number): Buffer` (PNG).
  - `stampImageVersion(merchant: MerchantRecord): string` (court hash de `updatedAt`).
  - `STAMP_IMAGES_PATH = 'wallet/images'` ; `StampImagesController` (`@ApiExcludeController`),
    `GET wallet/images/:merchantId/:file`, `file` ≈ `/^(\d{1,3})\.png$/`.

- [ ] **Étape 1 : tests de `stamp-image.spec.ts`** — `stampImageSvg(colors, 10, 3)` contient 3 cercles remplis en
      `colors.primary` et 7 en `colors.stampEmpty` ; fond `colors.background` ; pour 8 et 12 emplacements, chaque cercle
      tient dans 1032 × 336 (lire les `cx`/`cy`/`r`) ; `renderStampImage` commence par la signature PNG
      `89 50 4E 47` et a pour largeur/hauteur 1032/336 (octets 16–23 de l'en-tête IHDR).
- [ ] **Étape 2 : implémenter** — disposition : 2 rangées si `stampsRequired > 6` (`ceil(n/2)` par rangée), sinon 1 ;
      rayon calculé pour tenir avec une marge de 48 px ; coche en `colors.onPrimary` dans les cercles remplis ; aucun
      texte. Rendu avec `new Resvg(svg).render().asPng()`.
- [ ] **Étape 3 : tests du contrôleur** — 200 + `image/png` + en-tête de cache pour `fournil/3.png` ; 404 pour un
      restaurant inconnu ou inactif, `11.png` sur 10 emplacements, `abc.png`.
- [ ] **Étape 4 : implémenter le contrôleur** — `MerchantsService.getActive`, cache mémoire
      `Map<\`${id}:${version}:${stamps}\`, Buffer>`, en-têtes `Cache-Control`(voir contraintes) et`X-Content-Type-Options: nosniff`.
- [ ] **Étape 5 : vérifier** — `npx nx test api` et `npx nx build api` : PASS (le binaire natif se charge depuis le
      bundle).
- [ ] **Étape 6 : commit** — `feat(api): render the stamp image for wallet passes`

### Tâche 3 : configuration, payloads Google et lien signé

**Fichiers :**

- Créer : `apps/api/src/app/wallet/wallet-config.ts`, `apps/api/src/app/wallet/google-wallet-payloads.ts`,
  `apps/api/src/app/wallet/save-link.ts` et leurs `.spec.ts`

**Interfaces :**

- Produit :
  - `interface WalletConfig { issuerId: string; clientEmail: string; privateKey: string; publicApiUrl: string; webUrl: string }`
  - `readWalletConfig(env: NodeJS.ProcessEnv, readFile?: (path: string) => string): WalletConfig | null` — `null` si
    une variable manque ; lève une erreur **sans contenu de clé** si le fichier est illisible ou sans
    `client_email`/`private_key`. Barres obliques finales retirées des URLs.
  - `WALLET_CONFIG = Symbol('WALLET_CONFIG')` (valeur `WalletConfig | null`).
  - `classId(config): string`, `objectId(config, token): string`.
  - `stampImageUrl(config, merchant: MerchantRecord, stamps: number): string`.
  - `buildLoyaltyClass(config, merchant: MerchantRecord): Record<string, unknown>` — `id`, `issuerName` = nom,
    `programName: 'Carte fidélité'`, `programLogo.sourceUri.uri` = `${publicApiUrl}${logoUrl}`,
    `hexBackgroundColor` = `colors.background`, `reviewStatus: 'UNDER_REVIEW'`.
  - `buildLoyaltyObject(config, merchant, card: CardRecord): Record<string, unknown>` — `id`, `classId`,
    `state: 'ACTIVE'`, `loyaltyPoints: { label: 'Coches', balance: { string: 'N / M' } }`, `heroImage` (URL de l'image,
    description « N coches sur M »), `textModulesData` `[{ id: 'reward', header: 'Récompense', body: 'M coches = {rewardName}' }]`,
    `linksModuleData.uris` `[{ id: 'card', uri: '${webUrl}/card/{token}', description: 'Voir ma carte' }]`, pas de `barcode`.
  - `buildSaveUrl(config, objectId: string, now?: Date): string` → `https://pay.google.com/gp/v/save/{jwt}` ; JWT
    RS256 (`node:crypto` `sign('RSA-SHA256', …)`, base64url), claims
    `{ iss: clientEmail, aud: 'google', typ: 'savetowallet', iat, origins: [], payload: { loyaltyObjects: [{ id }] } }`.

- [ ] **Étape 1 : tests** — config : `null` sans `PUBLIC_API_URL` ; fichier sans `private_key` → erreur dont le
      message ne contient pas la valeur du fichier ; payloads : valeurs ci-dessus pour une carte 7/10, et
      `JSON.stringify(objet)` ne contient ni `money` ni `€` ; lien : décoder le JWT, vérifier les claims et la signature
      avec la clé publique d'une paire `generateKeyPairSync('rsa', { modulusLength: 2048 })` créée dans le test.
- [ ] **Étape 2 : implémenter** les trois fichiers (fonctions pures, sans Nest).
- [ ] **Étape 3 : vérifier** — `npx nx test api` : PASS.
- [ ] **Étape 4 : commit** — `feat(api): google wallet payloads and signed save link`

### Tâche 4 : client Google, service, endpoint et synchronisation

**Fichiers :**

- Créer : `apps/api/src/app/wallet/google-wallet.client.ts`, `apps/api/src/app/wallet/google-wallet.service.ts`,
  `apps/api/src/app/wallet/google-wallet.controller.ts`, `apps/api/src/app/wallet/google-wallet.dto.ts` et les specs
  du service et du contrôleur
- Modifier : `apps/api/src/app/wallet/wallet.module.ts`, `package.json` (+ `google-auth-library`),
  `libs/api/contract/openapi.json`, `libs/api/client-ts/**`, `libs/api/client-dart/**` (générés)

**Interfaces :**

- Consomme : Tâche 1 (`CardsRepository`, `StampsService.credited$`), Tâche 3 (config, payloads, `buildSaveUrl`).
- Produit :
  - `abstract class GoogleWalletClient { upsertClass(body): Promise<void>; upsertObject(body): Promise<void>; patchObject(id: string, body): Promise<void> }`
    et `HttpGoogleWalletClient` : base `https://walletobjects.googleapis.com/walletobjects/v1`, ressources
    `loyaltyClass` / `loyaltyObject` ; `upsert*` = `POST` puis, sur 409, `PATCH /{id}` ; jeton OAuth via
    `google-auth-library` (`JWT` avec `clientEmail`, `privateKey`, scope
    `https://www.googleapis.com/auth/wallet_object.issuer`) ; une réponse non 2xx lève une `GoogleWalletError(status)`
    sans corps de requête ni jeton dans le message.
  - `GoogleWalletService` : `createSaveLink(token: string): Promise<string>` (404 si carte inconnue, 503 si
    désactivé, 502 sur `GoogleWalletError`) ; `syncCard(card: CardRecord): Promise<void>` ;
    `onApplicationBootstrap()` : si actif, `upsertClass` puis `upsertObject` pour chaque `findWithGoogleWallet()`, en
    séquence, toute erreur loggée (le démarrage n'échoue jamais) ; abonnement à `credited$` : si
    `card.googleWallet`, `syncCard` sans attendre, erreur loggée.
  - `GoogleWalletSaveLinkDto { saveUrl: string }` ; `GoogleWalletController` (`@ApiTags('cards')`,
    `@Controller('cards')`, `@Post(':token/google-wallet')`, `ParseUUIDPipe`).

- [ ] **Étape 1 : tests du service** avec un faux `GoogleWalletClient` et une config de test :
      `createSaveLink` crée modèle + carte, marque `googleWallet`, renvoie une URL `https://pay.google.com/gp/v/save/` ;
      deux appels → même résultat, aucune erreur ; config `null` → `ServiceUnavailableException` ; client qui lève
      `GoogleWalletError` → `BadGatewayException` ; un `redeem` sur une carte marquée appelle `patchObject` avec « N / M » ;
      un `redeem` dont `patchObject` reste en attente ou rejette renvoie quand même son résultat (erreur loggée) ;
      `onApplicationBootstrap` avec un client qui rejette se termine sans lever.
- [ ] **Étape 2 : test du client** avec `fetch` simulé : `POST` → 409 → `PATCH` sur `/loyaltyObject/{id}`.
- [ ] **Étape 3 : implémenter** client, service, contrôleur, DTO ; `WalletModule` importe `MerchantsModule` et
      `StampsModule`, fournit `WALLET_CONFIG` (`readWalletConfig(process.env)`, log « Google Wallet désactivé » si
      `null`) et `{ provide: GoogleWalletClient, useClass: HttpGoogleWalletClient }`.
- [ ] **Étape 4 : test du contrôleur** — 201 `{ saveUrl }`, 400 pour un token non UUID, 503 sans config.
- [ ] **Étape 5 : régénérer le contrat** — `npx nx run-many -t openapi generate` ; `createGoogleWalletSaveLink`
      apparaît dans `libs/api/contract/openapi.json` et `libs/api/client-ts`.
- [ ] **Étape 6 : vérifier** — `npx nx test api` et `npx nx build api` : PASS.
- [ ] **Étape 7 : commit** — `feat(api): add cards to Google Wallet and keep them in sync`

### Tâche 5 : bouton « Ajouter à Google Wallet » sur la carte web

**Fichiers :**

- Créer : `libs/loyalty-card/ui-card/src/lib/google-wallet-button/google-wallet-button.ts` (+ `.scss`, `.spec.ts`),
  `apps/loyalty-card/public/google-wallet/fr-add-to-google-wallet.svg` (badge officiel français téléchargé depuis
  les règles de marque Google Wallet, sans retouche)
- Modifier : `libs/loyalty-card/ui-card/src/index.ts`, `apps/loyalty-card/src/app/card/card-page.ts` (+ `.scss`,
  `.spec.ts`), `apps/loyalty-card/src/app/card/card.resolver.ts` (exporter `API_CARD_TOKEN` ou le déplacer dans
  `card-resolution.ts`)

**Interfaces :**

- Consomme : `createGoogleWalletSaveLink` du client TS (Tâche 4).
- Produit : `<lc-google-wallet-button>` — `busy = input(false)`, `error = input<string | null>(null)`,
  `add = output<void>()` ; un `<button type="button">` avec `aria-label="Ajouter à Google Wallet"`, l'image du badge
  (`NgOptimizedImage`, `alt=""`), `disabled` + texte « Préparation de votre carte… » si `busy`, message d'erreur en
  `role="alert"`.

- [ ] **Étape 1 : tests du composant** — clic → `add` émis ; `busy` → bouton désactivé et texte de préparation ;
      `error` → `role="alert"` avec le message.
- [ ] **Étape 2 : implémenter le composant** (présentation pure, aucun service).
- [ ] **Étape 3 : tests de `CardPage`** — carte `demo-pizzapero` → pas de bouton ; carte UUID sur un navigateur
      Android simulé → bouton, clic → `createGoogleWalletSaveLink` appelé avec le token puis `location.assign(saveUrl)`
      (via `DOCUMENT`) ; échec de l'appel → message d'erreur ; user agent iPhone → pas de bouton ; avant
      `afterNextRender` (rendu serveur) → pas de bouton.
- [ ] **Étape 4 : implémenter dans `CardPage`** — `walletAvailable = signal(false)` passé à `true` dans
      `afterNextRender` si la carte est une carte API et que `navigator.userAgent` ne correspond pas à
      `/iPhone|iPad|iPod/` ; `busy` / `error` en signaux ; bouton placé sous la carte.
- [ ] **Étape 5 : vérifier** — `npx nx test loyalty-card`, `npx nx test loyalty-card-ui-card`,
      `npx nx lint loyalty-card` : PASS ; `npx nx e2e loyalty-card-e2e` : PASS (contrôle axe inchangé).
- [ ] **Étape 6 : commit** — `feat(loyalty-card): add to Google Wallet button`

### Tâche 6 : documentation et recette sur émulateur

**Fichiers :**

- Modifier : `README.md` (section « Google Wallet (test) »), `.gitignore` (`*.service-account.json`, `.secrets/`)

- [ ] **Étape 1 : rédiger la section README** — pas à pas de la spec : compte émetteur (console Google Pay &
      Wallet), projet Google Cloud + API Google Wallet + compte de service + clé JSON rangée dans `.secrets/` (ignoré) ou
      hors du dépôt, lien compte de service ↔ émetteur, comptes testeurs ; lancement :
      `cloudflared tunnel --url http://localhost:3000` puis
      `GOOGLE_WALLET_ISSUER_ID=… GOOGLE_WALLET_CREDENTIALS_FILE=… PUBLIC_API_URL=https://….trycloudflare.com npx nx serve api` ;
      émulateur : `sdkmanager "system-images;android-36;google_apis_playstore;arm64-v8a"`, `avdmanager create avd -n
wallet_test …`, connexion au compte testeur, code de verrouillage, installation de Google Wallet, site carte sur
      `http://10.0.2.2:4300`, app Flutter lancée avec `--dart-define=WEB_URL=http://10.0.2.2:4300` ; préfixe
      « [TEST ONLY] » attendu en mode démo ; secours : ouvrir le lien sur ordinateur, carte visible sur wallet.google.com.
- [ ] **Étape 2 : recette manuelle** (avec l'utilisateur, qui fournit le compte Google) : scénario de la section
      Intention de la spec — 2 coches → ajout → « 2 / 10 » ; 3 coches → « 5 / 10 » sans action ; redémarrage de l'API
      avec une nouvelle adresse de tunnel → la carte affiche toujours son image. Noter le résultat dans la PR, avec une
      capture si possible.
- [ ] **Étape 3 : commit** — `docs: set up and test Google Wallet locally`

### Tâche 7 : vérification finale

- [ ] **Étape 1 :** `npx nx affected -t lint test build` : PASS.
- [ ] **Étape 2 :** `git status` propre ; aucun fichier de clé dans l'historique (`git log -p | grep -c "PRIVATE KEY"`
      → `0`, hors clés générées dans les tests à l'exécution).
