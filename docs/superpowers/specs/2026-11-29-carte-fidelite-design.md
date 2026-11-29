# Carte de fidélité web — design (maquettes)

Date : 2026-11-29 · Taille : petit livrable (maquettes + prototype d'intention, pas de code produit)

## Intention

Une page web responsive (mobile d'abord) où un client voit sa carte de fidélité après avoir scanné un QR code
à la caisse. Produit **multi-commerces** à terme : la carte est un modèle que chaque commerce habille (logo,
couleurs, nom de la récompense, nombre de cases, 10 par défaut). La carte finale sera réalisée en **Rive** ;
ces maquettes servent de référence d'intention pour le motion designer et de base de validation du look.

## Parcours retenu

- **Le scan ajoute la coche** (QR présenté par le commerçant après paiement).
- **Premier scan** : animation de création de la carte (apparition, retournement, prise des couleurs du commerce)
  puis première coche ; aucun formulaire avant. Ensuite, encart **facultatif** « Sécurisez votre carte »
  (téléphone ou e-mail).
- **Scans suivants** : la carte s'ouvre et la nouvelle coche s'anime.
- **Carte vivante** : inclinaison + brillance au survol souris / au doigt.
- **10/10** : animation de victoire, puis « Récompense débloquée » + action pour la faire valider au comptoir.
- **Après validation** : nouvelle carte vierge.

## Objectifs / non-objectifs

- Objectifs : écrans de chaque état (mobile + desktop), prototype interactif de la carte, preuve que le modèle
  fonctionne avec plusieurs marques.
- Non-objectifs (pour l'instant) : écrans commerçant, niveaux de fidélité (prévu dans un second temps — laisser
  la place dans le design), fichier `.riv`, code Angular.
- Anti-objectifs : une carte qui n'est belle qu'avec une seule marque ; des animations qui ralentissent l'accès à
  l'information (nombre de coches lisible immédiatement) ; échec WCAG AA (contraste, `prefers-reduced-motion`).

## Approches considérées

1. **Canevas Design : écrans + prototype animé CSS/JS** — retenue par l'utilisateur : on ressent les animations,
   référence précise pour Rive.
2. Écrans statiques + storyboard d'animation — plus rapide mais ne fait pas ressentir l'interaction, cœur du produit.
3. Prototype dans `apps/shell` (Angular) — prématuré avant validation du look.

## Contenu du canevas

- Artboards mobile (390×844) et desktop pour : création de carte, 1re coche + encart sécurisation, carte en cours,
  nouvelle coche, victoire, récompense à valider, nouvelle carte.
- Prototype interactif de la carte (tilt, brillance, ajout de coche, victoire), utilisable au doigt.
- Deux directions visuelles contrastées (choix de Claude, l'utilisateur n'en a pas imposé) — l'utilisateur choisit.
- 2–3 « peaux » de commerces fictifs pour valider le modèle multi-marques.

## Laissé au designer (appels de Claude)

- Les deux directions visuelles, la typographie, les commerces fictifs.
- Respect de `prefers-reduced-motion` : animations remplacées par des transitions sobres.
