# dev-flow — processus de développement basé sur superpowers

Date : 2026-11-29 · Statut : en revue

## Intention

Formaliser un processus de dev en deux temps, adossé à [superpowers](https://github.com/obra/superpowers) mais adapté au
workspace (mobile Flutter, site web Angular, design, backoffice, API) et à Orca :

1. **Conception** (conversation classique) : brainstorming adapté au type de travail → plan → issue GitHub contenant le plan.
2. **Exécution** (conversation Orca créée depuis l'issue) : exécution du plan inline → vérification finale → fin de branche.

Pourquoi : garder la rigueur conception/plan de superpowers, mais alléger l'exécution (pas de TDD imposé, pas de revue
entre tâches, pas de sous-agent par tâche) et brancher le plan sur le suivi GitHub/Orca.

## Objectifs

- Un brainstorming qui pose les bonnes questions selon le type de travail.
- Le plan validé devient une issue GitHub (via le bot Orca « GitHub Issue »), source de vérité pour l'exécution.
- Une conversation Orca lancée depuis l'issue retrouve le plan et l'exécute sans re-brainstormer.
- Seul garde-fou qualité obligatoire : `npx nx affected -t lint test build` vert avant de finir.

## Non-objectifs

- Pas de fork de superpowers : on profite de ses mises à jour.
- Pas de TDD imposé, pas de `requesting-code-review` entre tâches, pas de `subagent-driven-development`.
- Pas de gestion de worktree : Orca crée déjà un worktree + branche `Kanseno/<slug>` par tâche.

## Anti-objectifs

- Que superpowers reprenne la main (TDD, revue, worktree) parce que ses skills sont plus « insistants » que dev-flow.
- Un plan qui diverge entre l'issue et ce qui est exécuté.

## Approches considérées

- **A. Deux skills légers dans le repo, au-dessus de superpowers** — retenue. Ils invoquent les skills superpowers et
  déclarent explicitement les surcharges (les instructions utilisateur/projet priment sur les skills). Versionnés, partagés
  à l'équipe, compatibles mises à jour upstream.
- B. Fork de superpowers en plugin maison — contrôle total mais ~15 skills à maintenir pour en modifier 4, plus de mises à jour.
- C. Règles seules dans `CLAUDE.md` — trop fragile face aux « YOU MUST » des skills, et ne permet pas d'adapter le brainstorming.

## Design

### Fichiers

```
.claude/skills/dev-flow-design/
  SKILL.md
  references/mobile.md
  references/web.md
  references/design.md
  references/backoffice.md
  references/api.md
.claude/skills/dev-flow-execute/
  SKILL.md
.agents/skills/dev-flow-design   -> symlink vers ../../.claude/skills/dev-flow-design   (Codex, OpenCode…)
.agents/skills/dev-flow-execute  -> symlink vers ../../.claude/skills/dev-flow-execute
CLAUDE.md, AGENTS.md             -> section « Workflow » réécrite
```

### `dev-flow-design` (phase conception)

Déclencheur : toute nouvelle feature / changement à concevoir dans le workspace (remplace l'entrée directe dans
`superpowers:brainstorming`).

1. Invoque `superpowers:brainstorming`.
2. Dès que le type de travail est clair, lit la ou les références correspondantes et couvre leurs points pendant la
   conversation (un sujet peut toucher plusieurs types, ex. API + backoffice) :
   - **mobile** : Flutter iOS + Android (`apps/mobile`, FVM), hors-ligne, permissions, publication stores, deep links.
   - **web** : Angular `apps/shell`, mobile-first/responsive, SEO/SSR, accessibilité, perf.
   - **design** : maquettes via le visual companion, Rive pour les animations, tokens/design system, états (vide, erreur, chargement).
   - **backoffice** : rôles/permissions, tableaux (tri, filtre, pagination), formulaires, NgRx SignalStore.
   - **api** : contrat OpenAPI d'abord, NestJS, versioning, auth, erreurs, impact clients (web + mobile).
     Chaque référence indique aussi le scope Nx (`scope:<domaine>`, type de lib) et le label d'issue `area: <type>`.
3. Design doc rédigé comme d'habitude (`docs/superpowers/specs/…`), validé par l'utilisateur.
4. Invoque `superpowers:writing-plans` avec ces surcharges :
   - pas d'étapes « test qui échoue d'abord » ; des tests peuvent figurer dans une tâche quand ils ont du sens, sans obligation ;
   - le plan termine par la tâche de vérification finale (`npx nx affected -t lint test build`) ;
   - remplace le choix d'exécution final de writing-plans par la création d'issue.
5. Après validation du plan par l'utilisateur, envoie au bot :
   `orca orchestration send --to "bot:GitHub Issue" --type handoff --subject "<titre>" --body-file <fichier>`
   Corps de l'issue : le plan `.md` complet, puis le design doc dans un bloc `<details>`. Labels demandés :
   `area: <type>` (créé par le bot s'il n'existe pas), `scope: <…>` existant si pertinent, `status: ready`.
   Si le corps dépasse 60 000 caractères, le design doc part en premier commentaire.
6. Attend la réponse du bot (`orca orchestration check`) et donne le lien de l'issue à l'utilisateur.

### `dev-flow-execute` (phase exécution)

Déclencheur : conversation démarrée dans un workspace Orca lié à une issue, ou demande « exécute l'issue #N ».

1. Retrouve l'issue : `orca reference list --worktree current --json`, sinon demande le numéro. Lit le plan avec
   `gh issue view <n>`.
2. **Ne crée pas de worktree** : vérifie seulement qu'on est dans un worktree (sinon prévient avant de toucher au code).
3. Premier commit : écrit le plan et le design doc dans `docs/superpowers/plans|specs/` pour qu'ils voyagent avec la PR.
4. Invoque `superpowers:executing-plans` (inline, une seule session) avec ces surcharges : ignorer
   `test-driven-development`, `requesting-code-review` et `subagent-driven-development`.
5. Vérification finale via `superpowers:verification-before-completion` : `npx nx affected -t lint test build` doit
   passer, sortie à l'appui.
6. Invoque `superpowers:finishing-a-development-branch` (merge / PR / garder / abandonner). La PR contient
   `Closes #<n>`. Le worktree, géré par Orca, n'est pas supprimé par l'agent.

### `CLAUDE.md` / `AGENTS.md`

Section « Workflow » réécrite : `dev-flow-design` → issue → `dev-flow-execute`, TDD / revue entre tâches / sous-agent par
tâche / worktree explicitement désactivés, vérification finale conservée.

## Choix faits par Claude (à vérifier)

- Labels de type nommés `area: <type>`, dans la lignée des préfixes existants (`scope:`, `type:`, `status:`).
- Le design doc accompagne le plan dans l'issue, et les deux sont commités au début de l'exécution.
- Skills canoniques dans `.claude/skills`, symlinks dans `.agents/skills` pour les autres agents.
- L'agent ne supprime jamais le worktree Orca en fin de branche.

## Laissé au builder

- Formulation exacte des skills et des références (courtes, actionnables, en français).
- Fallback si le bot ne répond pas : proposer `gh issue create` après confirmation de l'utilisateur.
