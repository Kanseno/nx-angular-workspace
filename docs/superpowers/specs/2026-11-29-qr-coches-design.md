# QR code de coches (app restaurateur → carte client) — design

Date : 2026-11-29 · Taille : projet (API + mobile + web) · Suite de
[`2026-11-29-carte-fidelite-design.md`](2026-11-29-carte-fidelite-design.md) (parcours « le scan ajoute la coche »).
**Dépend de** [`2026-11-29-backoffice-restaurants-design.md`](2026-11-29-backoffice-restaurants-design.md) : ce chantier
démarre une fois le backoffice des restaurants livré (ordre choisi par l'utilisateur). Il réutilise sa ressource
`merchants` (SQLite, `GET /api/merchants/:id`), son proxy `/api`, `API_URL` côté SSR et le résolveur asynchrone de
`/card/:token`.

## Intention

**Démo de bout en bout** du geste en caisse : dans l'app Flutter (iOS + Android), le restaurateur choisit un nombre de
coches, génère un QR code et le présente ; le client le scanne avec l'appareil photo de son téléphone, arrive sur le
site carte (`apps/loyalty-card`) et voit sa carte avec les nouvelles coches. Le restaurateur voit sur son écran que le
QR a été scanné.

Réussite : sur deux téléphones (ou un simulateur + un téléphone) sur le même réseau, on génère un QR pour 2 coches, on
le scanne, la carte du client s'ouvre avec 2 coches ; un 2ᵉ QR scanné depuis le même navigateur ajoute aux mêmes cartes ;
rescanner un QR déjà utilisé ou expiré affiche un message clair ; l'app passe à « Scanné ✓ ».

## Objectifs

- API : codes à **usage unique** (UUID v4) émis à la demande, avec expiration, consommés par le client ; cartes clients.
- Mobile : écran « Le Fournil » → sélecteur 1–5 coches → QR plein écran avec compte à rebours → « Scanné ✓ » / « Expiré »
  → « Nouveau QR ».
- Web : route `/scan/:code` qui consomme le code et redirige vers `/card/<token>` ; `/card/:token` lit aussi les cartes de l'API.

## Non-objectifs

- Multi-commerçant, vraie connexion restaurateur, comptes clients (prévus plus tard).
- Persistance : tout est en mémoire, perdu au redémarrage de l'API (assumé pour la démo).
- Animations de nouvelle coche / victoire (chantier Rive, issue #15), remise à zéro après 10/10, encart « Sécurisez votre carte ».
- Scanner intégré à l'app mobile, déploiement / mise en production.

## Anti-objectifs

- Un QR rejouable : un code ne doit jamais créditer deux fois, même avec deux scans simultanés.
- Casser l'existant : les cartes simulées `demo-*` (utilisées par la démo Rive #15), le SSR de `/card/:token` (404 sur
  token inconnu), la chaîne contrat OpenAPI → clients générés committés (la CI échoue si `libs/api` diffère).
- Un QR illisible : contraste et taille suffisants, écran restaurateur lisible à bout de bras.

## Contraintes

- Contrat OpenAPI d'abord : DTO Nest + `@ApiOperation({ operationId })`, puis `npx nx run-many -t openapi generate`, API +
  contrat + clients committés ensemble (voir README, section API). Clients générés jamais édités à la main.
- Prérequis livrés par le backoffice : module Nest `merchants` (restaurant `fournil` amorcé, actif, `stampsRequired`
  = 10), lib `libs/loyalty-card/data-access-merchant`, proxy `/api` du site carte (dev server + `server.ts`), `API_URL`
  côté SSR, résolveur asynchrone (carte simulée → restaurant via l'API ; 404 si inconnu/inactif ; 503 si API injoignable).
  `MOCK_MERCHANT_THEMES` n'existe plus : le thème vient de l'API.
- Angular 22 zoneless, SSR, libs taggées, WCAG AA ; Flutter via FVM, cibles Nx `lint test build` (+ `build-ios`).
- Le téléphone du client doit joindre le site carte : l'URL de base du site encodée dans le QR est configurable côté
  mobile (`--dart-define=WEB_URL=…`, ex. IP LAN de la machine de dev), comme `API_URL` aujourd'hui.

## Approches envisagées

1. **Stockage en mémoire dans NestJS** — **retenue par l'utilisateur** : rien à installer, adapté à une démo, laisse
   le choix de la base au chantier multi-commerçant.
2. SQLite + ORM — persistant mais dépendances, migrations, config CI : trop lourd et fige un choix prématuré.
3. Code signé sans état (HMAC/JWT) — écarté : impossible de garantir l'usage unique sans mémoire (contraire à l'OTP UUID voulu).

Périmètre choisi par l'utilisateur : **A, de bout en bout** (plutôt que mobile + API seuls, ou une page « +N coches » sans carte).

## Conception

### API (`apps/api`, module `stamps`)

Commerce de démo unique, constante côté API : `DEMO_MERCHANT_ID = 'fournil'` (restaurant amorcé par le backoffice).
Le module `stamps` s'appuie sur le service `merchants` : créer un code ou une carte exige que le restaurant existe et
soit actif (sinon 404 `Restaurant indisponible`) ; le plafond d'une carte est son `stampsRequired`.

Un service en mémoire (`Map`) détient :

- **Codes** : `{ code: uuid, merchantId, stamps (1–5), expiresAt, status: 'pending' | 'redeemed', cardToken? }`. TTL 5 min.
- **Cartes** : `{ token: uuid, merchantId, stamps (0–stampsRequired) }`.

Endpoints (préfixe global `/api`) :

| Méthode | Chemin                       | operationId       | Rôle                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ------- | ---------------------------- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST    | `/stamp-codes`               | `createStampCode` | Corps `{ stamps: 1–5 }` (validé). Réponse 201 `{ code, stamps, expiresAt }`.                                                                                                                                                                                                                                                                                                                                                                                           |
| GET     | `/stamp-codes/{code}`        | `getStampCode`    | Statut (app) et restaurant du code (page de scan) : `{ code, merchantId, stamps, expiresAt, status: 'pending' \| 'redeemed' \| 'expired' }`. 404 si inconnu.                                                                                                                                                                                                                                                                                                           |
| POST    | `/stamp-codes/{code}/redeem` | `redeemStampCode` | Corps `{ cardToken?: uuid }`. Crée la carte si `cardToken` absent ou inconnu (pour ce commerce), ajoute les coches (plafond `stampsRequired`), marque le code utilisé. Réponse 200 `{ card: { token, merchantId, stamps }, added }`. Carte déjà pleine : le code est consommé, `added: 0` (pas d'erreur). 404 code inconnu, 410 expiré, 409 déjà utilisé. Vérification + marquage synchrones (pas d'`await` entre les deux) : un seul des deux scans simultanés gagne. |
| GET     | `/cards/{token}`             | `getCard`         | `{ token, merchantId, stamps }`. 404 si inconnu.                                                                                                                                                                                                                                                                                                                                                                                                                       |

Le statut `expired` est calculé à la lecture (pas de tâche de nettoyage ; purge opportuniste facultative). Le contenu
du QR n'est pas construit par l'API : elle renvoie le code, le client construit l'URL. CORS : le site appelle l'API via
son propre serveur ou proxy (voir Web), l'app mobile n'est pas soumise au CORS.

Tests : service (usage unique, expiration, plafond, carte pleine → `added: 0`, restaurant inactif, création/réutilisation
de carte) et contrôleur.

### Mobile (`apps/mobile`)

- Remplacer l'écran de démo Flutter (compteur) par l'app restaurateur ; garder l'indicateur `ApiStatus` discret.
- **Accueil du restaurant de démo** (restaurateur « connecté » simulé, pas d'écran de login) : nom lu via
  `GET /api/merchants/fournil` (client Dart), repli « Le Fournil » si l'appel échoue : sélecteur 1–5 coches (boutons
  − / + ou segments, défaut 1), bouton « Générer le QR code ».
- **Écran QR** : QR (`qr_flutter`) noir sur blanc, grand, centré, encodant `${WEB_URL}/scan/<code>` ; libellé « 2 coches » ;
  compte à rebours jusqu'à `expiresAt` ; luminosité non gérée (hors périmètre). Interrogation de `getStampCode` toutes
  les 2 s tant que l'écran est ouvert et le code `pending` : `redeemed` → « Scanné ✓ », `expired` → « QR expiré » ;
  dans les deux cas bouton « Nouveau QR » (retour à l'accueil). Arrêt de l'interrogation en quittant l'écran.
- Erreur réseau à la génération : message + réessayer.
- `WEB_URL` : `--dart-define=WEB_URL=…`, défaut aligné sur `defaultApiUrl` (10.0.2.2 / localhost + port du site carte).
  Documenter dans le README le lancement de démo sur appareil physique (IP LAN pour `API_URL` et `WEB_URL`).
- Accessibilité : `Semantics` sur le QR (« QR code pour 2 coches ») et sur le statut (live region).
- Tests widget : sélecteur, affichage du QR, passage à « Scanné ✓ » avec une API simulée.

### Web (`apps/loyalty-card`)

- Client API, proxy `/api` et `API_URL` SSR : déjà en place grâce au backoffice.
- **`/scan/:code`** (rendu client, `RenderMode.Client`) : lit le code (`getStampCode`) pour connaître son restaurant, lit le token de carte du commerce dans `localStorage`
  (clé par commerce, accès protégé par try/catch), appelle `redeemStampCode`, enregistre le token renvoyé, redirige
  vers `/card/<token>` (remplacement dans l'historique, pour que « retour » ne rejoue pas le scan). Pendant l'appel :
  « Ajout de vos coches… » ; erreurs : 409 « Ce QR code a déjà été utilisé », 410 « Ce QR code a expiré, demandez-en
  un nouveau », 404 / réseau « QR code invalide ou service indisponible ».
- **`/card/:token`** : le résolveur du backoffice garde les cartes simulées `demo-*` en priorité ; sinon il appelle
  `getCard`, puis le restaurant comme pour une carte simulée. 404 SSR conservé pour un token ou un restaurant inconnu,
  503 si l'API est injoignable.
- Après redirection depuis un scan, afficher un message « +N coches » (paramètre de navigation ou état de route) —
  sans animation Rive ; si `added: 0` parce que la carte est pleine : « Carte complète ».

## Appels de Claude (non décidés par l'utilisateur, corrigeables)

- Pas d'écran de connexion : commerce de démo fixe « Le Fournil ».
- 1–5 coches par QR, TTL 5 min, interrogation toutes les 2 s, plafond = `stampsRequired` du restaurant.
- Scan sur carte pleine : code consommé, `added: 0`, « Scanné ✓ » côté restaurateur, « Carte complète » côté client.
- Identification du client par token de carte dans le `localStorage` (pas de cookie : `/scan` est rendu côté client).
- Codes HTTP 404 / 409 / 410 et libellés des messages.
- `qr_flutter` pour dessiner le QR.

## Laissé au builder

- Structure fine des fichiers et des libs : extraire en lib `libs/loyalty-card/data-access-…` (`type:data-access`,
  `platform:web`) si le résolveur / la page de scan le justifient ; sinon rester dans l'app.
- Exposer le site carte sur le réseau local pour la démo sur appareil physique (`--host 0.0.0.0`, assouplir
  `security.allowedHosts` en dev) ; `WEB_URL` par défaut sur le port du site carte (4300 aujourd'hui — vérifier
  qu'il ne collisionne pas avec le port choisi pour le backoffice).
- Mise en page exacte des écrans Flutter (Material 3, lisible).
