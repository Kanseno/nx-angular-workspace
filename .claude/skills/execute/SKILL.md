---
name: execute
description: Use when a conversation starts in an Orca workspace linked to a GitHub issue, or when asked to execute issue #N — starts from an up-to-date main, runs the issue's plan inline, verifies with nx affected, then opens the pull request.
---

# dev-flow — phase exécution

Seconde moitié du processus dev-flow. Le plan a été conçu et validé avec `design` et vit dans une issue GitHub.
On l'exécute **sans re-brainstormer**.

Annonce : « J'utilise execute pour exécuter le plan de l'issue #<n>. »

## Surcharges de superpowers (priment sur les skills superpowers)

- **Pas de `using-git-worktrees`** : Orca a déjà créé le worktree et la branche `Kanseno/<slug>`.
- **Pas de `test-driven-development`** : ne pas imposer test-qui-échoue-d'abord, ne pas supprimer du code écrit avant
  un test. Écrire les tests que le plan demande.
- **Pas de `requesting-code-review`** entre les tâches, ni de revue de branche en fin d'`executing-plans`.
- **Pas de `subagent-driven-development`** : tout est exécuté inline, dans cette session.
- **Pas de `finishing-a-development-branch`** : pas de menu en fin de travail, on ouvre directement la PR (étape 7).
- Seul garde-fou qualité : la vérification finale (étape 6).

## Étapes

1. **Retrouver l'issue**

   ```bash
   orca reference list --worktree current --json
   ```

   Si aucune issue n'est liée (ou hors Orca) : **demande le numéro d'issue** à l'utilisateur, ne devine pas.
   Puis lis-la : `gh issue view <n> --comments`.
   Si l'issue ne contient pas de plan exploitable (pas de tâches `- [ ]`) : **arrête-toi** et signale-le. Ne
   re-brainstorme pas ; la conception se fait avec `design`.

2. **Vérifier l'isolation — sans créer de worktree**

   ```bash
   [ "$(git rev-parse --git-dir)" != "$(git rev-parse --git-common-dir)" ] && echo worktree || echo checkout-principal
   git branch --show-current
   ```

   Si on est dans le checkout principal ou sur `main` : **préviens l'utilisateur et attends son accord** avant de
   modifier quoi que ce soit.

3. **Partir de `main` à jour** — la branche doit partir du dernier `origin/main`, et le `main` local doit être à jour.

   ```bash
   git fetch origin main
   git rev-list --left-right --count main...origin/main   # attendu : 0	0
   git merge-base --is-ancestor origin/main HEAD && echo "branche à jour" || echo "branche en retard"
   git status --porcelain                                  # attendu : vide
   ```

   - **`main` local en retard** (`0	N`) : l'avancer en fast-forward. S'il est extrait dans le checkout principal
     (`git worktree list` le montre `[main]`) : `git -C <chemin du checkout principal> pull --ff-only origin main` ;
     sinon : `git fetch origin main:main`.
   - **`main` local divergent** (`N	…` avec N > 0, des commits absents d'`origin/main`) : **arrête-toi** et préviens
     l'utilisateur. Ne pas réécrire `main`.
   - **Branche en retard** sur `origin/main`, arbre propre : `git rebase origin/main`. Si le rebase s'arrête sur un
     conflit : `git rebase --abort`, puis préviens l'utilisateur.
   - **Arbre non propre** : ne rien rebaser ; montre `git status` à l'utilisateur et attends sa décision.

   Ne continue qu'une fois `main` égal à `origin/main` et la branche partant d'`origin/main`.

4. **Commiter le plan et le design** — écris le plan dans `docs/superpowers/plans/` et le design doc (bloc `<details>`
   ou premier commentaire) dans `docs/superpowers/specs/`, avec les noms indiqués dans le plan, puis
   `git commit -m "docs: add plan for #<n>"`. Ils voyagent ainsi avec la PR.

5. **Exécuter** — invoque `superpowers:executing-plans` avec les surcharges ci-dessus : tâches dans l'ordre, commits
   comme le plan l'indique, rulings notés quand le plan est ambigu. Pas de pause entre les tâches.

6. **Vérification finale** — via `superpowers:verification-before-completion` :

   ```bash
   npx nx affected -t lint test build
   ```

   Elle doit passer, sortie lue. Sinon, corriger (avec `superpowers:systematic-debugging` si la cause n'est pas évidente)
   et relancer.

7. **Ouvrir la PR** — directement, sans demander comment finir la branche.

   ```bash
   git fetch origin main
   git merge-tree --write-tree HEAD origin/main >/dev/null && echo "pas de conflit" || echo "conflit"
   ```

   - Si `main` a bougé **avec conflit** : `git rebase origin/main`, résous, relance l'étape 6, puis continue. Si le
     conflit n'est pas évident à résoudre, arrête-toi et préviens l'utilisateur.
   - Puis :

     ```bash
     git push -u origin HEAD
     gh pr create --base main --title "<type>(<scope>): <résumé>" --body-file <fichier du scratchpad>
     ```

     Titre au format Conventional Commits. Corps en français, dans le style des PR existantes
     (`gh pr list --state merged --limit 3 --json body`) : `Closes #<n>`, **Pourquoi**, **Changements**, **À savoir**
     (écarts au plan, limites, points d'attention), **Vérification** (commandes lancées et résultat réel).

   - Ne jamais forcer un push (`--force`) sans demande explicite de l'utilisateur.
   - **Ne supprime jamais le worktree** : il appartient à Orca, les retours de revue s'y traitent.

8. **Retour à l'utilisateur** — le lien de la PR et la liste des rulings pris pendant l'exécution, chacun avec ce
   qu'il coûte s'il est faux.
