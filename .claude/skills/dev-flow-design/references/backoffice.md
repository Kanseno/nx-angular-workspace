# Fiche backoffice — outils internes / admin

## Questions à couvrir

- Qui l'utilise (rôles) et que chacun peut-il voir / modifier ? Que se passe-t-il pour un rôle non autorisé ?
- Volume de données : tableaux avec tri, filtres, recherche, pagination (côté serveur ?), export ?
- Formulaires : validations, champs dépendants, brouillon, confirmation des actions destructives.
- Traçabilité : faut-il historiser qui a modifié quoi ?
- Erreurs et concurrence : deux personnes modifient la même donnée ?

## Contraintes du workspace

- Angular (mêmes règles que `web.md`), formulaires en **Signal Forms**.
- État : SignalStore dans une lib `type:data-access` (`docs/ai/ngrx-guidelines.md`), statut de requête explicite.
- Les endpoints viennent du contrat d'API (voir `api.md`) ; les droits sont vérifiés **côté API**, l'UI ne fait que masquer.

## Nx & labels

- Libs `libs/<scope>/feature-*`, `ui-*`, `data-access-*`.
- Label d'issue : `area: backoffice` (+ `area: api` si de nouveaux endpoints sont nécessaires).
