# Carte de fidélité — sources de design

Sources du canevas Claude Design « Carte de fidélité », extraites pour les agents (Orca, Claude Code, Codex…) qui
travaillent dans ce dépôt. Spec fonctionnelle : [`docs/superpowers/specs/2026-11-29-carte-fidelite-design.md`](../../superpowers/specs/2026-11-29-carte-fidelite-design.md).
Canevas d'origine (privé, partage via le menu Partager) : https://claude.ai/artifact/6uJi4QEADjE11zVNYYrxi2

> Ces fichiers sont une **référence de design**, pas du code de production. L'implémentation se fera en Angular
> (SCSS, zoneless, libs taggées — voir `CLAUDE.md`) avec la carte animée en **Rive**.

## Contenu

| Chemin                                   | Rôle                                                                                                                                                                                          |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `prototype.html`                         | Prototype **autonome** (HTML + JS, sans dépendance hors Google Fonts). C'est le fichier à ouvrir.                                                                                             |
| `loyalty.css`                            | Toutes les règles visuelles : peaux de commerces, deux directions, animations, poses figées, desktop.                                                                                         |
| `screens/*.png`                          | Captures de chaque état, mobile 390×844 et desktop 1280×800, pour les deux directions.                                                                                                        |
| `canvas/*.dc.html`, `canvas/canvas.json` | Sources brutes du canevas (format Design Component). Elles ont besoin du runtime du canevas pour s'afficher : à lire, pas à ouvrir. `Rive-Spec.dc.html` contient la fiche du motion designer. |

## Ouvrir le prototype

Il faut un serveur HTTP (le CSS est chargé en relatif) :

```sh
npx http-server docs/design/carte-fidelite -p 8765   # ou : python3 -m http.server 8765 -d docs/design/carte-fidelite
```

Puis, dans le navigateur d'Orca ou tout autre : `http://127.0.0.1:8765/prototype.html`.

Paramètres d'URL (facultatifs) :

- `dir=premium|craft` — direction visuelle (Premium holographique / Artisanale tampon encreur).
- `merchant=nonna|mistral|kumo` — commerce fictif (peau).
- `step=live|creating|first|progress|newstamp|victory|reward|fresh` — `live` (défaut) est jouable, avec la barre
  « Démo » qui simule le scan, la 1ʳᵉ visite et la validation ; les autres valeurs affichent l'écran figé.

Exemple : `prototype.html?step=victory&dir=craft&merchant=mistral`.

## États (parcours)

| #   | `step`     | Écran                                                                                                    | Captures                   |
| --- | ---------- | -------------------------------------------------------------------------------------------------------- | -------------------------- |
| 1   | `creating` | Création de la carte (1ʳᵉ visite) : arrivée en bascule, teinte aux couleurs du commerce, cases une à une | `screens/*-1-creating.png` |
| 2   | `first`    | 1ʳᵉ coche + encart facultatif « Gardez votre carte en sécurité » (téléphone ou e-mail)                   | `screens/*-2-first.png`    |
| 3   | `progress` | Carte en cours (6/10)                                                                                    | `screens/*-3-progress.png` |
| 4   | `newstamp` | Nouvelle coche : toast « +1 coche », animation de la coche                                               | `screens/*-4-newstamp.png` |
| 5   | `victory`  | 10/10 : tour de la carte, vague sur les coches, confettis, fiche « Carte complète ! »                    | `screens/*-5-victory.png`  |
| 6   | `reward`   | Récompense à présenter au comptoir, en attente de validation commerçant                                  | `screens/*-6-reward.png`   |
| 7   | `fresh`    | Nouvelle carte vierge, pastille « 1 carte complétée » (place réservée aux futurs niveaux)                | `screens/*-7-fresh.png`    |

Desktop (≥ 880 px de large, via container query) : `screens/*-desktop.png`.

## Repères pour l'implémentation

