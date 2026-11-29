# New Nx Repository

<a alt="Nx logo" href="https://nx.dev" target="_blank" rel="noreferrer"><img src="https://raw.githubusercontent.com/nrwl/nx/master/images/nx-logo.png" width="45"></a>

✨ Your new, shiny [Nx workspace](https://nx.dev) is ready ✨.

[Learn more about this workspace setup and its capabilities](https://nx.dev/docs/technologies/typescript/introduction?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects) or run `npx nx graph` to visually explore what was created. Now, let's get you up to speed!

🚀 If you haven't connected to Nx Cloud yet, [complete your setup here](https://cloud.nx.app/get-started). Get faster builds with remote caching, distributed task execution, and self-healing CI. [See how your workspace can benefit](#nx-cloud).

## Carte fidélité (app web publique, SSR/SSG)

App Angular `apps/loyalty-card` (tags `scope:loyalty-card`, `type:app`, `platform:web`) : le client scanne un QR code en
caisse et arrive sur sa carte. Le code de la carte vit dans des libs :

- `libs/loyalty-card/util-theme` : modèle `MerchantTheme`, conversion en variables CSS `--lc-color-*`, calcul de
  contraste WCAG ; thèmes de test dans `@nx-angular-workspace/loyalty-card-util-theme/testing` (specs uniquement).
- `libs/loyalty-card/ui-card` : composants de présentation `<lc-loyalty-card>` et `<lc-rive-card>`.
- `libs/loyalty-card/data-access-merchant` : lecture des restaurants actifs via l'API (`MerchantApi`).

Rendu par route (`apps/loyalty-card/src/app/app.routes.server.ts`) : `/` et `/mentions-legales` sont prérendus au build
(SSG) ; `/card/:token` est rendu par le serveur à chaque requête (SSR). Le restaurant vient de l'API
(`GET /api/merchants/:id`) : token inconnu, restaurant inactif ou supprimé → 404 « Carte introuvable » ; API
injoignable → 503 « Service momentanément indisponible ». Le serveur appelle `API_URL` (défaut
`http://localhost:3000`) ; le navigateur passe par le proxy `/api` du dev server (`apps/loyalty-card/proxy.conf.json`).
Cartes de démo (tokens mock) : `/card/demo-fournil`, `/card/demo-lumiere`, `/card/demo-fournil-complete`,
`/card/demo-pizzapero`, et `/card/demo-<id>` (3 tampons) pour **n'importe quel restaurant actif**. `?demo` affiche la
barre de démo.

```sh
npx nx serve loyalty-card         # dev (SSR inclus), http://localhost:4300
npx nx build loyalty-card         # dist/apps/loyalty-card/{browser,server}
npx nx serve-ssr loyalty-card     # serveur Node de production, http://localhost:4300
npx nx e2e loyalty-card-e2e       # Playwright (390x844 + desktop, contrôle axe WCAG AA), démarre aussi l'API
```

En production, le serveur n'accepte que les hôtes déclarés (protection SSRF d'Angular SSR) : définir
`NG_ALLOWED_HOSTS=<domaine>` (liste séparée par des virgules) et `PORT`, puis lancer
`node dist/apps/loyalty-card/server/server.mjs`.

## Flutter (app mobile iOS + Android)

L'app mobile `apps/mobile` est un projet Flutter piloté par Nx grâce au plugin local
[`tools/nx-flutter`](tools/nx-flutter) : chaque `pubspec.yaml` devient un projet Nx, et les dépendances `path:`
entre packages Dart alimentent le graphe (`nx affected`). Design : [docs/superpowers/specs/2026-11-29-flutter-nx-design.md](docs/superpowers/specs/2026-11-29-flutter-nx-design.md).

### Version du SDK

Flutter est figé dans [`.fvmrc`](.fvmrc) (actuellement **3.50.1**). C'est la seule source de vérité : FVM l'utilise en
local, la CI la lit via `subosito/flutter-action`. Pour monter de version, changer `.fvmrc` (`fvm use <version>`) et
c'est tout. Les cibles passent par `tools/nx-flutter/bin/flutter`, qui utilise FVM s'il est installé et échoue si le
`flutter` du PATH n'a pas la version attendue.

### Installer l'environnement (macOS)

```sh
brew install fvm cocoapods openjdk@17
brew install --cask android-commandlinetools
fvm install                      # installe la version de .fvmrc

# Android : SDK, émulateur, licences
export ANDROID_HOME=/opt/homebrew/share/android-commandlinetools
sdkmanager "platform-tools" "platforms;android-36" "build-tools;36.0.0" "emulator" \
  "system-images;android-36;google_apis;arm64-v8a"
yes | sdkmanager --licenses
avdmanager create avd -n nx_mobile -k "system-images;android-36;google_apis;arm64-v8a" -d pixel_8
fvm flutter config --android-sdk "$ANDROID_HOME" \
  --jdk-dir /opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home

# iOS : Xcode (App Store) + runtime simulateur
xcodebuild -downloadPlatform iOS

fvm flutter doctor               # Flutter, Android toolchain et Xcode doivent être ✓
```

### Commandes

| Commande                               | Effet                                                            |
| -------------------------------------- | ---------------------------------------------------------------- |
| `npx nx run mobile:run -- -d <device>` | Lance l'app (`fvm flutter devices` pour les ids)                 |
| `npx nx build mobile`                  | APK Android release (`build/app/outputs`)                        |
| `npx nx build-ios mobile`              | Build iOS non signé (macOS uniquement)                           |
| `npx nx test mobile`                   | `flutter test`                                                   |
| `npx nx lint mobile`                   | `flutter analyze`                                                |
| `npx nx run mobile:format`             | Vérifie `dart format` (corriger : `fvm dart format apps/mobile`) |

`lint`, `format`, `test`, `build` et `build-ios` sont en cache Nx (local et Nx Cloud). En CI, la job `ci` (Linux)
exécute `lint format test build` sur les projets affectés, la job `ios` (macOS) exécute `build-ios`.

### Créer une nouvelle app ou lib Dart

```sh
# App
fvm flutter create --platforms=ios,android --org dev.kanseno --project-name <nom> apps/<nom>
# Lib (package Dart/Flutter)
fvm flutter create --template=package libs/<scope>/<type>-<nom>
```

Puis ajouter un `project.json` à côté du `pubspec.yaml` pour les tags, et exclure le dossier de Prettier
(`.prettierignore`) :

```json
{
  "name": "<nom>",
  "tags": [
    "scope:<domaine>",
    "type:<app|feature|ui|data-access|util>",
    "platform:dart"
  ]
}
```

Une app consomme une lib via une dépendance `path:` dans son `pubspec.yaml`
(`my_lib: { path: ../../libs/<scope>/<type>-<nom> }`) : Nx la détecte et `nx affected` reconstruit l'app quand la lib
change.

## Backoffice des restaurants (outil local)

App Angular `apps/backoffice` (sans SSR, tags `scope:backoffice`, `type:app`, `platform:web`) pour créer, supprimer,
activer / désactiver les restaurants, choisir leur modèle de carte et modifier nom et logo. Aucune authentification :
**outil local uniquement**.

- `libs/backoffice/feature-merchants` : routes `/restaurants`, `/restaurants/nouveau`, `/restaurants/:id`.
- `libs/backoffice/data-access-merchants` : `MerchantsStore` (SignalStore, appels via le client TS généré).
- `libs/backoffice/ui-merchants` : tableau, formulaire (Signal Forms), champ logo, dialogue de confirmation.
- `libs/backoffice/util-merchants` : types et règles partagés (nom ≤ 80 caractères, logo PNG/JPEG/WebP ≤ 1 Mo).

```sh
npx nx serve api            # http://localhost:3000/api (données dans API_DATA_DIR, défaut apps/api/.data/)
npx nx serve backoffice     # http://localhost:4400 — /api proxifié vers :3000
npx nx serve loyalty-card   # http://localhost:4300 — /card/demo-<id> d'un restaurant actif
npx nx e2e backoffice-e2e   # démarre l'API sur une base neuve (tmp/api-e2e) et le backoffice
```

Données : SQLite (`node:sqlite`, intégré à Node 26) et logos dans `API_DATA_DIR` (`merchants.sqlite` + `logos/`,
ignoré par git). Base vide au démarrage → amorçage avec Le Fournil d'Élise, Café Lumière et Pizzapéro (actifs, avec
leur logo). Supprimer le dossier repart de cet état. Un restaurant créé est **inactif** : l'activer le rend visible
sur `/card/demo-<id>`.

