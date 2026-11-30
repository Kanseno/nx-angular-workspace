# Carte de fidélité dans Google Wallet (test de faisabilité) — design

Date : 2026-11-30 · Taille : projet (API + site carte + configuration Google) · Suite de
[`2026-11-29-qr-coches-design.md`](2026-11-29-qr-coches-design.md) (QR de coches, cartes clients).

## Intention

Vérifier, avant d'en faire une fonctionnalité, qu'une carte de fidélité **Google Wallet** peut afficher des **coches
qui se remplissent** à chaque scan de QR, aux couleurs du restaurant, et juger le rendu sur un vrai téléphone Android
(ou un émulateur avec Play Store). Le Wallet apporte au client une carte toujours dans son téléphone, sans app à
installer ; la carte web (animée en Rive) reste l'endroit du moment « waouh ».

Réussite : sur un émulateur Android (image Play Store) connecté à un compte testeur, le restaurateur (app Flutter) génère
un QR de 2 coches, le client le scanne et arrive sur sa carte web, appuie sur « Ajouter à Google Wallet », enregistre
la carte Le Fournil : elle montre une image avec 2 coches remplies sur 10 et le compteur « 2 / 10 ». Un 2ᵉ QR de 3
coches scanné depuis le même navigateur met la carte Wallet à jour (image 5/10, « 5 / 10 ») sans action du client.
La carte Wallet survit à un redémarrage de l'API.

## Objectifs

- API : modèle de carte Google (`LoyaltyClass`) pour Le Fournil, carte Google (`LoyaltyObject`) par carte client, lien
  d'ajout signé, mise à jour de la carte Google à chaque crédit de coches.