- **Peau d'un commerce** = 5 variables CSS (`--brand`, `--brand-mid`, `--brand-deep`, `--accent`, `--ink`), voir
  `.m-nonna` / `.m-mistral` / `.m-kumo` en tête de `loyalty.css`, plus nom, récompense et unité (« pizza / pizzas »).
- **Direction** = classe `.dir-premium` ou `.dir-craft` sur la racine ; polices Space Grotesk + Inter (Premium),
  Fraunces + Inter (Artisanale).
- **Inclinaison** : ±9° en X, ±12° en Y selon la position du pointeur sur la carte, reflet radial qui suit le
  doigt, retour en 0,5 s. Désactivée si `prefers-reduced-motion`.
- **Timings** : création 1,5 s ; coche 0,6 s ; victoire 1,3 s, puis la fiche s'ouvre ~1,8 s plus tard.
- **Rive** : inputs prévus `pointerX`, `pointerY`, `isHovering`, `stamps`, `create`, `stampAdded`, `complete`,
  `reducedMotion` ; data binding `name`, `reward`, `brand`, `accent`, `logo`, `style`, `tier` (réservé).
  Détail dans `canvas/Rive-Spec.dc.html`. Toasts, fiches et confettis restent côté Angular.
- **Accessibilité** : texte ≥ 4,5:1, cibles ≥ 44 px, `aria-live` pour l'annonce des coches, version sobre des
  animations si `prefers-reduced-motion`.
- **Données fictives** : commerces, code `R-4827`. Hors périmètre : écrans commerçant, niveaux de fidélité.

## Rive

La carte animée de l'app (`apps/loyalty-card`, composant `lc-rive-card`) est un projet Rive CLI (RML écrit à la main)
dans [`rive/`](rive/) : `rive.yaml`, `data.rml` (View Model `Merchant`, enum `CardStyle`, convertisseurs, assets),
`card.rml` (artboard et state machine `Card`), polices OFL (sous-ensemble latin, instances statiques) et logo par
défaut. Le `.riv` publié est committé dans `apps/loyalty-card/public/rive/loyalty-card.riv`.

Contrat (noms publics, ne pas renommer) : `pointerX`, `pointerY` (0–100, 50 = neutre), `isHovering`, `stamps`,
`stampsRequired`, triggers `create`, `stampAdded`, `complete`, `reducedMotion`, `name`, `reward`, couleurs
`surface`, `onSurface`, `primary`, `onPrimary`, `stampEmpty` (mêmes rôles que `MerchantColors`), image `logo`,
enum `style` (`premium` | `artisanale`), `tier` (réservé).

```bash
cd docs/design/carte-fidelite/rive
rive . --verify && rive inspect . --summary           # après chaque modification
rive . --screenshot=build/card.png --advance=1 \
  --data=style=premium --data=stamps=5 --data=stampsRequired=8   # capture (dans build/, ignoré)
rive .                                                # aperçu interactif
rive whoami                                           # session requise pour publier
rive . --publish                                      # .riv signé dans build/
cp build/loyalty-card.riv ../../../../apps/loyalty-card/public/rive/loyalty-card.riv
```

Rendu **Canvas 2D uniquement** (runtime `@rive-app/canvas`) : ce runtime ouvre un contexte WebGL2 caché pour les
dessins que Canvas 2D ne sait pas faire. Ne pas utiliser `Feather`, `fillRule="clockwise"`, de contour décentré
(`strokePosition`) ni de remplissage par image : ombre, halo et lueurs sont faits de dégradés et de formes superposées.
Pour vérifier, compter les appels à `getContext('webgl2')` dans le navigateur (doit rester à 0).

Limites connues : pas de vraie 3D sur un nœud Rive (seulement via scripts GPU), l'inclinaison est donc simulée en 2D
(rotation, compression, reflet et ombre qui suivent le pointeur) ; la grille sait se disposer en 5×2 (10 cases) ou
4×2 (8 cases).