Les e2e (`loyalty-card-e2e`, `backoffice-e2e`) lancent `api:serve-e2e` sur le port 3000 : arrêter une API de dev
déjà lancée avant de les exécuter, sinon elle est réutilisée avec ses données.

## Démo QR de coches (app restaurateur → carte client)

L'app Flutter (`apps/mobile`) joue le restaurateur de démo **Le Fournil** (pas de connexion) : il choisit 1 à 5 coches
et génère un QR code **à usage unique** (valable 5 min). Le client le scanne avec l'appareil photo de son téléphone,
arrive sur `/scan/<code>` du site carte, qui crédite sa carte et le redirige vers `/card/<token>` (« +N coches ») ;
l'app passe à « Scanné ✓ ». Le token de la carte est gardé dans le `localStorage` du navigateur (clé
`lc.card.<restaurant>`) : un 2ᵉ QR scanné depuis le même navigateur crédite la même carte.

API (module `stamps`) : `POST /api/stamp-codes`, `GET /api/stamp-codes/{code}`, `POST /api/stamp-codes/{code}/redeem`
(404 inconnu, 409 déjà utilisé, 410 expiré), `GET /api/cards/{token}`. **Données en mémoire** : codes et cartes sont
perdus au redémarrage de l'API (la carte gardée par le navigateur est alors recréée au prochain scan).

