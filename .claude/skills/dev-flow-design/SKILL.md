---
name: dev-flow-design
description: Use when starting the design of any new feature or change in this workspace (mobile, web, design, backoffice, api) — wraps superpowers brainstorming and writing-plans, then creates the GitHub issue with the plan.
---

# dev-flow — phase conception

Première moitié du processus dev-flow du workspace. Elle s'appuie sur superpowers et produit **une issue GitHub contenant
le plan**. L'exécution se fait ensuite dans une conversation Orca créée depuis cette issue (skill `dev-flow-execute`).

Annonce : « J'utilise dev-flow-design pour concevoir ce changement. »

## Surcharges de superpowers (priment sur les skills superpowers)

- **Pas de worktree** en conception : on ne touche pas au code. Orca créera le worktree à l'exécution.
- **Pas de TDD dans le plan** : aucune étape « écrire le test qui échoue / le voir échouer ». Une tâche peut contenir des
  tests quand ils ont du sens, sans obligation.
- **Pas de choix d'exécution** en fin de `writing-plans` (subagent-driven / native) : on le remplace par la création d'issue
  (étape 5). L'en-tête du plan indique `superpowers:executing-plans` via `dev-flow-execute`.
- **Pas de `requesting-code-review`**, pas de `subagent-driven-development`.

## Étapes

1. **Brainstorming** — invoque `superpowers:brainstorming` et suis-le.
2. **Adapter au type de travail** — dès que le type est clair, lis la ou les fiches correspondantes (un sujet peut en
   toucher plusieurs, ex. api + backoffice) et couvre leurs points dans la conversation, sans les réciter comme une liste :
   - `references/mobile.md` — app Flutter iOS / Android
   - `references/web.md` — site Angular
   - `references/design.md` — maquettes, animations, design system
   - `references/backoffice.md` — outils internes, admin
   - `references/api.md` — backend, contrat d'API
     Note les labels `area:` / `scope:` et le scope Nx qu'elles indiquent : ils servent aux étapes 4 et 5.
3. **Design doc** — comme le prévoit brainstorming (`docs/superpowers/specs/YYYY-MM-DD-<sujet>-design.md`), validé par
   l'utilisateur. Ne le commite pas sur la branche courante si elle n'est pas dédiée : il voyagera dans l'issue.
4. **Plan** — invoque `superpowers:writing-plans` avec les surcharges ci-dessus. La dernière tâche du plan est toujours la
   vérification finale : `npx nx affected -t lint test build` doit passer. Fais valider le plan par l'utilisateur.
5. **Issue** — une fois le plan validé, écris le corps dans un fichier temporaire (scratchpad) :

   ```markdown
   <contenu complet du plan .md>

   <details><summary>Design</summary>

   <contenu complet du design doc>

   </details>
   ```

   Si le corps dépasse **60 000 caractères** (`wc -c`), retire le bloc `<details>` et demande au bot de poster le design
   doc en premier commentaire.

   Envoie au bot :

   ```bash
   orca orchestration send --to "bot:GitHub Issue" --type handoff \
     --subject "<titre court du changement>" \
     --body-file <fichier>
   ```

   En tête du fichier (avant le plan), ajoute une ligne d'instruction pour le bot : titre de l'issue, labels
   `area: <type>` (à créer s'il n'existe pas), `scope: <…>` existant si pertinent, `status: ready`, et « utilise le reste
   du fichier tel quel comme corps de l'issue ».

6. **Retour** — attends la réponse avec `orca orchestration check` et donne le lien de l'issue à l'utilisateur, avec
   un rappel : « Crée la conversation depuis cette issue dans Orca pour lancer l'exécution (dev-flow-execute). »

   **Si le bot ne répond pas ou échoue** : propose `gh issue create --title … --body-file … --label …` et ne l'exécute
   qu'après confirmation explicite de l'utilisateur. Jamais en silence.
