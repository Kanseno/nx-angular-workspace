# Support Flutter dans Nx — plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** une app Flutter `apps/mobile` (iOS + Android) pilotée par Nx (`build`, `build-ios`, `test`, `lint`, `format`, `run`, `pub-get`) via un plugin Nx local, SDK figé par FVM, construite en CI.

**Architecture:** un plugin Nx local `tools/nx-flutter` (TypeScript) infère un projet par `pubspec.yaml` (`createNodes`) et les dépendances `path:` entre projets Dart (`createDependencies`). Toutes les cibles appellent un wrapper shell `tools/nx-flutter/bin/{flutter,dart}` qui utilise `fvm` s'il est présent, sinon le `flutter` du PATH, et vérifie la version contre `.fvmrc`.

**Tech Stack:** Nx 24.1 (API plugin : `createNodes` batch `[glob, (files, options, ctx) => [[file, result]]]`, `createDependencies(options, ctx)`), TypeScript 6 strict, Vitest 4, `yaml` 2.9, FVM 4.3.2, Flutter 3.50.1 / Dart 3.14.0, GitHub Actions (`subosito/flutter-action@v2`, `actions/setup-java@v5`).

**Spec:** `docs/superpowers/specs/2026-11-29-flutter-nx-design.md`

## Global Constraints