Sur simulateur iOS / émulateur Android (le navigateur de la machine de dev scanne… en ouvrant l'URL) :

```sh
npx nx serve api
npx nx serve loyalty-card
npx nx run mobile:run -- -d <device>   # WEB_URL par défaut : localhost:4300 (iOS) / 10.0.2.2:4300 (Android)
```

Sur téléphones réels (même réseau Wi-Fi que la machine de dev, `<IP>` = son IP LAN, ex. `ipconfig getifaddr en0`) :

```sh
npx nx serve api                          # écoute sur toutes les interfaces, port 3000
npx nx run loyalty-card:serve:lan         # host 0.0.0.0, tous les hôtes acceptés — dev uniquement
npx nx run mobile:run -- -d <device> --dart-define=API_URL=http://<IP>:3000 --dart-define=WEB_URL=http://<IP>:4300
```

Déroulé : choisir 2 coches → « Générer le QR code » → scanner le QR avec le téléphone du client → la carte s'ouvre avec
« +2 coches » et l'app affiche « Scanné ✓ » → « Nouveau QR ». Rescanner le même QR affiche « Ce QR code a déjà été
utilisé » ; un QR non scanné à temps passe à « QR expiré ».

`serve:lan` désactive la vérification de l'en-tête `Host` du dev server (`allowedHosts: true`) : à n'utiliser que sur
un réseau de confiance, jamais pour la production (voir `NG_ALLOWED_HOSTS` plus haut).

## API NestJS & contrat OpenAPI

Le backend `apps/api` (NestJS) publie un contrat OpenAPI **versionné** : il est la source de vérité unique des clients
Angular et Flutter, générés et committés.

```
apps/api (Nest, DTO + @nestjs/swagger)
  └─ nx run api:openapi ──▶ libs/api/contract/openapi.json
                              ├─ nx run api-client-ts:generate   ──▶ libs/api/client-ts   ──▶ apps/shell
                              └─ nx run api-client-dart:generate ──▶ libs/api/client-dart ──▶ apps/mobile
```

| Projet            | Dossier                | Tags                                             | Contenu                                                 |
| ----------------- | ---------------------- | ------------------------------------------------ | ------------------------------------------------------- |
| `api`             | `apps/api`             | `scope:api`, `type:app`, `platform:node`         | Serveur NestJS (webpack, tests Vitest + swc)            |
| `api-contract`    | `libs/api/contract`    | `scope:api`, `type:util`, `platform:shared`      | `openapi.json` généré (ne pas éditer)                   |
| `api-client-ts`   | `libs/api/client-ts`   | `scope:api`, `type:data-access`, `platform:web`  | Client Angular `HttpClient` (`ng-openapi-gen`)          |
| `api-client-dart` | `libs/api/client-dart` | `scope:api`, `type:data-access`, `platform:dart` | Package Dart `api_client` (`openapi-generator`, `dart`) |

### Lancer en local

```sh
npx nx serve api      # http://localhost:3000/api — Swagger UI : http://localhost:3000/api/docs
                      # restaurants : /api/admin/merchants (backoffice), /api/merchants/:id (public, actifs)
npx nx serve shell    # http://localhost:4200 — /api est proxifié vers :3000 (apps/shell/proxy.conf.json)
npx nx run mobile:run -- -d <device>   # émulateur Android : 10.0.2.2:3000, simulateur iOS : localhost:3000
npx nx run mobile:run -- -d <device> --dart-define=API_URL=http://192.168.1.10:3000   # appareil physique
```

### Modifier l'API

1. Modifier le contrôleur ou les DTO dans `apps/api` (décorateurs `@ApiProperty`, `@ApiOkResponse`, et un
   `operationId` explicite via `@ApiOperation` : il donne le nom des fonctions/méthodes clientes).
2. Régénérer le contrat **et** les clients : `npx nx run-many -t openapi generate`.
3. Adapter `shell` / `mobile` si besoin, puis committer l'API, le contrat et les clients **dans le même commit**.

`nx affected` suit la chaîne `api → api-contract → clients → shell / mobile` : un changement de DTO relance lint, test
et build de tous les consommateurs. La CI régénère tout et **échoue si un fichier de `libs/api` diffère** du commit
(contrat ou client périmé, ou fichier généré non committé).

Pourquoi committer le code généré : les diffs de contrat et de clients sont relus en PR, `mobile` se construit sans
Java, et la CI peut détecter un oubli de régénération.

Prérequis : **Java 11+** pour `api-client-dart:generate` (`openapi-generator`, version figée dans `openapitools.json`) ;
la CI utilise Temurin 17. Le code généré (`libs/api/client-ts/src/lib/generated`, `libs/api/client-dart/lib`) ne
s'édite jamais à la main.

### Frontières entre plateformes

Les tags `platform:web` et `platform:node` interdisent (via `@nx/enforce-module-boundaries`) d'importer du code Nest
depuis Angular et inversement ; `platform:shared` est neutre, `platform:dart` documente le graphe (hors ESLint).

## CI et auto-merge

- `.github/workflows/ci.yml` : job `ci` (requis par le ruleset de `main`) et build iOS.
- `.github/workflows/auto-merge.yml` : active l'auto-merge (squash) sur chaque PR prête ; le merge attend les checks requis.

- `.github/workflows/close-merged-issues.yml` : toutes les 30 minutes, ferme les issues liées (`Closes #n`) des PR
  mergées depuis deux jours restées ouvertes (une issue rouverte à la main n'est pas refermée).

Par défaut, l'auto-merge utilise `GITHUB_TOKEN` : le merge est fait par `github-actions[bot]`, GitHub ne ferme alors pas
les issues liées et ne relance pas la CI sur `main`. Le workflow planifié ci-dessus rattrape la fermeture des issues
(délai de 30 minutes au plus), sans aucune configuration.

**Facultatif** : avec une **GitHub App**, le merge est fait au nom de l'App ; les issues se ferment immédiatement et la
CI tourne aussi sur `main`. Mise en place (une fois) :

1. **Créer l'App** : GitHub → Settings → Developer settings → GitHub Apps → New GitHub App. Nom libre
   (ex. `nx-angular-workspace-automerge`), URL de la page d'accueil : celle du dépôt, **Webhook décoché**.
   Permissions du dépôt : **Contents**, **Pull requests** et **Issues** en _Read and write_ (Metadata en lecture,
   automatique). « Only on this account ».
2. **Générer une clé privée** (bas de la page de l'App) : un fichier `.pem` est téléchargé.
3. **Installer l'App** sur ce dépôt uniquement (Install App → Only select repositories).
4. **Dans le dépôt** (Settings → Secrets and variables → Actions) :
   - variable `AUTO_MERGE_APP_CLIENT_ID` = le _Client ID_ de l'App ;
   - secret `AUTO_MERGE_APP_PRIVATE_KEY` = le contenu du `.pem`.

Sans ces deux valeurs, le workflow retombe sur `GITHUB_TOKEN` et l'indique par un avertissement dans le run.

## Generate a library

```sh
npx nx g @nx/js:lib packages/pkg1 --publishable --importPath=@my-org/pkg1
```

## Run tasks

To build the library use:

```sh
npx nx run pkg1:build
```

To run any task with Nx use:

```sh
npx nx run <project-name>:<target>
```

These targets are either [inferred automatically](https://nx.dev/docs/concepts/inferred-tasks?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects) or defined in the `project.json` or `package.json` files.

[More about running tasks in the docs &raquo;](https://nx.dev/docs/features/run-tasks?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

## Versioning and releasing

To version and release the library use

```
npx nx release
```

Pass `--dry-run` to see what would happen without actually releasing the library.

[Learn more about Nx release &raquo;](https://nx.dev/docs/features/manage-releases?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

## Keep TypeScript project references up to date

Nx automatically updates TypeScript [project references](https://www.typescriptlang.org/docs/handbook/project-references.html) in `tsconfig.json` files to ensure they remain accurate based on your project dependencies (`import` or `require` statements). This sync is automatically done when running tasks such as `build` or `typecheck`, which require updated references to function correctly.

To manually trigger the process to sync the project graph dependencies information to the TypeScript project references, run the following command:

```sh
npx nx sync
```

You can enforce that the TypeScript project references are always in the correct state when running in CI by adding a step to your CI job configuration that runs the following command:

```sh
npx nx sync:check
```

[Learn more about nx sync](https://nx.dev/reference/nx-commands#sync)

## Nx Cloud

Nx Cloud ensures a [fast and scalable CI](https://nx.dev/nx-cloud?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects) pipeline. It includes features such as:

- [Remote caching](https://nx.dev/docs/features/ci-features/remote-cache?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
- [Task distribution across multiple machines](https://nx.dev/docs/features/ci-features/distribute-task-execution?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
- [Automated e2e test splitting](https://nx.dev/docs/features/ci-features/split-e2e-tasks?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)
- [Task flakiness detection and rerunning](https://nx.dev/docs/features/ci-features/flaky-tasks?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

### Set up CI (non-Github Actions CI)

**Note:** This is only required if your CI provider is not GitHub Actions.

Use the following command to configure a CI workflow for your workspace:

```sh
npx nx g ci-workflow
```

[Learn more about Nx on CI](https://nx.dev/docs/features/ci-features?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

## Install Nx Console

Nx Console is an editor extension that enriches your developer experience. It lets you run tasks, generate code, and improves code autocompletion in your IDE. It is available for VSCode and IntelliJ.

[Install Nx Console &raquo;](https://nx.dev/docs/getting-started/editor-setup?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects)

## 🔗 Learn More

- [Nx Documentation](https://nx.dev/docs)
- [Crafting Your Workspace Tutorial](https://nx.dev/docs/getting-started/tutorials/crafting-your-workspace)
- [Module Boundaries](https://nx.dev/docs/features/enforce-module-boundaries)
- [Releasing Packages](https://nx.dev/docs/features/manage-releases)
- [Nx Plugins](https://nx.dev/docs/concepts/nx-plugins)
- [Nx Cloud](https://nx.dev/nx-cloud)

## 💬 Community

Join the Nx community:

- [Discord](https://go.nx.dev/community)
- [X (Twitter)](https://twitter.com/nxdevtools)
- [LinkedIn](https://www.linkedin.com/company/nrwl)
- [YouTube](https://www.youtube.com/@nxdevtools)
- [Blog](https://nx.dev/blog)
