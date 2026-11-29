# Backoffice des restaurants — design

Date : 2026-11-29 · Contexte : app carte de fidélité `apps/loyalty-card`, API NestJS `apps/api` (issue #6),
carte Rive à deux directions (issue #15).

## Intention

Un outil d'administration **pour le seul propriétaire de la solution**, pour gérer les restaurants (commerçants) sans
toucher au code : ajouter, supprimer, activer / désactiver, choisir le modèle de carte, modifier le nom et le logo.

Pourquoi maintenant : **démarrer vite**. Aujourd'hui les restaurants sont des mocks codés en dur
(`libs/loyalty-card/util-theme/src/lib/mock-merchant-themes.ts`) ; chaque ajout demande un commit.

Réussite : backoffice et API lancés en local, je crée un restaurant avec un logo et un modèle, je l'active, et la page
`/card/demo-<id>` (carte de démo, voir § 4) affiche son nom et son logo, **sans aucun commit**. Je le désactive (ou le
supprime) : la même page répond « carte introuvable » (404).

## Objectifs

- API : ressource `merchants` persistée (SQLite), endpoints admin CRUD + upload de logo, endpoint public de lecture
  d'un restaurant actif. Contrat OpenAPI et client TS régénérés.
- Nouvelle app Angular `apps/backoffice` : liste des restaurants, création, édition, activation, suppression.
- `apps/loyalty-card` lit le restaurant depuis l'API au lieu des mocks de thème.

## Non-objectifs

- Déploiement, hébergement, base hébergée, stockage cloud des logos : **tout tourne en local**.
- Authentification / rôles : un seul utilisateur, en local. Les endpoints admin sont regroupés sous `/admin` pour
  pouvoir y brancher un garde plus tard, mais aucun garde n'est implémenté.
- Édition des couleurs, de la récompense et du nombre de cases : valeurs par défaut à la création, non modifiables
  dans cette version (restent en base et dans l'API).
- Cartes clients en base : les cartes (token + nombre de tampons) restent des mocks dans `apps/loyalty-card`, mais
  référencent un `merchantId` stocké en base.
- Historique des modifications, pagination, recherche, export.
- Client Dart / app mobile : le client Dart est régénéré par la commande commune, sans usage dans l'app mobile.
- Rendu différencié par modèle dans la carte HTML : c'est l'issue #15 (Rive). Ici le modèle est stocké, exposé et
  transmis à la carte ; son rendu visuel viendra avec #15.

## Anti-objectifs

- Une page carte qui plante ou affiche un restaurant désactivé / supprimé.
- Une app carte dont le SSR échoue quand l'API est arrêtée : elle doit répondre proprement (erreur affichée, pas de
  crash du serveur Node).
- Mettre en place de l'infrastructure qui ne sert pas au local (Docker, ORM lourd, migrations complexes).
- Perdre l'accessibilité : le backoffice passe AXE / WCAG AA comme le reste.

## Contraintes

- Angular 22 zoneless, standalone, OnPush par défaut, SCSS, **Signal Forms**, SignalStore pour l'état
  (`docs/ai/*`). NestJS + contrat OpenAPI committé (`libs/api/contract/openapi.json`), clients générés via
  `npx nx run-many -t openapi generate`.
- Node 26 : SQLite via le module intégré **`node:sqlite`** (aucune dépendance). Vérifier son statut (stable /
  expérimental, flag éventuel) et que le bundler de l'API le laisse en externe.
- Logos : **PNG, JPEG ou WebP uniquement** (compatibles avec le runtime Rive de l'issue #15), 1 Mo max (mon choix).
- Libs taggées `scope:*`, `type:*`, `platform:web|node` ; cloisonnement web ↔ node.
- `npx nx affected -t lint test build` doit passer.

## Approches envisagées

1. **Nouvelle app `apps/backoffice`** — **retenue par l'utilisateur** : outil admin séparé, qu'on pourra déployer ou
   protéger à part plus tard ; coûte le scaffolding d'une app (et de son e2e).
2. **Recycler `apps/shell`** (aujourd'hui page d'accueil Nx + statut d'API) : pas de nouvelle app, Store et routing
   déjà en place, mais rend flou le rôle de `shell`, présenté comme « l'app » du workspace.
3. **Fichier JSON écrit par l'API** au lieu d'une base : écarté, il faut gérer concurrence et identifiants à la main
   et migrer ensuite ; SQLite via `node:sqlite` ne coûte presque rien de plus.

Choix de portée faits avec l'utilisateur : **outil minimal**, **local uniquement** (pas d'auth), et **l'app carte
lit l'API dans ce chantier**.

## Conception

### 1. Modèle de données (table `merchants`)

| Champ                    | Type                        | Notes                                                                                |
| ------------------------ | --------------------------- | ------------------------------------------------------------------------------------ |
| `id`                     | texte, PK                   | slug généré à partir du nom à la création (`fournil`), suffixe si doublon ; immuable |
| `name`                   | texte, 1–80 car.            | titre du restaurant                                                                  |
| `template`               | `'premium' \| 'artisanale'` | modèle de carte (directions de l'issue #15)                                          |
| `active`                 | booléen                     | `false` à la création (mon choix : on active quand le logo est prêt)                 |
| `logoFile`               | texte, nullable             | nom du fichier stocké, ex. `fournil-3f2a9c.webp`                                     |
| `rewardName`             | texte                       | défaut « Une récompense offerte »                                                    |
| `stampsRequired`         | entier                      | défaut `DEFAULT_STAMPS_REQUIRED` (10)                                                |
| `colors`                 | JSON (6 couleurs hex)       | défaut : palette d'un des mocks existants (Fournil), mon choix                       |
| `createdAt`, `updatedAt` | texte ISO                   |                                                                                      |

- Emplacement : dossier de données `API_DATA_DIR` (défaut `apps/api/.data/`, ignoré par git) contenant
  `merchants.sqlite` et `logos/`.
- Création du schéma au démarrage (`CREATE TABLE IF NOT EXISTS`), **amorçage** des deux restaurants existants
  (`fournil`, `lumiere`, mêmes ids, noms, couleurs, récompenses, cases que les mocks, `template` `artisanale` /
  `premium`, actifs) si la table est vide. Leurs logos SVG actuels ne sont pas importés (format refusé) : ils démarrent
  sans logo (voir § 4 pour le repli).

### 2. API (NestJS, module `merchants`)

Endpoints admin (préfixe global `/api` existant) :

- `GET /api/admin/merchants` — liste complète (actifs et inactifs), triée par nom.
- `POST /api/admin/merchants` — `{ name, template }` → 201 + restaurant créé (valeurs par défaut pour le reste).
- `GET /api/admin/merchants/:id` — un restaurant, 404 sinon.
- `PATCH /api/admin/merchants/:id` — partiel `{ name?, template?, active? }` → 200.
- `DELETE /api/admin/merchants/:id` — suppression définitive (ligne + fichier logo) → 204.
- `PUT /api/admin/merchants/:id/logo` — `multipart/form-data`, champ `file` ; type et taille validés (415 / 413) ;
  remplace l'ancien fichier (nom avec hash pour casser le cache) → 200 + restaurant.
- `DELETE /api/admin/merchants/:id/logo` — retire le logo → 200.

Endpoint public :

- `GET /api/merchants/:id` — **uniquement si `active`** ; sinon 404 (inactif et inexistant indiscernables).

Fichiers :

- `GET /api/merchant-logos/:file` — sert les logos (statique sur `API_DATA_DIR/logos`), cache long.

Représentation `Merchant` dans le contrat : `{ id, name, template, active, logoUrl | null, rewardName,
stampsRequired, colors, createdAt, updatedAt }`, où `logoUrl` est un **chemin relatif** (`/api/merchant-logos/…`) pour
rester servable derrière les proxys des deux apps. Le public renvoie le même schéma (ou un sous-ensemble, au choix du
builder).

Validation via DTO + `ValidationPipe` existant ; erreurs au format Nest par défaut (`{ statusCode, message }`).
Concurrence : dernier qui écrit gagne (un seul utilisateur).

Après modification : `npx nx run-many -t openapi generate`, contrat et clients committés.

### 3. App `apps/backoffice` (Angular)

Générée avec `@nx/angular:application` (esbuild, SCSS, routing, **sans SSR**), e2e Playwright `apps/backoffice-e2e`.
Dev server sur un port libre (4300 est déjà pris par loyalty-card) avec **proxy `/api` → API locale** (pas de CORS).

Libs (scope `backoffice`, `platform:web`) :

- `libs/backoffice/data-access-merchants` — `MerchantsStore` (SignalStore, `withEntities<Merchant>`, statut de
  requête explicite), appels via `libs/api/client-ts`.
- `libs/backoffice/feature-merchants` — routes lazy : liste et formulaire (création / édition), fournit le store.
- `libs/backoffice/ui-merchants` — composants de présentation : tableau des restaurants, formulaire
  (Signal Forms), champ logo avec aperçu, dialogue de confirmation.

Écrans (interface en français) :

```
Restaurants                                [+ Ajouter]
┌──────┬──────────────────────┬────────────┬────────┬───────────────────┐
│ Logo │ Nom                  │ Modèle     │ Actif  │                   │
├──────┼──────────────────────┼────────────┼────────┼───────────────────┤
│ [ ]  │ Le Fournil d'Élise   │ Artisanale │ [on ]  │ Modifier Supprimer│
│ [ ]  │ Café Lumière         │ Premium    │ [on ]  │ Modifier Supprimer│
└──────┴──────────────────────┴────────────┴────────┴───────────────────┘
```

- **Liste** (`/restaurants`, route par défaut) : interrupteur « Actif » qui enregistre immédiatement (état en cours
  désactivé pendant l'appel, retour en arrière + message en cas d'erreur). États vide, chargement, erreur (« API
  injoignable »).
- **Ajouter** (`/restaurants/nouveau`) : nom (obligatoire, ≤ 80), modèle (radio Premium / Artisanale), logo optionnel.
  Création puis upload du logo s'il y en a un, retour à la liste.
- **Modifier** (`/restaurants/:id`) : mêmes champs + interrupteur actif ; logo : remplacer / retirer, aperçu.
  Validation client sur type (PNG/JPEG/WebP) et taille (1 Mo), la validation serveur reste la référence.
- **Supprimer** : dialogue de confirmation (`<dialog>` natif, focus géré) rappelant le nom et que les cartes
  associées ne s'afficheront plus.

Pas de Store global NgRx dans cette app (pas d'état transverse) : uniquement le SignalStore de la feature.

### 4. Intégration `apps/loyalty-card`

- `MerchantTheme` gagne `template: 'premium' | 'artisanale'` et un logo **optionnel** ; repli sur un logo par défaut
  neutre (`public/merchants/default.svg`, mon choix) quand il est absent. Les SVG Fournil / Lumière actuels peuvent
  rester dans `public/` comme replis de démo, mais ne sont plus référencés par les données.
- Nouvelle lib `libs/loyalty-card/data-access-merchant` (`platform:web`) : récupère `GET /api/merchants/:id` via
  le client TS et mappe vers `MerchantTheme` (logo affiché en 64×64, `object-fit: contain`).
- Les mocks de cartes gardent `{ token, merchantId, stamps }` ; le resolver devient asynchrone : carte mock → appel
  API → `CustomerCard`.
- **Token de démo générique** (choix de l'utilisateur) : un token `demo-<merchantId>` qui ne correspond à aucune carte
  mock explicite résout une carte de démo à **3 tampons** pour ce restaurant, s'il est actif. Les tokens mock existants
  (`demo-fournil`, `demo-fournil-complete`, `demo-lumiere`) gardent la priorité et leur comportement actuel. Conséquence
  acceptée : tout restaurant actif est visible via une URL devinable (sans gravité en local). Restaurant introuvable / inactif → même chemin que le token inconnu (404 SSR, page « carte
  introuvable »). API injoignable → page d'erreur (status 503 côté SSR), sans crash du serveur.
- SSR : l'URL de l'API côté serveur vient de `API_URL` (défaut `http://localhost:3000`) ; côté navigateur, chemins
  relatifs `/api/...` (logos, navigation client) servis par le **proxy du dev server** Angular (`nx serve`). Mon choix :
  `server.ts` (serveur Express de production) n'est pas modifié, puisque tout tourne en local. Transfert de la réponse SSR au
  client via le cache de transfert HTTP d'Angular (pas de double appel à l'hydratation).
- Les mocks `MOCK_MERCHANT_THEMES` sont retirés de la lib util-theme (ou réservés aux tests).

### 5. Démarrage local

- Commandes documentées dans le README (section backoffice) : `npx nx serve api`, `npx nx serve backoffice`,
  `npx nx serve loyalty-card`.
- Tests : unitaires sur le service `merchants` de l'API (base SQLite en mémoire), le store, le mapping vers
  `MerchantTheme`, le resolver.
- **E2E et CI** (mon choix) : la CI (`ci`, check requis sur `main`) lance `e2e` des projets affectés. Les configs
  Playwright de `loyalty-card-e2e` et `backoffice-e2e` démarrent **aussi l'API** (`webServer` multiple) avec un
  `API_DATA_DIR` temporaire, donc base amorcée avec Fournil et Lumière : les tests existants de la carte
  (`/card/demo-fournil` → 200, token inconnu → 404) restent valides. E2E backoffice minimal : création d'un restaurant →
  apparaît dans la liste ; activation → `/card/demo-<id>` répond 200 côté API publique.

## Laissé au builder

- Choix de bibliothèque d'upload (`FileInterceptor` de `@nestjs/platform-express` déjà installé), forme exacte des DTO.
- Découpage exact des composants UI et des fichiers, style visuel (sobre, lisible).
- Port du backoffice, détails de config proxy.
