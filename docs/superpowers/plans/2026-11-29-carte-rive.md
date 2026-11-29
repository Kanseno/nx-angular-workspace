# Carte de fidélité animée en Rive — plan d'implémentation

> **Pour les agents :** exécuter avec `superpowers:executing-plans` via le skill `dev-flow-execute` (Orca).
> Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** produire un `.riv` « Card » (directions Premium + Artisanale, animations de la fiche Rive) et l'intégrer
dans `apps/loyalty-card` avec un mode démo, plus un commerce de démo « Pizzapéro ».

**Architecture :** sources RML versionnées dans `docs/design/carte-fidelite/rive/`, `.riv` signé publié dans
`apps/loyalty-card/public/rive/`. Un composant `lc-rive-card` (lib `ui-card`) superpose le canvas Rive à la carte HTML
existante (rendu SSR, repli, texte a11y), piloté par un View Model « Merchant ». `CardPage` ajoute une barre `?demo`.

**Stack :** Rive CLI 1.11 (RML), `@rive-app/canvas` 2.55.x, Angular 22 zoneless + SSR, Vitest.

**Spec :** `docs/superpowers/specs/2026-11-29-carte-rive-design.md` (dans l'issue, bloc « Design »). Références visuelles :
`docs/design/carte-fidelite/prototype.html`, `loyalty.css`, `screens/*.png`, `canvas/Rive-Spec.dc.html`.

## Contraintes globales

- RML écrit et édité à la main, jamais généré par script. Toujours `rive docs <topic>` / `rive schema <Type>` avant
  d'utiliser un type ou une propriété ; `rive docs/design/carte-fidelite/rive --verify` après chaque modification.
- `defaultStateMachineId` obligatoire sur l'artboard (sinon aucun bind ni pointeur).
- Noms publics (contrat, ne pas renommer) : artboard `Card`, state machine `Card`, View Model `Merchant`, enum `CardStyle`
  (`premium` | `artisanale`), propriétés `pointerX`, `pointerY`, `isHovering`, `stamps`, `stampsRequired`, `create`,
  `stampAdded`, `complete`, `reducedMotion`, `name`, `reward`, `surface`, `onSurface`, `primary`, `onPrimary`,
  `stampEmpty`, `logo`, `style`, `tier`.
- Timings : création 1,5 s ; coche 0,6 s ; victoire 1,3 s ; inclinaison ±9° X / ±12° Y, retour 0,5 s.
- Pas de copie du logo Pizzapéro déposé : logo maison (ovale rouge/vert, « Pizzapéro » blanc, police script OFL).
- Angular : zoneless, pas de `NgZone`, pas d'`any`, SCSS, OnPush implicite, `input()`/`output()`, WCAG AA, cibles ≥ 44 px.
- Runtime Rive et `.riv` hors bundle initial (import dynamique) ; wasm auto-hébergé, jamais depuis un CDN.
- API du runtime web : vérifier via context7 (`/rive-app/rive-wasm`) — `Rive`, `autoBind`, `viewModelInstance`,
  `.number()/.boolean()/.string()/.color()/.enum()/.trigger()/.image()`, `decodeImage`, `RuntimeLoader.setWasmUrl`,
  `resizeDrawingSurfaceToCanvas`, `cleanup`.

## Points d'attention en revue

1. Rive indisponible (wasm/`.riv` en 404, WebGL/canvas en échec) : la carte HTML reste visible, aucune erreur non gérée.
2. Rendu serveur : aucun accès à `window`/canvas pendant le SSR ; la page `/card/demo-pizzapero` rend la carte HTML.
3. `stamps` hors bornes ou > `stampsRequired` (ex. +1 coche à 10/10) : borné, pas de trigger `stampAdded` au-delà.
4. `prefers-reduced-motion` : pas d'inclinaison au pointeur, `reducedMotion = true`.
5. Navigation entre deux cartes / destruction : instance Rive nettoyée (`cleanup`), pas de fuite ni double canvas.

---

### Tâche 1 : commerce Pizzapéro et extension du thème

**Fichiers :**

- Modifier : `libs/loyalty-card/util-theme/src/lib/merchant-theme.ts`, `mock-merchant-themes.ts`, `merchant-theme.spec.ts`
- Modifier : `apps/loyalty-card/src/app/card/mock-cards.ts`, `card.resolver.spec.ts`
- Créer : `apps/loyalty-card/public/merchants/pizzapero.svg`, `pizzapero.png`, `fournil.png`, `lumiere.png` (PNG 256×256)

**Interfaces produites :**

- `export type CardStyle = 'premium' | 'artisanale';`
- `MerchantLogo` gagne `readonly raster: string` (chemin PNG pour Rive).
- `MerchantTheme` gagne `readonly cardStyle: CardStyle`.
- `MockMerchantId = 'fournil' | 'lumiere' | 'pizzapero'`.
- Cartes : `demo-pizzapero` (6), `demo-pizzapero-complete` (10).

- [ ] **Étape 1 :** ajouter les types et le mock `pizzapero` : nom `Pizzapéro`, récompense `Une pizza offerte`,
      `stampsRequired: DEFAULT_STAMPS_REQUIRED`, `cardStyle: 'artisanale'`, logo `/merchants/pizzapero.svg` 64×64 +
      raster `/merchants/pizzapero.png`, couleurs `background #F1E9D8`, `surface #FFF8EE`, `onSurface #1F3D12`,
      `primary #C8161D`, `onPrimary #FFFFFF`, `stampEmpty #6B7F5A`. Fournil → `artisanale`, Lumière → `premium`.
- [ ] **Étape 2 :** dessiner `pizzapero.svg` (ovale, moitié haute rouge `#C8161D`, basse dégradé `#3E7A1E`→`#8DB529`,
      « Pizzapéro » blanc en script, « L'ORIGINALE » `#2E5E1A`) — texte vectorisé ou police intégrée ; exporter les trois PNG
      (ex. `npx -y @resvg/resvg-js-cli` ou `rsvg-convert`), fond transparent.
- [ ] **Étape 3 :** tests : `merchant-theme.spec.ts` — chaque mock a un `cardStyle` ∈ {`premium`,`artisanale`} et un
      `logo.raster` en `.png` ; les tests de contraste existants (`describe.each`) couvrent Pizzapéro automatiquement.
      `card.resolver.spec.ts` — `demo-pizzapero` résout 6 tampons et le thème `Pizzapéro`.
- [ ] **Étape 4 :** `npx nx run-many -t test lint -p loyalty-card-util-theme loyalty-card` → PASS (ajuster les couleurs
      si un contraste échoue, en restant proche du logo).
- [ ] **Étape 5 :** commit `feat(loyalty-card): add Pizzapéro demo merchant and card style`.

### Tâche 2 : projet Rive — carte statique, deux directions, data binding

**Fichiers :**

- Créer : `docs/design/carte-fidelite/rive/rive.yaml`, `card.rml`, `fonts/*.ttf` (Space Grotesk, Inter, Fraunces,
  sous-ensemble latin, licences OFL jointes `fonts/OFL-*.txt`), `images/logo-default.png` (copie de `pizzapero.png`)
- Modifier : `.gitignore` (`docs/design/carte-fidelite/rive/build/`), `.prettierignore` (`docs/design/*/rive/`),
  `docs/design/carte-fidelite/README.md` (section « Rive » : commandes verify/screenshot/publish)

**Interfaces produites :** artboard `Card` (ratio ~1,586:1, ex. 680×428), state machine `Card` (défaut), View Model
`Merchant` avec les propriétés et types de la spec (§2), enum `CardStyle`, instance par défaut = Pizzapéro 6/10.

- [ ] **Étape 1 :** lire `rive docs skeleton`, `data`, `text`, `drawing`, `layout`, `assets`, `gotchas`.
- [ ] **Étape 2 :** écrire le View Model, l'enum et l'artboard : fond de carte (`surface`), en-tête logo (`logo`) + nom
      (`name`, `onSurface`), grille de `stampsRequired` cases (5×2 pour 10, 4×2 pour 8 ; cases au-delà masquées), cases pleines
      jusqu'à `stamps` (`primary`) et vides (`stampEmpty`), bandeau récompense (`reward` sur `primary`/`onPrimary`).
- [ ] **Étape 3 :** deux groupes `Premium` (Space Grotesk, reflet holographique, coche ronde) et `Artisanale` (Fraunces,
      papier, tampon encreur), visibilité pilotée par `style` ; s'inspirer de `loyalty.css` et des captures `screens/`.
- [ ] **Étape 4 :** `rive docs/design/carte-fidelite/rive --verify` et `rive inspect docs/design/carte-fidelite/rive --summary`
      → 0 erreur, 0 avertissement.
- [ ] **Étape 5 :** captures `--screenshot --advance=1` avec `--data` pour : Pizzapéro artisanale 6/10, Pizzapéro premium
      6/10, Lumière premium 5/8 ; les regarder et comparer à `screens/craft-3-progress.png` / `premium-3-progress.png`.
      Corriger jusqu'à fidélité raisonnable.
- [ ] **Étape 6 :** commit `feat(loyalty-card): add Rive card source with both directions`.

### Tâche 3 : projet Rive — animations

**Fichiers :** modifier `docs/design/carte-fidelite/rive/card.rml` (ou `.rml` séparés si plus lisible).

- [ ] **Étape 1 :** lire `rive docs state-machines`, `easing`, et la section triggers de `data`.
- [ ] **Étape 2 :** inclinaison : blend state 2D sur `pointerX/Y` (0–100, 50 = neutre) → rotation ±9° X / ±12° Y
      (ou skew/scale équivalent si la 3D n'est pas disponible, à vérifier dans `rigging`) + position du reflet ;
      `isHovering` → brillance forte ; retour au neutre en 0,5 s.
- [ ] **Étape 3 :** `create` (1,5 s : arrivée en basculant, teinte vers les couleurs du commerce, cases une à une),
      `stampAdded` (0,6 s sur la case n° `stamps` : Premium pop + onde, Artisanale tampon écrasé + éclats d'encre),
      `complete` (1,3 s : tour complet, vague sur les cases, halo final).
- [ ] **Étape 4 :** `reducedMotion` : chaque trigger joue un fondu court (≤ 0,3 s) à la place ; inclinaison ignorée.
- [ ] **Étape 5 :** `--verify` + `inspect --summary` propres ; `rive docs/design/carte-fidelite/rive --commands` :
      captures à mi-animation et en fin de `create`, `stampAdded`, `complete`, plus inclinaison `pointerX=100,pointerY=0`,
      dans les deux directions ; les regarder.
- [ ] **Étape 6 :** commit `feat(loyalty-card): animate Rive card (tilt, create, stamp, victory)`.

### Tâche 4 : publication du `.riv` et wasm auto-hébergé

**Fichiers :**

- Créer : `apps/loyalty-card/public/rive/loyalty-card.riv`
- Modifier : `package.json` (dépendance `@rive-app/canvas` en version exacte 2.55.x), `apps/loyalty-card/project.json`
  (asset `{ "glob": "rive.wasm", "input": "node_modules/@rive-app/canvas", "output": "rive" }`)

- [ ] **Étape 1 :** `rive docs/design/carte-fidelite/rive --publish` (session requise, `rive whoami`), copier le `.riv`
      signé vers `public/rive/loyalty-card.riv`. **Si la sortie annonce un filigrane, le noter dans la PR.**
- [ ] **Étape 2 :** `npm install -E @rive-app/canvas@<2.55.x>` ; ajouter l'asset wasm ; vérifier le nom du fichier wasm
      dans `node_modules/@rive-app/canvas/`.
- [ ] **Étape 3 :** `npx nx build loyalty-card` → `dist/apps/loyalty-card/browser/rive/` contient le `.riv` et le wasm.
- [ ] **Étape 4 :** commit `feat(loyalty-card): publish Rive card and self-host runtime wasm`.

### Tâche 5 : composant `lc-rive-card`

**Fichiers :**

- Créer : `libs/loyalty-card/ui-card/src/lib/rive-card/rive-card-data.ts` (+ `.spec.ts`),
  `rive-card.ts`, `rive-card.html`, `rive-card.scss`, `rive-card.spec.ts`
- Modifier : `libs/loyalty-card/ui-card/src/index.ts`

**Interfaces :**

- Consomme : `MerchantTheme`, `CardStyle` (tâche 1), `LoyaltyCard`, contrat Rive (tâche 2).
- Produit :
  - `export type CardAnimation = 'create' | 'stampAdded' | 'complete';`
  - `export interface CardAnimationRequest { readonly kind: CardAnimation; readonly id: number; }`
  - `export interface RiveCardData { name: string; reward: string; stamps: number; stampsRequired: number; style: CardStyle; colors: Record<'surface'|'onSurface'|'primary'|'onPrimary'|'stampEmpty', number>; logoUrl: string; }`
  - `export function toRiveCardData(theme: MerchantTheme, stamps: number, style: CardStyle): RiveCardData` — couleurs en
    entier ARGB opaque (`'#C8161D'` → `0xFFC8161D`), `stamps` tronqué et borné à `[0, stampsRequired]`.
  - `export function pointerToPercent(clientX: number, clientY: number, rect: { left: number; top: number; width: number; height: number }): { x: number; y: number }` — borné 0–100.
  - Composant `lc-rive-card` : `theme = input.required<MerchantTheme>()`, `stamps = input.required<number>()`,
    `style = input<CardStyle | undefined>()` (défaut `theme().cardStyle`), `animation = input<CardAnimationRequest | null>(null)`,
    `ready = output<boolean>()` (true = Rive affiché, false = repli HTML).

- [ ] **Étape 1 :** tests `rive-card-data.spec.ts` : `toRiveCardData(pizzapero, 6, 'artisanale')` → `colors.primary === 0xFFC8161D`,
      `stamps === 6`, `logoUrl === '/merchants/pizzapero.png'` ; `stamps` 12 → 10, -1 → 0, 3.7 → 3 ;
      `pointerToPercent` centre → `{x:50,y:50}`, hors cadre → bornes 0/100.
- [ ] **Étape 2 :** implémenter les fonctions pures.
- [ ] **Étape 3 :** composant : template = `<lc-loyalty-card>` (classe `visually-hidden` seulement quand Rive est prêt)
  - `<canvas aria-hidden="true">` dans un conteneur au ratio réservé (pas de saut de mise en page). Dans `afterNextRender` :
    `import('@rive-app/canvas')`, `RuntimeLoader.setWasmUrl('/rive/rive.wasm')`, `new Rive({ src: '/rive/loyalty-card.riv',
artboard: 'Card', stateMachines: 'Card', autoBind: true, ... })`. Au `onLoad` : pousser `toRiveCardData` dans le View Model
    (logo via `fetch` + `decodeImage`), `ready.emit(true)` ; en erreur (`onLoadError`, exception, import échoué) :
    `ready.emit(false)`, carte HTML visible. `effect()` qui repousse les données quand `theme`/`stamps`/`style` changent et
    qui tire le trigger quand `animation()` change d'`id`. Pointeur via `host` (`(pointermove)`, `(pointerleave)`) →
    `pointerX/Y`, `isHovering`, ignoré si `matchMedia('(prefers-reduced-motion: reduce)')` ; ce média pilote `reducedMotion`.
    `ResizeObserver` → `resizeDrawingSurfaceToCanvas()`. `DestroyRef` → `cleanup()`, déconnexion de l'observer.
- [ ] **Étape 4 :** tests `rive-card.spec.ts` (TestBed, sans charger Rive : mock de l'import via un token ou
      une fonction de chargement injectable par input/provider local) : rend la carte HTML avec le texte « 6 tampons sur 10 » ;
      si le chargement échoue, `ready` émet `false` et la carte HTML reste visible (pas de `visually-hidden`).
- [ ] **Étape 5 :** `npx nx run-many -t test lint -p loyalty-card-ui-card` → PASS.
- [ ] **Étape 6 :** commit `feat(loyalty-card): add Rive-powered card component with HTML fallback`.

### Tâche 6 : intégration dans `CardPage` et mode démo

**Fichiers :**

- Modifier : `apps/loyalty-card/src/app/card/card-page.ts`, `card-page.scss`
- Créer : `apps/loyalty-card/src/app/card/demo-bar.ts` (+ `demo-bar.scss`), `card-page.spec.ts`

**Interfaces :** `DemoBar` (`lc-demo-bar`) : outputs `newCard`, `addStamp`, `toggleStyle`, `nextMerchant` ; input `style: CardStyle`.

- [ ] **Étape 1 :** `CardPage` remplace `<lc-loyalty-card>` par `<lc-rive-card [theme] [stamps] [style] [animation]>`.
      État local en signaux : `stamps` (`linkedSignal` depuis `card().stamps`), `style` (`linkedSignal` depuis
      `card().theme.cardStyle`), `theme` (`linkedSignal`, permet de changer de commerce en démo), `animation` (`signal<CardAnimationRequest | null>`).
      Mode démo si le paramètre de requête `demo` est présent (`ActivatedRoute` ou input lié `demo`).
- [ ] **Étape 2 :** actions démo : « Nouvelle carte » → `stamps 0` + `create` ; « +1 coche » → si `stamps < required` :
      `stamps+1` + `stampAdded`, et si on atteint `required` : `complete` (un seul déclenchement, après la coche, ~0,6 s) ;
      à `required`, bouton désactivé ; « Direction » bascule `premium`/`artisanale` ; « Commerce » cycle sur
      `MOCK_MERCHANT_THEMES` (remet `stamps` à 0 + `create`). Boutons natifs `<button>` ≥ 44 px, libellés explicites.
- [ ] **Étape 3 :** région `aria-live="polite"` qui annonce « N tampons sur M » après une coche, « Carte complète »
      à la victoire.
- [ ] **Étape 4 :** tests `card-page.spec.ts` : sans `demo`, pas de barre ; avec `demo`, « +1 coche » passe 6→7 et annonce
      « 7 tampons sur 10 » ; à 9→10, l'annonce dit « Carte complète » et le bouton est désactivé ; « Nouvelle carte » remet 0.
- [ ] **Étape 5 :** `npx nx run-many -t test lint -p loyalty-card` → PASS.
- [ ] **Étape 6 :** commit `feat(loyalty-card): play the Rive card with a demo bar`.

### Tâche 7 : vérification au navigateur

- [ ] **Étape 1 :** `npx nx serve-ssr loyalty-card` (ou `serve`), puis Playwright MCP sur
      `http://localhost:4300/card/demo-pizzapero?demo` en 390×844 : la carte HTML est dans la réponse serveur
      (vérifier via `curl`), puis le canvas Rive apparaît ; console sans erreur.
- [ ] **Étape 2 :** jouer création, coches jusqu'à la victoire, bascule de direction et de commerce ; captures dans les
      deux directions, comparées à `docs/design/carte-fidelite/screens/`.
- [ ] **Étape 3 :** `emulate_media` `reducedMotion: reduce` : pas d'inclinaison, fondus. Bloquer `/rive/*` (route
      Playwright) : carte HTML visible, pas d'erreur non gérée.
- [ ] **Étape 4 :** AXE (injecter `axe-core` via `browser_evaluate` ou `run_code`) : 0 violation ; desktop 1280×800 correct.
- [ ] **Étape 5 :** joindre les captures à la PR (pas dans le dépôt). Corriger ce qui cloche, commit si besoin.

### Tâche 8 : vérification finale

- [ ] **Étape 1 :** `npx nx affected -t lint test build` → tout passe (y compris budgets ; le runtime Rive ne doit pas
      apparaître dans le chunk initial — vérifier `dist/apps/loyalty-card/browser` / `stats` si un avertissement de budget sort).
- [ ] **Étape 2 :** `npx prettier --check` sur les fichiers modifiés (hors dossiers ignorés).
- [ ] **Étape 3 :** PR avec résumé, captures, mention du filigrane éventuel et de `rive login` requis pour republier.