- API : génération de l'image « N coches sur M » à partir du thème du restaurant, servie sur une URL publique.
- API : cartes clients persistées en SQLite (elles vivent aujourd'hui en mémoire).
- Web : bouton officiel « Ajouter à Google Wallet » sur la carte `/card/:token` d'une vraie carte (pas les `demo-*`).
- Doc : mise en place pas à pas (console Google, compte de service, testeurs, tunnel, émulateur Play Store).

## Non-objectifs

- Apple Wallet (chantier suivant si le test convainc).
- Pizzapéro ou plusieurs restaurants : **Le Fournil uniquement** (choix de l'utilisateur), l'app mobile ne change pas.
- Scan de la carte Wallet par le restaurateur (QR client sur la carte), remise à zéro après 10/10, utilisation de la
  récompense.
- Messages / notifications personnalisés, géolocalisation.
- Validation de publication par Google (on reste en mode démo, cartes préfixées « [TEST ONLY] »), mise en production.

## Anti-objectifs

- **Aucune notion d'argent** : ni solde en euros, ni crédit monétaire ; uniquement des coches (`loyaltyPoints` en
  texte « N / M », jamais `money`).
- Un scan de QR qui échoue ou ralentit parce que Google est injoignable : la mise à jour Wallet est un effet secondaire.
- Une clé de compte de service commitée, ou loggée.
- Casser l'existant : CI sans identifiants Google (fonction désactivée, tests verts), cartes `demo-*`, contrat OpenAPI
  → clients générés committés, usage unique des QR (y compris deux scans simultanés).

## Contraintes

- Google doit télécharger le logo et l'image des coches : **URL publique en HTTPS**. En local, l'API est exposée par
  un tunnel Cloudflare rapide (`cloudflared tunnel --url http://localhost:3000`, gratuit, sans compte) dont l'adresse
  change à chaque lancement et est passée à l'API par `PUBLIC_API_URL`.
- Mode démo Google : seuls les comptes testeurs (ou admins/développeurs du compte émetteur) peuvent enregistrer la carte.
- Google Wallet n'existe pas sur iPhone. Sur ordinateur, le lien d'ajout enregistre la carte sur le compte Google
  (consultable sur wallet.google.com) : solution de secours pour voir le rendu.
- Contrat OpenAPI d'abord (DTO Nest + `operationId`, puis `npx nx run-many -t openapi generate`, tout committé ensemble).
- Angular 22 zoneless, SSR, WCAG AA ; libs taggées ; `platform:node` pour l'API.

## Approches envisagées

1. **L'API génère les images et un tunnel les rend publiques** — **retenue par l'utilisateur** : c'est le
   fonctionnement qu'il faudrait en production, et le test valide aussi la génération d'images à partir du thème.
   Coût : un tunnel à lancer, et une remise à jour des cartes Google au démarrage puisque l'adresse change.
2. Images pré-générées, commitées et servies par GitHub (dépôt public) — pas de tunnel, mais non représentatif (changer
   le thème impose de régénérer puis pousser) et GitHub détourné en hébergeur d'images.
3. Déployer l'API (Cloud Run, Fly.io…) — le plus réaliste, mais ouvre un chantier de mise en ligne hors du cadre.

## Conception

### Configuration (API)

Variables d'environnement, toutes facultatives : si l'une des trois premières manque, la fonction Wallet est
**désactivée** (log d'information au démarrage, endpoint en 503), le reste de l'API fonctionne comme aujourd'hui.

| Variable                         | Rôle                                                                                             |
| -------------------------------- | ------------------------------------------------------------------------------------------------ |
| `GOOGLE_WALLET_ISSUER_ID`        | Identifiant du compte émetteur (console Google Pay & Wallet).                                    |
| `GOOGLE_WALLET_CREDENTIALS_FILE` | Chemin du fichier JSON du compte de service, **hors du dépôt**. Jamais loggé.                    |
| `PUBLIC_API_URL`                 | Adresse publique HTTPS de l'API (tunnel), sans `/api`, ex. `https://xxx.trycloudflare.com`.      |
| `WEB_URL`                        | Adresse du site carte pour le lien « Voir ma carte » (défaut `http://localhost:4300`).           |

### Cartes clients persistées

Table `cards` dans la base SQLite existante (`merchants.sqlite`) : `token` (clé), `merchant_id`, `stamps`,
`google_wallet` (0/1 : une carte Google a été créée), `created_at`, `updated_at`. `StampsService` lit et écrit les
cartes via un repository ; les **codes QR restent en mémoire** (durée de vie 5 min). `node:sqlite` étant synchrone,
`redeem` reste sans `await` entre vérification et marquage du code : l'usage unique est préservé.

### Image des coches

- `GET /api/wallet/images/{merchantId}/{stamps}.png?v={version}` — hors contrat OpenAPI (comme les logos), lu par Google.
- PNG 1032 × 336 (format recommandé pour l'image principale d'une carte Google), généré à partir d'un modèle SVG :
  fond `colors.background`, `stampsRequired` emplacements (2 rangées de 5 pour 10), remplis en `colors.primary` avec
  une coche `colors.onPrimary`, vides en `colors.stampEmpty`. Pas de texte dans l'image (le compteur est un champ
  Google, l'image a une description accessible).
- `version` dérivée de `updatedAt` du restaurant : changer le thème change l'URL, donc l'image est mise en cache
  indéfiniment (`Cache-Control: public, max-age=31536000, immutable`), et un cache mémoire évite de redessiner.
- 404 si restaurant inconnu/inactif ou `stamps` hors de `0..stampsRequired`.

### Google Wallet

- **Modèle de carte** (`LoyaltyClass`), id `${issuerId}.fournil` : `issuerName` = nom du restaurant,
  `programName` « Carte fidélité », `programLogo` = logo du restaurant via `PUBLIC_API_URL`,
  `hexBackgroundColor` = `colors.background`, `reviewStatus: 'UNDER_REVIEW'`. Créé ou mis à jour au démarrage de
  l'API (si la fonction est active) et avant de créer une carte client.
- **Carte client** (`LoyaltyObject`), id `${issuerId}.${cardToken}`, `state: 'ACTIVE'` :
  - `loyaltyPoints` : `label` « Coches », `balance.string` « N / M » ;
  - `heroImage` : l'URL de l'image des coches, `contentDescription` « N coches sur M » ;
  - `textModulesData` : « Récompense » → « {stampsRequired} coches = {rewardName} » ;
  - `linksModuleData` : « Voir ma carte » → `${WEB_URL}/card/{token}` ;
  - pas de `barcode` (le scan de la carte par le restaurateur est hors périmètre).
- **Lien d'ajout** : `POST /api/cards/{token}/google-wallet` (operationId `createGoogleWalletSaveLink`) → 201
  `{ saveUrl }`. Crée le modèle et la carte Google si besoin (idempotent : une carte déjà créée est réutilisée),
  marque `google_wallet = 1`, renvoie `https://pay.google.com/gp/v/save/{jwt}` avec un JWT RS256 signé par la clé du
  compte de service : `{ iss: client_email, aud: 'google', typ: 'savetowallet', payload: { loyaltyObjects: [{ id }] } }`
  (référence à l'objet déjà créé, donc jeton court). 404 carte inconnue, 503 fonction désactivée, 502 erreur Google.
- **Mise à jour à chaque crédit** : après un `redeem` réussi sur une carte `google_wallet = 1` avec `added > 0`, l'API
  envoie un `PATCH` de la carte Google (compteur + image) **après** avoir répondu, sans bloquer : erreur loggée, jamais
  remontée au client.
- **Au démarrage** : si la fonction est active, mettre à jour le modèle et toutes les cartes `google_wallet = 1`
  (nouvelle adresse du tunnel dans les URLs d'images et de logo). Volume de démo : quelques cartes, séquentiel.

### Site carte (`apps/loyalty-card`)

- Sur `/card/:token`, pour une carte de l'API (token UUID, pas `demo-*`) : bouton officiel « Ajouter à Google Wallet »
  (badge fourni par Google, version française, respect de ses règles de marque), sous la carte.
- Au clic : appel `createGoogleWalletSaveLink` puis navigation vers `saveUrl` ; pendant l'appel, bouton désactivé et
  « Préparation de votre carte… » ; en erreur, message « Impossible d'ajouter la carte à Google Wallet pour le moment »
  (`role="alert"`), sans casser la page.
- Bouton masqué sur iPhone/iPad (détection côté navigateur, après hydratation) ; visible sur Android et ordinateur.
- Accessible : vrai `<button>` avec libellé « Ajouter à Google Wallet », focus visible, contraste conforme.

### Documentation (README, section « Google Wallet (test) »)

Pas à pas : créer le compte émetteur (console Google Pay & Wallet), le projet Google Cloud avec l'API Google Wallet et
un compte de service (clé JSON rangée hors du dépôt), lier le compte de service à l'émetteur, ajouter les comptes
testeurs ; lancer le tunnel et l'API avec les variables ; créer l'émulateur Play Store
(`system-images;android-36;google_apis_playstore;arm64-v8a`), s'y connecter avec le compte testeur, définir un code
de verrouillage, installer Google Wallet ; ouvrir le site carte depuis l'émulateur (`http://10.0.2.2:4300`) et lancer
l'app Flutter avec `WEB_URL` adapté.

### Tests

- API : rendu de l'image (signature PNG, dimensions, 404 hors bornes), construction des payloads Google (classe,
  objet, aucune valeur monétaire), JWT (claims, signature vérifiable avec la clé publique d'une clé de test générée
  dans le test), lien d'ajout idempotent, `redeem` qui réussit même si le client Google échoue, fonction désactivée →
  503, persistance des cartes (repository sur `:memory:`). Le client HTTP Google est simulé : aucun appel réel en CI.
- Web : bouton affiché pour une carte API, absent pour `demo-*` ; états chargement / erreur.
- Recette manuelle sur l'émulateur Play Store (scénario de la section Intention).

## Appels de Claude (non décidés par l'utilisateur, corrigeables)

- Persister les cartes en SQLite (indispensable pour que la carte Wallet reste valable après un redémarrage) ; codes
  QR toujours en mémoire.
- Tunnel Cloudflare rapide plutôt que ngrok (pas de compte), adresse passée par `PUBLIC_API_URL`.
- Fonction désactivée sans configuration (CI et dev sans compte Google inchangés).
- Compteur en texte « N / M » libellé « Coches » ; image sans texte ; texte de récompense dans un module de texte.
- Pas de code-barres sur la carte Google pour ce test.
- Mise à jour Google après la réponse du scan, en tâche de fond, sans réessai.
- Bouton masqué sur iOS, visible sur ordinateur (solution de secours wallet.google.com).
- Codes HTTP 503 / 502 et libellés des messages.

## Laissé au builder

- Bibliothèques : rendu SVG → PNG (`@resvg/resvg-js` conseillé, vérifier le binaire précompilé en CI Linux et sur
  macOS arm64 ; `sharp` en alternative), authentification Google (`google-auth-library` + `fetch` sur l'API REST
  `walletobjects.googleapis.com/walletobjects/v1`, plutôt que le gros paquet `googleapis`), signature du JWT
  (`node:crypto` ou `jsonwebtoken`). Vérifier les API via context7 (`/websites/developers_google_wallet`).
- Découpage des modules Nest (`wallet` à part, dépendant de `merchants` et `stamps`) et de la page web (composant du
  bouton dans `libs/loyalty-card/ui-card` s'il reste un composant de présentation pur).
- Dimensions recommandées par Google pour `programLogo` (le logo amorcé du Fournil est un PNG,
  `apps/api/src/assets/seed-logos/fournil.png` ; le redimensionner à la volée seulement si Google le refuse).
- Un changement de thème dans le backoffice n'est propagé aux cartes Google qu'au prochain crédit ou au prochain
  démarrage de l'API : suffisant pour le test.
- Le serveur de dev du site carte écoute déjà sur `0.0.0.0` avec `allowedHosts: true` : l'émulateur le joint via
  `10.0.2.2:4300`. Si Google refuse un lien `http://` dans « Voir ma carte », l'omettre plutôt que d'ouvrir un 2ᵉ tunnel.
- Éventuelle cible Nx pour le tunnel (`api:tunnel`) si elle simplifie la doc.
