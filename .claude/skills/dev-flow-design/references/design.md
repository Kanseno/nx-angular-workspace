# Fiche design — maquettes, animations, design system

## Questions à couvrir

- Qu'est-ce que l'utilisateur doit ressentir / comprendre en voyant l'écran ? Références aimées ou détestées ?
- Livrable attendu : maquette pour valider, composant UI réutilisable, animation, tokens ?
- Cible : web, mobile, les deux ? Le rendu doit-il être identique ou adapté à chaque plateforme ?
- Tous les états : vide, chargement, erreur, succès, contenu long, petit écran, mode sombre.
- Accessibilité visuelle : contrastes AA, tailles de texte, animations réduites (`prefers-reduced-motion`).

## Contraintes du workspace

- Proposer le **visual companion** de brainstorming pour montrer des maquettes / options côte à côte.
- Animations : Rive (MCP Rive sur `:9791` si l'éditeur est ouvert, projets dans `~/Development/rive`).
- Composants de présentation dans des libs `type:ui` (purs `input()` / `output()`, sans store ni service), souvent `scope:shared`.

## Nx & labels

- Libs `libs/shared/ui-<nom>` ou `libs/<scope>/ui-<nom>`.
- Label d'issue : `area: design` (+ `area: web` / `area: mobile` si implémenté dans la foulée).
