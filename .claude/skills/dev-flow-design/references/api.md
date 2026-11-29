# Fiche api — backend et contrat

## Questions à couvrir

- Qui consomme l'endpoint (web, mobile, backoffice, tiers) et quel besoin exact ?
- Contrat d'abord : ressources, verbes, payloads, codes d'erreur — à figer avant d'implémenter.
- Compatibilité : changement cassant pour une version mobile déjà publiée ? Versioning nécessaire ?
- Authentification / autorisation : qui a le droit d'appeler, par rôle ?
- Format d'erreur commun, validation des entrées, pagination, idempotence des écritures.
- Données : migration, données existantes, données personnelles (RGPD).

## Contraintes du workspace

- **Contrat OpenAPI d'abord** : il est la source de vérité, les clients (Angular, Flutter) en dérivent.
- Backend NestJS (voir la branche / l'issue « NestJS backend with an OpenAPI contract » si pas encore sur `main`).
- Prévoir l'impact sur chaque client dans le plan (tâches web / mobile associées).

## Nx & labels

- Projets API et libs de contrat partagées (`scope:shared` pour les types générés).
- Label d'issue : `area: api`.
