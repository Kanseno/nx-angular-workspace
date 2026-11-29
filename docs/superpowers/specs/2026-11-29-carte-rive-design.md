# Carte de fidélité animée en Rive — design

Date : 2026-11-29 · Suite de [`2026-11-29-carte-fidelite-design.md`](2026-11-29-carte-fidelite-design.md) et des
sources de design `docs/design/carte-fidelite/` (canevas Claude Design https://claude.ai/artifact/6uJi4QEADjE11zVNYYrxi2).

## Intention

Transformer la carte du canevas Claude Design en **vraie carte Rive** (`.riv`) et l'intégrer dans `apps/loyalty-card`,
pour **montrer et faire ressentir** les animations (démo), pas encore pour la production définitive.
Les **deux directions** sont voulues : **Premium** (holographique) et **Artisanale** (tampon encreur).

Réussite : sur `/card/<token>?demo`, au doigt sur mobile, on incline la carte, on déclenche création, coche et
victoire, dans les deux directions et aux couleurs de chaque commerce, avec un rendu fidèle au prototype
(`docs/design/carte-fidelite/prototype.html`, captures `screens/`).

## Objectifs

- Un fichier `.riv` unique, artboard « Card », state machine « Card », View Model « Merchant ».
- Les deux directions dans le même fichier, sélectionnées par l'enum `style` (`premium` | `artisanale`).
- Animations de la fiche Rive (`canvas/Rive-Spec.dc.html`) :
  - **Survol / inclinaison** : ±9° en X, ±12° en Y selon `pointerX/Y` (0–100), reflet qui suit le doigt, retour en 0,5 s ;
    `isHovering` active la brillance forte.
  - **Création** (1,5 s) : arrivée en basculant, teinte aux couleurs du commerce, cases une à une.
  - **Coche** (0,6 s) : Premium pop + onde ; Artisanale tampon écrasé + éclats d'encre.
  - **Victoire** (1,3 s) : tour complet de la carte, coches qui pulsent en vague, halo final.
  - **reducedMotion** : tout remplacé par des fondus courts, pas d'inclinaison.
- Personnalisation par commerce via data binding (couleurs, nom, récompense, logo, nombre de cases).
- Intégration Angular : la carte Rive remplace visuellement la carte HTML côté navigateur, sans casser SSR, a11y ni budgets.
- Mode démo dans l'app pour déclencher les animations.

## Non-objectifs

- Toasts, fiches (« Carte complète ! », récompense), confettis plein écran, encart « Sécurisez votre carte » :
  côté Angular, hors de ce chantier.
- Données réelles / API (issue #6), écrans commerçant, niveaux de fidélité (`tier` déclaré mais inutilisé).
- Choix définitif de direction par commerce : pour la démo, une direction par défaut par commerce + bascule dans la barre démo.

## Anti-objectifs

- Une carte qui ne s'affiche pas (ou clignote / saute de mise en page) au rendu serveur ou si Rive échoue à charger.
- Perdre l'accessibilité actuelle : le canvas Rive n'est pas lisible par un lecteur d'écran, le texte HTML doit rester.
- Alourdir le bundle initial (runtime Rive et `.riv` chargés à la demande, après l'affichage).
- Un `.riv` généré par script : le RML s'écrit et s'édite à la main (règle de la CLI Rive, ids préservés pour l'éditeur).

## Contraintes

- Outil : **Rive CLI 1.11** (format texte RML), compte connecté (`rive whoami` OK). `rive <projet> --verify` après
  chaque modification, `--screenshot` / `--commands` pour vérifier le rendu, **`--publish`** produit le `.riv` signé
  (exige la session ; le plan du workspace Rive décide d'un éventuel filigrane — à signaler s'il apparaît).
  Toujours consulter `rive docs <topic>` / `rive schema <Type>` plutôt que deviner (types postérieurs à l'entraînement).
- Les images Rive sont PNG / JPEG / WebP : les logos SVG actuels (`public/merchants/*.svg`) ne passent pas tels quels.
- Les binds ne s'appliquent que si une state machine tourne : `defaultStateMachineId` obligatoire sur l'artboard.
- Angular 22 zoneless, SSR (`/card/:token` en `RenderMode.Server`), budgets (initial 500 kB warning), WCAG AA / AXE.
- Runtime web : `@rive-app/canvas` (2.55.x). Par défaut il télécharge son wasm depuis un CDN : on l'auto-héberge.
- Libs taggées (`type:ui` purs inputs/outputs, `platform:web`).

## Approches envisagées

1. **Une direction complète (Premium)** — moitié moins de dessin, mais ne permet pas de comparer les directions.
2. **Les deux directions dans un même `.riv`, enum `style`** — **retenue par l'utilisateur** : on ressent et on compare
   les deux, un seul fichier et un seul contrat avec l'app.
3. **Minimum (inclinaison + coche)** — rapide mais sans création ni victoire, les moments forts à faire ressentir.

## Conception

### 1. Projet Rive (sources versionnées)

- Emplacement (mon choix) : `docs/design/carte-fidelite/rive/` dans le dépôt, à côté des autres sources de design,
  pour qu'un worktree Orca y ait accès (au lieu de `~/Development/rive`, non versionné).
  Contenu : `rive.yaml`, `card.rml` (un ou plusieurs `.rml`), polices, images par défaut ; `build/` ignoré par git.
- Polices embarquées (OFL, redistribuables) : Space Grotesk + Inter (Premium), Fraunces + Inter (Artisanale),
  sous-ensemble latin pour limiter le poids.
- Artboard **« Card »**, ratio carte bancaire (~1,586:1, ex. 340×214 ou multiple), fond transparent autour de la carte.
- Deux groupes de calques « Premium » et « Artisanale » dont l'opacité/visibilité est pilotée par `style`.
- Le `.riv` publié (`rive docs/design/carte-fidelite/rive --publish`) est copié et committé dans
  `apps/loyalty-card/public/rive/loyalty-card.riv`.

### 2. Contrat (View Model « Merchant », tout en data binding)

Mon choix : tout passe par le View Model (API moderne, une seule surface), en gardant les noms de la fiche.

| Propriété                                                    | Type                           | Rôle                                                                                   |
| ------------------------------------------------------------ | ------------------------------ | -------------------------------------------------------------------------------------- |
| `pointerX/Y`                                                 | Number 0–100                   | inclinaison + reflet (blend 2D)                                                        |
| `isHovering`                                                 | Boolean                        | brillance forte                                                                        |
| `stamps`                                                     | Number 0–10                    | coches acquises, sans animation                                                        |
| `stampsRequired`                                             | Number 1–10                    | nombre de cases affichées (ajout : le Café Lumière en a 8)                             |
| `create`                                                     | Trigger                        | animation de création                                                                  |
| `stampAdded`                                                 | Trigger                        | anime la coche n° `stamps`                                                             |
| `complete`                                                   | Trigger                        | victoire                                                                               |
| `reducedMotion`                                              | Boolean                        | fondus courts                                                                          |
| `name`, `reward`                                             | String                         | nom du commerce, libellé de la récompense                                              |
| `surface`, `onSurface`, `primary`, `onPrimary`, `stampEmpty` | Color                          | peau, alignée sur `MerchantColors` de l'app (au lieu de `brand`/`accent` du prototype) |
| `logo`                                                       | Image                          | logo du commerce                                                                       |
| `style`                                                      | Enum `premium` \| `artisanale` | direction                                                                              |
| `tier`                                                       | Number                         | réservé, inutilisé                                                                     |

Le pilotage de l'inclinaison par le pointeur se fait côté site (écriture de `pointerX/Y`), pas par des listeners Rive,
pour garder un seul chemin pointeur + clavier/reduced motion maîtrisé par Angular.

### 3. Intégration Angular

- `MerchantTheme` (`util-theme`) gagne `cardStyle: 'premium' | 'artisanale'` et `logo.raster` (PNG pour Rive).
  Mocks : Fournil → `artisanale`, Lumière → `premium` (mon choix). PNG des logos ajoutés dans `public/merchants/`.
- **Nouveau commerce de démo « Pizzapéro »** (demandé par l'utilisateur), commerce principal de la démo :
  - mock `pizzapero` dans `MOCK_MERCHANT_THEMES`, carte `demo-pizzapero` (6/10) et `demo-pizzapero-complete` (10/10) ;
  - récompense « Une pizza offerte », 10 cases, direction par défaut `artisanale` (pizzeria, comme la peau « Nonna » du prototype) ;
  - codes couleur repris du logo : rouge `#C8161D` (haut de l'ovale), vert `#3E7A1E` → vert clair `#8DB529` (bas),
    lettrage blanc, vert foncé `#2E5E1A` (« L'ORIGINALE ») ; valeurs de départ :
    `primary #C8161D`, `onPrimary #FFFFFF`, `surface #FFF8EE`, `onSurface #1F3D12`, `stampEmpty #6B7F5A`,
    `background #F1E9D8` (clair : les tests existants exigent `onSurface` lisible sur `background`, 4,5:1) ;
    les verts du logo servent dans le dessin Rive (dégradé, Artisanale) ; ajuster si un test de contraste échoue ;
  - logo : **pas de copie du logo déposé** (dépôt public, marque ®). Logo maison : ovale bicolore rouge/vert avec
    « Pizzapéro » en blanc (police script libre, ex. Pacifico ou Lobster, OFL), en SVG (HTML) + PNG (Rive).
- Nouveau composant **`lc-rive-card`** dans `libs/loyalty-card/ui-card` (pur `input()`/`output()`, pas de service applicatif) :
  - inputs : `theme`, `stamps`, `style` (défaut `theme.cardStyle`), et un signal d'événement d'animation
    (`create` | `stampAdded` | `complete`) avec identifiant pour rejouer ;
  - rend toujours `lc-loyalty-card` (HTML) : c'est le rendu SSR, le repli si Rive échoue, et la source de texte
    pour les lecteurs d'écran ;
  - dans le navigateur (`afterNextRender`), import dynamique de `@rive-app/canvas`, wasm servi depuis
    `public/rive/` (`RuntimeLoader.setWasmUrl`), chargement de `/rive/loyalty-card.riv`, binding du View Model ;
    une fois prêt, le canvas (`aria-hidden="true"`) se superpose / remplace visuellement la carte HTML, qui reste
    dans le DOM en `visually-hidden` ; aucun saut de mise en page (même ratio réservé) ;
  - pointeur : `pointermove`/`pointerleave` sur l'hôte → `pointerX/Y`, `isHovering` ; désactivé si `prefers-reduced-motion`,
    qui pilote aussi `reducedMotion` ;
  - nettoyage (`cleanup()` Rive) à la destruction, redimensionnement au changement de taille (`resizeDrawingSurfaceToCanvas`).
- `aria-live="polite"` sur l'annonce des coches (« 4 tampons sur 10 », « Carte complète »).
- **Mode démo** dans `CardPage` (`apps/loyalty-card`) quand l'URL contient `?demo` : barre de boutons (≥ 44 px)
  « Nouvelle carte » (stamps 0 + `create`), « +1 coche » (`stamps+1` + `stampAdded`, puis `complete` à la dernière),
  « Direction : Premium / Artisanale », « Commerce » (bascule entre les mocks). État local en signaux, rien n'est persisté.
- Budgets : le runtime Rive et le `.riv` ne font pas partie du bundle initial (chunk lazy + assets).

### 4. Vérification

- Rive : `--verify` propre, `rive inspect --summary` sans problème, captures `--commands` des états clés (repos, inclinaison,
  coche, victoire, reducedMotion) dans les deux directions, comparées aux captures `docs/design/carte-fidelite/screens/`.
- App : tests unitaires de `lc-rive-card` (rendu HTML de repli, pas d'appel Rive côté serveur, mapping thème → View Model
  isolé en fonction pure testée), vérification au navigateur (Playwright MCP) à 390×844 et desktop, console sans erreur,
  AXE sans violation.
- `npx nx affected -t lint test build` passe.

## Laissé au builder

- Le dessin exact (reflet holographique, grain/papier Artisanale, éclats d'encre), les courbes d'easing, la disposition
  des cases pour 8 ou 10 (grille 5×2 ou 4×2), en suivant le prototype et les captures.
- Le découpage RML (un fichier ou plusieurs) et l'organisation de la state machine (couches, blend states).
- Le détail du mapping des couleurs vers les zones de chaque direction.
