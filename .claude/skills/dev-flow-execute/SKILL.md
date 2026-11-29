---
name: dev-flow-execute
description: Use when a conversation starts in an Orca workspace linked to a GitHub issue, or when asked to execute issue #N — runs the issue's plan inline, verifies with nx affected, then finishes the branch.
---

# dev-flow — phase exécution

Seconde moitié du processus dev-flow. Le plan a été conçu et validé avec `dev-flow-design` et vit dans une issue GitHub.
On l'exécute **sans re-brainstormer**.

Annonce : « J'utilise dev-flow-execute pour exécuter le plan de l'issue #<n>. »

## Surcharges de superpowers (priment sur les skills superpowers)

- **Pas de `using-git-worktrees`** : Orca a déjà créé le worktree et la branche `Kanseno/<slug>`.
- **Pas de `test-driven-development`** : ne pas imposer test-qui-échoue-d'abord, ne pas supprimer du code écrit avant
  un test. Écrire les tests que le plan demande.
- **Pas de `requesting-code-review`** entre les tâches, ni de revue de branche en fin d'`executing-plans`.
- **Pas de `subagent-driven-development`** : tout est exécuté inline, dans cette session.
- Seul garde-fou qualité : la vérification finale (étape 5).

## Étapes

1. **Retrouver l'issue**

   ```bash
   orca reference list --worktree current --json
   ```

   Si aucune issue n'est liée (ou hors Orca) : **demande le numéro d'issue** à l'utilisateur, ne devine pas.
   Puis lis-la : `gh issue view <n> --comments`.
   Si l'issue ne contient pas de plan exploitable (pas de tâches `- [ ]`) : **arrête-toi** et signale-le. Ne
   re-brainstorme pas ; la conception se fait avec `dev-flow-design`.

2. **Vérifier l'isolation — sans créer de worktree**

   ```bash
   [ "$(git rev-parse --git-dir)" != "$(git rev-parse --git-common-dir)" ] && echo worktree || echo checkout-principal
   git branch --show-current
   ```

   Si on est dans le checkout principal ou sur `main` : **préviens l'utilisateur et attends son accord** avant de
   modifier quoi que ce soit.

3. **Commiter le plan et le design** — écris le plan dans `docs/superpowers/plans/` et le design doc (bloc `<details>`
   ou premier commentaire) dans `docs/superpowers/specs/`, avec les noms indiqués dans le plan, puis
   `git commit -m "docs: add plan for #<n>"`. Ils voyagent ainsi avec la PR.

4. **Exécuter** — invoque `superpowers:executing-plans` avec les surcharges ci-dessus : tâches dans l'ordre, commits
   comme le plan l'indique, rulings notés quand le plan est ambigu. Pas de pause entre les tâches.

5. **Vérification finale** — via `superpowers:verification-before-completion` :

   ```bash
   npx nx affected -t lint test build
   ```

   Elle doit passer, sortie lue. Sinon, corriger (avec `superpowers:systematic-debugging` si la cause n'est pas évidente)
   et relancer.

6. **Finir la branche** — invoque `superpowers:finishing-a-development-branch` (base : `main` sauf indication du plan).
   - La PR contient `Closes #<n>` dans sa description.
   - **Ne supprime jamais le worktree** : il appartient à Orca.
   - Résume à l'utilisateur les rulings pris pendant l'exécution.
