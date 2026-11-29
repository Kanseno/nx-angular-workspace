# Support Flutter dans le monorepo Nx — design

- Date : 2026-11-29
- Issue : [#2 Set up Flutter support in the Nx monorepo](https://github.com/Kanseno/nx-angular-workspace/issues/2)
- Statut : validé (2026-11-29)

## 1. Intention

Le monorepo doit, à terme, porter tout le produit d'un développeur solo :

| Surface                  | Techno                        | Projet cible                              |
| ------------------------ | ----------------------------- | ----------------------------------------- |
| App mobile iOS + Android | Flutter                       | `apps/mobile`                             |
| Site vitrine             | Angular (SSR/SSG pour le SEO) | `apps/website`                            |
| Back-office              | Angular SPA                   | `apps/backoffice` (l'actuel `apps/shell`) |
| Backend / API            | NestJS                        | `apps/api`                                |

Pourquoi un seul repo : un changement d'API se fait en un commit (API + clients), une seule CI, un seul cache, les mêmes
commandes `nx affected` partout. Pourquoi Flutter plutôt que natif : une seule base de code mobile pour deux plateformes
(le natif doublerait le travail, et iOS natif n'a pas de meilleure intégration Nx que Flutter) ; rendu proche du natif.

**Cette issue ne livre que la brique Flutter.** Nest, OpenAPI, website et backoffice feront l'objet d'issues séparées ;
l'architecture cible (§7) est consignée ici pour que les choix Flutter ne la contrarient pas.

## 2. Objectifs

- Une app Flutter `apps/mobile` (iOS + Android) visible dans `nx show projects`.
- Cibles Nx : `build`, `test`, `lint`, `run` (+ `build-ios`, `pub-get`, `format`), cachées quand c'est pertinent,
  prises en compte par `nx affected`.
- Version du SDK Flutter **figée** et documentée, identique en local et en CI.
- CI : la job `ci` (check requis, **ne pas la renommer**) installe Flutter et construit Android sur Linux ; une nouvelle
  job `ios` construit iOS sur macOS.
- L'app se lance sur simulateur iOS et émulateur Android (vérifié manuellement en local).
- README : installer Flutter localement, créer une nouvelle app/lib Flutter.
- Les projets Angular existants sont inchangés.

## 3. Non-objectifs

- Web et desktop Flutter (dossiers `web/`, `macos/`, `linux/`, `windows/` non générés).
- Signature, publication stores, flavors, CD mobile.
- Tests d'intégration / e2e mobiles (seuls les tests unitaires/widgets `flutter test`).
- Libs Dart partagées : seule la convention est posée (§6) et le graphe de dépendances les supporte ; aucune lib créée.
- Backend Nest, contrat OpenAPI, clients générés, renommage `shell` → `backoffice`.

**Anti-objectifs** (échec même si « ça marche ») : dépendre d'un plugin tiers non maintenu ; une CI qui exige un SDK
différent du local ; un cache Nx qui rejoue un résultat périmé (inputs incomplets) ; ralentir ou casser la CI Angular.

## 4. Approches considérées

|                                        | Description                                                                                         | Verdict                                                                                                                                                                             |
| -------------------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A. `@nxrocks/nx-flutter`               | Plugin communautaire : ~25 cibles inférées, générateur.                                             | **Écarté** : dernière release mars 2025, dernier commit août 2025 (Nx 21), rien pour Nx 22–24, bug ouvert sur la lenteur du graphe ; pas de `build`/`lint`, pas de cache configuré. |
| **B. Plugin local `tools/nx-flutter`** | ~50–100 lignes TS : `createNodesV2` sur `pubspec.yaml` + `createDependencies` sur les deps `path:`. | **Retenu** : maîtrisé, aucune dépendance tierce, cibles et cache exactement comme voulu. Coût : pas de générateur (on utilise `fvm flutter create`, documenté).                     |
| C. `project.json` manuel par app       | Cibles `nx:run-commands` recopiées.                                                                 | Écarté : duplication à chaque nouvelle app/lib, pas de graphe Dart.                                                                                                                 |

## 5. Design

### 5.1 SDK figé : FVM

- **Flutter 3.50.1** (stable du 2026-11-20, Dart 3.14.0), figé via `.fvmrc` **à la racine** du workspace
  (`{"flutter": "3.50.1"}`) : FVM remonte l'arborescence, donc tous les projets Dart partagent la version.
- `.fvm/` ignoré par git ; `.vscode/settings.json` pointe `dart.flutterSdkPath` vers `.fvm/flutter_sdk`
  (le fichier est déjà autorisé par le `.gitignore`).
- En CI, on n'installe pas FVM : `subosito/flutter-action` lit la version dans `.fvmrc`
  (`flutter-version-file: .fvmrc`) et met `flutter` dans le PATH.
- Les cibles appellent un **wrapper unique** `tools/nx-flutter/bin/flutter` (et `…/bin/dart`) : `fvm flutter` si FVM
  est installé, sinon `flutter` du PATH. La chaîne de commande est donc identique en local et en CI — important car
  Nx l'inclut dans le hash : sinon le cache distant ne serait jamais partagé entre le poste et la CI. Le wrapper
  vérifie que la version effective correspond à `.fvmrc` et échoue sinon (anti-objectif « SDK différent »).

### 5.2 Plugin local `tools/nx-flutter`

Projet Nx `nx-flutter` (tags `scope:tooling`, `type:util`, `platform:node`) en TypeScript strict, enregistré dans
`nx.json` > `plugins` par son chemin. Testé avec Vitest (cible `test`) — TDD.

**`createNodesV2`** sur `**/pubspec.yaml`, en ignorant la racine du workspace, `node_modules`, `.fvm`, `build`,
`.dart_tool` et les dossiers d'exemples/plateformes générés (`ios/`, `android/` ne contiennent pas de pubspec, mais on
filtre défensivement tout pubspec dont un parent est déjà un projet Dart). Pour chaque pubspec :

- Nom du projet : celui du `project.json` voisin s'il existe, sinon le `name` du pubspec.
- Type : `application` si le dossier contient `ios/` ou `android/` (ou `lib/main.dart`), sinon `library`.
- Cibles (cwd = racine du projet, commande = wrapper §5.1) :

| Cible       | Commande                                            | Cache | Notes                                                                                                                           |
| ----------- | --------------------------------------------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------- |
| `pub-get`   | `flutter pub get`                                   | non   | `dependsOn` de toutes les autres cibles.                                                                                        |
| `lint`      | `flutter analyze`                                   | oui   | Pas d'outputs.                                                                                                                  |
| `format`    | `dart format --output=none --set-exit-if-changed .` | oui   | Vérification seule.                                                                                                             |
| `test`      | `flutter test`                                      | oui   | Seulement si un dossier `test/` existe.                                                                                         |
| `build`     | `flutter build apk --release`                       | oui   | Apps avec `android/` ; outputs `{projectRoot}/build/app/outputs`. Signé avec la clé debug du template (pas de signature store). |
| `build-ios` | `flutter build ios --release --no-codesign`         | oui   | Apps avec `ios/` ; outputs `{projectRoot}/build/ios`. macOS uniquement.                                                         |
| `run`       | `flutter run`                                       | non   | `continuous: true` ; `serve` en alias. Arguments transmis : `nx run mobile:run -- -d <device>`.                                 |

- `build` reste Android seul pour qu'il tourne partout (Linux CI, `nx affected -t build`) ; iOS est une cible distincte.
- **Inputs** de toutes les cibles cachées : `default` (= `{projectRoot}/**/*`, Nx exclut les fichiers ignorés par git,
  donc `build/` et `.dart_tool/`), `^default` (projets Dart dépendants), `{workspaceRoot}/.fvmrc` (version du SDK)
  et les fichiers du wrapper `tools/nx-flutter/bin/*`. Les packages pub hébergés sont couverts par `pubspec.lock`
  (versionné pour les apps).
- **Tags** : non inférés ; posés dans un `project.json` minimal à côté du pubspec (Nx fusionne `project.json` et nœuds
  inférés).

**`createDependencies`** : pour chaque projet Dart, lire `dependencies` et `dev_dependencies` du pubspec ; chaque entrée
`{ path: … }` résolue vers la racine d'un autre projet Dart crée une dépendance **statique** (source = `pubspec.yaml`).
Les dépendances `hosted`/`git`/`sdk` sont ignorées. Lecture YAML avec la lib `yaml` (ajoutée en devDependency explicite,
déjà présente transitivement en 2.9.0).

### 5.3 App `apps/mobile`

- Générée par `fvm flutter create --platforms=ios,android --org dev.kanseno --project-name mobile apps/mobile`
  (template app par défaut, compteur + widget test).
- `apps/mobile/project.json` : `{ "name": "mobile", "tags": ["scope:mobile", "type:app", "platform:dart"] }`.
- `analysis_options.yaml` du template (`flutter_lints`) conservé.
- `.gitignore` racine : `.fvm/`, `.dart_tool/`, `**/build/` des projets Dart, `.flutter-plugins*`, `*.iml`,
  `**/ios/Pods/`, `**/android/.gradle/`, `local.properties`, `**/ios/Flutter/ephemeral/` — en plus des `.gitignore`
  générés par Flutter dans `apps/mobile`.
- Prettier : `apps/mobile/` ajouté à `.prettierignore` pour que `nx format:check` ne touche pas aux fichiers Flutter
  (YAML/JSON/Gradle générés) ; le formatage Dart est vérifié par la cible `format`.

### 5.4 CI (`.github/workflows/ci.yml`)

- Job **`ci`** (ubuntu, nom inchangé) : ajout de `actions/setup-java@v5` (Temurin 17) et
  `subosito/flutter-action@v2` (`flutter-version-file: .fvmrc`, `cache: true`) avant `nx affected`, puis la commande
  existante `nx affected -t lint test build e2e` couvre aussi `mobile` (lint, test, build APK). `format` ajouté à la
  liste des cibles. Le SDK Android préinstallé sur `ubuntu-latest` est utilisé.
- Nouvelle job **`ios`** (`macos-latest`) : checkout, Node + `npm ci`, `nx-set-shas`, `flutter-action`, puis
  `npx nx affected -t build-ios`. Pas de signature. Non requise par la ruleset (peut le devenir plus tard).
- Le cache Nx Cloud s'applique aussi aux cibles Flutter (`build` APK, `lint`, `test`).

### 5.5 Poste local (macOS)

Installé dans cette tâche (accord donné) : FVM (Homebrew), Flutter 3.50.1 via FVM, JDK 17, Android command-line tools +
platform-tools + build-tools + une image système arm64 et un AVD, licences acceptées ; côté iOS : Xcode 26.6 déjà
présent, runtime simulateur iOS et CocoaPods si Flutter l'exige. Vérification finale : `fvm flutter doctor` sans
erreur pour Android et iOS, puis `nx run mobile:run -- -d <simulateur>` et `-d <émulateur>`.

## 6. Convention pour les futurs projets Dart

- Apps : `apps/<nom>` ; libs : `libs/<scope>/<type>-<nom>` (ex. `libs/api/client-dart`), créées avec
  `fvm flutter create --template=package` (ou `dart create -t package`), avec un `project.json` portant les tags.
- Dépendance entre projets via `path:` dans le pubspec → détectée par le plugin → `nx affected` correct.
- Les pub workspaces Dart (résolution unique) pourront être adoptés quand il y aura plusieurs projets Dart ; le
  plugin ignore déjà le pubspec racine pour ne pas le gêner.

## 7. Architecture cible (hors périmètre, pour mémoire)

```
apps/
  api/          NestJS (@nx/nest)        → génère openapi.json (@nestjs/swagger)
  website/      Angular SSR/SSG
  backoffice/   Angular SPA (ex-shell)
  mobile/       Flutter iOS + Android    ← cette issue
libs/
  api/contract       openapi.json versionné (source de vérité)
  api/client-ts      client Angular généré     (dépend de contract)
  api/client-dart    client Dart généré        (dépend de contract, path dep pour Flutter)
  api/feature-*      modules Nest
  <scope>/feature|ui|data-access|util-*
```

- Chaîne : `api` → `contract` → `client-ts` / `client-dart` → apps ; un changement de contrat déclenche
  lint/test/build des trois clients.
- Tags supplémentaires `platform:node|web|dart` + règle `@nx/enforce-module-boundaries` interdisant les imports
  croisés web ↔ node (`platform:dart` est hors de portée d'ESLint mais documente le graphe).

## 8. Laissé au builder

- Détails d'implémentation du plugin (structure des fichiers, helpers), noms exacts des options.
- Choix précis des paquets Android SDK (niveau d'API de l'image émulateur) et du simulateur iOS.
- Ajustements CI nécessaires si un runner manque d'un composant (ex. licences Android).