- Flutter **3.50.1**, figé dans `/.fvmrc` : `{ "flutter": "3.50.1" }`.
- Plateformes générées : `ios,android` uniquement ; org `dev.kanseno`, nom `mobile`.
- Job CI `ci` : **ne pas renommer** (check requis par la ruleset de `main`).
- TypeScript strict, pas d'`any` (utiliser `unknown`) ; commandes via `npx nx …`.
- Tags de `apps/mobile` : `scope:mobile`, `type:app`, `platform:dart`. Tags du plugin : `scope:tooling`, `type:util`, `platform:node`.
- Cibles cachées : `lint`, `format`, `test`, `build`, `build-ios`. Non cachées : `pub-get`, `run` (`continuous: true`), `serve` (alias de `run`).
- Inputs des cibles cachées : `["default", "^default", "{workspaceRoot}/.fvmrc", "{workspaceRoot}/tools/nx-flutter/bin/*"]`.
- Outputs : `build` → `{projectRoot}/build/app/outputs` ; `build-ios` → `{projectRoot}/build/ios`.
- Les projets Angular existants ne changent pas ; `npx nx affected -t lint test build` doit passer à la fin.
- Commits Conventional Commits, terminés par `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. Pubspecs parasites (`ios/.symlinks/plugins/*/pubspec.yaml`, `build/`, `.dart_tool/`, pubspec imbriqué dans un projet Dart, pubspec racine) → ne deviennent **jamais** des projets. Test : Task 3 `ignores nested and root pubspecs`.
2. `pubspec.yaml` invalide ou sans `name` → le graphe Nx ne plante pas, le fichier est ignoré avec un warning. Test : Task 3 `skips invalid pubspec`.
3. Dépendance `path:` vers un dossier qui n'est pas un projet Dart, hors workspace, ou écrite avec `./`/slash final → aucune dépendance fantôme, chemins normalisés. Test : Task 4 `resolves and filters path dependencies`.
4. Projet sans dossier `test/` → pas de cible `test` (sinon `flutter test` échoue sur « no tests »). Test : Task 3 `omits test target without test dir`.
5. SDK effectif ≠ `.fvmrc` (FVM absent et `flutter` du PATH dans une autre version) → le wrapper échoue avec un message explicite au lieu de construire avec le mauvais SDK. Test : Task 2 `fails on version mismatch`.

---

### Task 1: Toolchain locale et fichiers SDK

**Files:**

- Create: `.fvmrc`, `.vscode/settings.json`
- Modify: `.gitignore`

- [ ] **Step 1:** `brew install fvm`, puis à la racine `fvm use 3.50.1 --force` (crée `.fvmrc` et `.fvm/`). Vérifier : `cat .fvmrc` contient `"flutter": "3.50.1"` (FVM peut ajouter d'autres clés ; garder seulement `flutter`).
- [ ] **Step 2:** JDK 17 : `brew install --cask temurin@17` ; Android : `brew install --cask android-commandlinetools`, puis `sdkmanager "platform-tools" "platforms;android-36" "build-tools;36.0.0" "emulator" "system-images;android-36;google_apis;arm64-v8a"`, `sdkmanager --licenses`, `avdmanager create avd -n nx_mobile -k "system-images;android-36;google_apis;arm64-v8a" -d pixel_8`. `fvm flutter config --android-sdk <chemin>` et `--jdk-dir <chemin temurin 17>`. Ajuster les niveaux d'API à ce que Flutter 3.50.1 demande (`fvm flutter doctor -v`).
- [ ] **Step 3:** iOS : `xcodebuild -downloadPlatform iOS` si aucun runtime simulateur (`xcrun simctl list runtimes`) ; `brew install cocoapods` si `flutter doctor` le réclame.
- [ ] **Step 4:** Vérifier : `fvm flutter doctor` → ✓ pour Flutter, Android toolchain, Xcode (web/desktop ignorés : `fvm flutter config --no-enable-web --no-enable-macos-desktop`).
- [ ] **Step 5:** `.gitignore` : ajouter une section `# Flutter / Dart` avec `.fvm/`, `.dart_tool/`, `.flutter-plugins`, `.flutter-plugins-dependencies`, `*.iml`, `apps/**/build/`, `libs/**/build/`, `**/ios/Pods/`, `**/ios/.symlinks/`, `**/ios/Flutter/ephemeral/`, `**/android/.gradle/`, `**/android/local.properties`. `.vscode/settings.json` : `{ "dart.flutterSdkPath": ".fvm/flutter_sdk" }`. Vérifier `git status` : `.fvm/` absent.
- [ ] **Step 6:** Commit `chore(flutter): pin Flutter 3.50.1 with FVM`.

### Task 2: Wrapper SDK `tools/nx-flutter/bin`

**Files:**

- Create: `tools/nx-flutter/bin/flutter`, `tools/nx-flutter/bin/dart` (bash, exécutables), `tools/nx-flutter/project.json`, `tools/nx-flutter/vitest.config.mts`, `tools/nx-flutter/tsconfig.json`, `tools/nx-flutter/eslint.config.mjs`, `tools/nx-flutter/src/bin.spec.ts`
- Modify: `package.json` (devDependency `yaml@^2.9.0`)

**Interfaces:**

- Produces : `tools/nx-flutter/bin/flutter <args…>` / `tools/nx-flutter/bin/dart <args…>`, appelables depuis n'importe quel cwd ; projet Nx `nx-flutter` avec cible `test` (`vitest run` sur `tools/nx-flutter`) et `lint` (inférée par `@nx/eslint`).

Comportement du wrapper : remonte depuis `$PWD` jusqu'au premier `.fvmrc` (sinon celui de la racine du repo, déduite de l'emplacement du script) et lit la version. Si `fvm` est dans le PATH et `NX_FLUTTER_NO_FVM` n'est pas défini → `exec fvm flutter "$@"`. Sinon, compare `flutter --version --machine` (`frameworkVersion`) à la version attendue : différente → stderr `nx-flutter: expected Flutter <x>, found <y> (see .fvmrc)` et code 1 ; égale → `exec flutter "$@"`. `dart` : même logique avec `fvm dart` / `dart` (comparaison via `flutter` pour la version).

- [ ] **Step 1:** Projet `nx-flutter` : `project.json` (`name`, `tags`, cible `test` `nx:run-commands` `vitest run --config tools/nx-flutter/vitest.config.mts`, `cache: true`, inputs `default`), `tsconfig.json` étendant `../../tsconfig.base.json` (`module: nodenext`, `types: ["node"]`), `eslint.config.mjs` réutilisant la config racine. `npm i -D yaml@^2.9.0`.
- [ ] **Step 2: Tests qui échouent** dans `src/bin.spec.ts` : créer un dossier temporaire avec un `.fvmrc` `3.50.1` et un faux `flutter` (script qui imprime `{"frameworkVersion":"<v>"}` pour `--version --machine`, sinon `echo ARGS:$*`) placé en tête d'un PATH sans `fvm`, `NX_FLUTTER_NO_FVM=1` :
  - `passes args through when version matches` → stdout contient `ARGS:analyze --fatal-infos`, code 0.
  - `fails on version mismatch` (faux flutter en `3.49.0`) → code 1, stderr contient `expected Flutter 3.50.1, found 3.49.0`.
  - `uses fvm when available` (faux `fvm` qui imprime `FVM:$*`, sans `NX_FLUTTER_NO_FVM`) → stdout `FVM:flutter test`.
- [ ] **Step 3:** `npx nx test nx-flutter` → FAIL (scripts absents).
- [ ] **Step 4:** Écrire les deux scripts, `chmod +x`.
- [ ] **Step 5:** `npx nx test nx-flutter` → PASS ; `npx nx lint nx-flutter` → OK.
- [ ] **Step 6:** Commit `feat(nx-flutter): add pinned flutter/dart wrapper`.

### Task 3: `createNodes` — projets et cibles inférés

**Files:**

- Create: `tools/nx-flutter/src/create-nodes.ts`, `tools/nx-flutter/src/pubspec.ts`, `tools/nx-flutter/src/index.ts`, `tools/nx-flutter/src/create-nodes.spec.ts`

**Interfaces:**

- Produces :
  - `readPubspec(absPath: string): Pubspec | null` dans `pubspec.ts`, `type Pubspec = { name: string; dependencies: Record<string, unknown>; devDependencies: Record<string, unknown> }` (`dev_dependencies` YAML → `devDependencies`) ; `null` + `logger.warn` si YAML invalide ou `name` absent.
  - `isDartProjectRoot(root: string, allPubspecRoots: readonly string[]): boolean` — faux pour `.`/`''`, pour tout chemin contenant un segment `build`, `.dart_tool`, `.symlinks`, `node_modules`, `.fvm`, ou dont un ancêtre est dans `allPubspecRoots`.
  - `createNodes: CreateNodes` exporté depuis `index.ts` avec glob `**/pubspec.yaml`, plus `name = 'nx-flutter'`.
  - Résultat par projet : `{ projects: { [root]: { root, name?, projectType, targets } } }` ; `name` = `pubspec.name` seulement s'il n'y a pas de `project.json` voisin.

Cibles produites (cwd `{projectRoot}`, commande `{workspaceRoot}/tools/nx-flutter/bin/<flutter|dart> …`, `dependsOn: ['pub-get']` sauf `pub-get`) : voir le tableau de la spec §5.2 et les Global Constraints. `build` seulement si `android/` existe, `build-ios` seulement si `ios/`, `run`/`serve` seulement si `projectType === 'application'` (`android/` ou `ios/` ou `lib/main.dart`), `test` seulement si `test/` existe. `format` : `dart format --output=none --set-exit-if-changed .`.

- [ ] **Step 1: Tests qui échouent** (`create-nodes.spec.ts`, fixtures écrites dans un dossier temporaire utilisé comme `workspaceRoot`, appel direct de `createNodes[1](files, undefined, { workspaceRoot, nxJsonConfiguration: {} })`) :
  - `infers an application with all targets` : `apps/mobile/{pubspec.yaml(name: mobile), android/, ios/, test/, lib/main.dart}` → `projectType: 'application'`, clés de targets exactement `['pub-get','lint','format','test','build','build-ios','run','serve']` (ordre libre), `targets.build.options.command === '{workspaceRoot}/tools/nx-flutter/bin/flutter build apk --release'`, `targets.build.outputs` = `['{projectRoot}/build/app/outputs']`, `targets.lint.cache === true`, `targets.lint.inputs` = la liste des Global Constraints, `targets.run.continuous === true`, `targets.lint.dependsOn` = `['pub-get']`.
  - `infers a library without platform targets` : `libs/api/client-dart/pubspec.yaml` + `lib/` + `test/` → `projectType: 'library'`, pas de `build`, `build-ios`, `run`.
  - `omits test target without test dir`.
  - `ignores nested and root pubspecs` : `pubspec.yaml` racine, `apps/mobile/ios/.symlinks/plugins/foo/pubspec.yaml`, `apps/mobile/build/x/pubspec.yaml`, `apps/mobile/example/pubspec.yaml` → seul `apps/mobile` est présent dans le résultat.
  - `skips invalid pubspec` : `apps/broken/pubspec.yaml` = `: : :` → aucun projet pour ce fichier, pas d'exception.
  - `uses project.json name when present` : `apps/mobile/project.json` existe → pas de clé `name` dans le résultat.
- [ ] **Step 2:** `npx nx test nx-flutter` → FAIL (module absent).
- [ ] **Step 3:** Implémenter `pubspec.ts`, `create-nodes.ts`, `index.ts` (lecture YAML via `parse` de `yaml`).
- [ ] **Step 4:** `npx nx test nx-flutter` → PASS ; `npx nx lint nx-flutter` → OK.
- [ ] **Step 5:** Commit `feat(nx-flutter): infer Dart projects and targets`.

### Task 4: `createDependencies` — dépendances `path:`

**Files:**

- Create: `tools/nx-flutter/src/create-dependencies.ts`, `tools/nx-flutter/src/create-dependencies.spec.ts`
- Modify: `tools/nx-flutter/src/index.ts` (export `createDependencies`)

**Interfaces:**

- Consumes : `readPubspec` (Task 3).
- Produces : `createDependencies: CreateDependencies` ; pour chaque projet de `ctx.projects` dont la racine contient `pubspec.yaml`, chaque entrée `dependencies`/`devDependencies` de la forme `{ path: string }` est résolue (`path.posix.normalize(join(root, p))`, sans slash final) ; si elle égale la `root` d'un autre projet → `{ source, target, sourceFile: '<root>/pubspec.yaml', type: DependencyType.static }`.

- [ ] **Step 1: Tests qui échouent** :
  - `adds static dependency for path deps` : `apps/mobile` dépend de `client: { path: ../../libs/api/client-dart }` (dans `dependencies`) et `testkit: { path: ../../libs/shared/testkit/ }` (dans `dev_dependencies`) → deux dépendances statiques `mobile → client-dart` et `mobile → testkit`, `sourceFile` `apps/mobile/pubspec.yaml`.
  - `resolves and filters path dependencies` : `path: ./../../libs/api/client-dart` → même cible ; `path: ../../tools` (projet non Dart), `path: ../../../outside`, `http: ^1.2.0`, `flutter: { sdk: flutter }`, `x: { git: … }` → aucune dépendance.
- [ ] **Step 2:** `npx nx test nx-flutter` → FAIL.
- [ ] **Step 3:** Implémenter.
- [ ] **Step 4:** `npx nx test nx-flutter` → PASS.
- [ ] **Step 5:** Commit `feat(nx-flutter): detect path dependencies between Dart projects`.

### Task 5: Enregistrer le plugin et générer `apps/mobile`

**Files:**

- Modify: `nx.json` (ajout `{ "plugin": "./tools/nx-flutter/src/index.ts" }` dans `plugins`), `.prettierignore` (ajout `apps/mobile/`)
- Create: `apps/mobile/**` (généré), `apps/mobile/project.json`

- [ ] **Step 1:** `fvm flutter create --platforms=ios,android --org dev.kanseno --project-name mobile apps/mobile`.
- [ ] **Step 2:** `apps/mobile/project.json` : `{ "$schema": "../../node_modules/nx/schemas/project-schema.json", "name": "mobile", "projectType": "application", "tags": ["scope:mobile", "type:app", "platform:dart"] }`. `pubspec.lock` est versionné (c'est une app).
- [ ] **Step 3:** Enregistrer le plugin dans `nx.json`. Vérifier : `npx nx show projects` liste `mobile` et `nx-flutter` ; `npx nx show project mobile --json` montre les 8 cibles et les tags.
- [ ] **Step 4:** `npx nx run-many -p mobile -t lint format test build build-ios` → tout passe (corriger le formatage du template si `format` échoue : `fvm dart format apps/mobile`).
- [ ] **Step 5:** Relancer `npx nx run-many -p mobile -t lint test build` → `[local cache]` pour les trois. Modifier `apps/mobile/lib/main.dart` (titre) → `npx nx show projects --affected --files=apps/mobile/lib/main.dart` liste `mobile`.
- [ ] **Step 6:** `npx nx format:check --all` et `npx nx run-many -t lint test build -p shell` → inchangés et verts.
- [ ] **Step 7:** Commit `feat(mobile): add Flutter app for iOS and Android`.

### Task 6: Lancement sur simulateur et émulateur (vérification manuelle)

- [ ] **Step 1:** `xcrun simctl boot "iPhone 17"` (ou modèle disponible), `npx nx run mobile:run -- -d <id simulateur>` → l'app compteur s'affiche ; quitter (`q`).
- [ ] **Step 2:** `emulator -avd nx_mobile &`, `npx nx run mobile:run -- -d emulator-5554` → l'app s'affiche ; quitter.
- [ ] **Step 3:** Captures d'écran (`xcrun simctl io booted screenshot`, `adb exec-out screencap -p`) dans le scratchpad, pour la PR. Rien à commiter.

### Task 7: CI

**Files:**

- Modify: `.github/workflows/ci.yml`

- [ ] **Step 1:** Job `ci` : avant `npx nx affected`, ajouter `actions/setup-java@v5` (`distribution: temurin`, `java-version: 17`) et `subosito/flutter-action@v2` (`flutter-version-file: .fvmrc`, `channel: stable`, `cache: true`). Commande finale : `npx nx affected -t lint format test build e2e`.
- [ ] **Step 2:** Nouveau job `ios` (`runs-on: macos-latest`, `timeout-minutes: 30`, même `env`, mêmes étapes checkout/setup-node/`npm ci`/`nx-set-shas` que `ci`, sans Playwright) puis `flutter-action` et `npx nx affected -t build-ios`.
- [ ] **Step 3:** Vérifier la syntaxe localement (`npx --yes @action-validator/cli .github/workflows/ci.yml` ou `actionlint` si dispo).
- [ ] **Step 4:** Commit `ci: build Flutter app on Linux (Android) and macOS (iOS)`. Le passage vert est vérifié sur la PR (Task 8).

### Task 8: Documentation, vérification finale, PR

**Files:**

- Modify: `README.md`, `CLAUDE.md` (section Stack : Flutter, `apps/mobile`, plugin local, cibles)

- [ ] **Step 1:** README : section « Flutter » — prérequis (Xcode, JDK 17, Android SDK, `brew install fvm`, `fvm install`), version figée et où la changer (`.fvmrc` + rien d'autre), commandes (`npx nx run mobile:run -- -d <device>`, `build`, `build-ios`, `test`, `lint`, `format`), créer une app (`fvm flutter create --platforms=ios,android --org dev.kanseno apps/<nom>` + `project.json` avec tags) et une lib Dart (`fvm flutter create --template=package libs/<scope>/<type>-<nom>` + dépendance `path:`), lien vers l'architecture cible de la spec §7.
- [ ] **Step 2:** `npx nx affected -t lint test build --base=main` → vert ; `npx nx format:check --base=main` → vert.
- [ ] **Step 3:** Commit `docs: document Flutter setup`, push, `gh pr create` (titre `feat: Flutter support in the Nx monorepo`, corps : résumé, captures, `Closes #2`, attribution Claude Code).
- [ ] **Step 4:** Suivre la CI de la PR (`gh pr checks --watch`) jusqu'au vert de `ci` et `ios` ; corriger si besoin.
