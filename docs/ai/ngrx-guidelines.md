# NgRx Guidelines (NgRx v22)

NgRx ne publie pas (encore) de fichier de règles IA officiel. Ces règles sont rédigées à partir de la documentation officielle
NgRx v22 (https://ngrx.io/guide, sources : https://github.com/ngrx/platform/tree/main/projects/www/src/app/pages/guide)
et des règles du plugin `@ngrx/eslint-plugin` activé dans ce workspace (`ngrx.configs.all`).
En cas de doute sur une API, consulter la doc via le MCP **context7** (`/ngrx/platform`) plutôt que de deviner.

## 1. Choisir le bon outil

| Besoin                                                                                           | Outil                                                                            |
| ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------- |
| État local d'un composant (UI, formulaire, toggle)                                               | `signal()` / `computed()` / `linkedSignal()` Angular                             |
| État d'une feature, partagé par quelques composants                                              | **`signalStore`** (`@ngrx/signals`) fourni au niveau de la route ou du composant |
| Petit état simple sans méthodes (dans un composant/service)                                      | `signalState` + `patchState`                                                     |
| Collections d'entités                                                                            | `withEntities` (`@ngrx/signals/entities`) dans un SignalStore                    |
| Flux événementiel découplé (plusieurs stores réagissent au même événement)                       | Plugin **Events** (`@ngrx/signals/events`)                                       |
| État global de l'application, besoin fort de traçabilité / DevTools / time travel, grosse équipe | **`@ngrx/store`** + `@ngrx/effects` (Redux classique)                            |
| État du router dans le Store global                                                              | `@ngrx/router-store` (déjà fourni dans `apps/shell`)                             |

Par défaut, pour du nouveau code : **SignalStore**. Le Store global (`provideStore`) est déjà configuré dans le shell pour l'état
réellement transverse (session, préférences, router).

## 2. SignalStore (`@ngrx/signals`)

### Structure et ordre des features

- Définir un store par feature, dans une lib `data-access` (`libs/<scope>/data-access`), fichier `<feature>.store.ts`.
- Nommer le store `XxxStore` (ex. `BooksStore`), l'état `XxxState`, l'état initial `initialXxxState` (constante typée).
- Ordonner les features de façon logique, chaque feature ne voyant que ce qui est défini **avant** elle :
  `withState` → `withEntities` → `withLinkedState` → `withProps` → `withComputed` → `withMethods` → `withHooks`.
- Typer l'état explicitement : `withState<BooksState>(initialBooksState)`.
- **Ne jamais mettre un tableau à la racine de l'état** (`withState([])` / `signalState([])`) : utiliser un objet
  (`{ books: [] }`). Règles ESLint `with-state-no-arrays-at-root-level` / `signal-state-no-arrays-at-root-level`.

### Fourniture

- Store de feature : le fournir dans `providers` de la route lazy-loadée ou du composant conteneur (cycle de vie lié à la feature).
- Store vraiment global : `signalStore({ providedIn: 'root' }, ...)`.
- Injection : toujours avec `inject(BooksStore)`.

### État et mises à jour

- L'état est **protégé** par défaut (`protectedState: true`) : le modifier uniquement depuis les méthodes du store via
  `patchState(store, ...)`. Ne pas passer `protectedState: false` sauf pour les tests (préférer `unprotected()` de `@ngrx/signals/testing`).
- `patchState` accepte des objets partiels ou des _state updaters_ purs ; extraire les updaters réutilisables en fonctions
  (`PartialStateUpdater<State>`).
- Mises à jour **immuables** uniquement (pas de mutation d'objets/tableaux de l'état).
- Les membres préfixés par `_` (ex. `_loadInternal`, `_cache`) sont **privés** au store : s'en servir pour masquer les détails d'implémentation.

### Dérivations

- Valeurs dérivées : `withComputed(({ books, filter }) => ({ ... computed(...) }))`.
- État dépendant d'un autre signal mais restant modifiable : `withLinkedState`.
- Dépendances injectées / propriétés non réactives (services, observables, resources) : `withProps`.
- Objet dérivé dont on veut des signaux par propriété : `deepComputed`.

### Méthodes et effets de bord

- Méthodes synchrones : `withMethods((store) => ({ ... }))`, injecter les services en paramètre par défaut :
  `withMethods((store, booksService = inject(BooksService)) => ({ ... }))`.
- Effets réactifs basés RxJS : **`rxMethod<T>(pipe(...))`** (`@ngrx/signals/rxjs-interop`) avec un opérateur
  d'aplatissement choisi consciemment (`switchMap` pour une recherche, `exhaustMap` pour un submit, `concatMap` pour un ordre strict).
- Effets sans RxJS : **`signalMethod<T>(fn)`**.
- Gérer erreurs et succès d'un appel HTTP avec `tapResponse({ next, error, finalize })` (`@ngrx/operators`) : il ne
  termine pas le flux en cas d'erreur.
- Chargement initial : `withHooks({ onInit(store) { store.load(); } })` plutôt que dans le constructeur d'un composant.
- Suivre l'état de chargement avec un statut explicite (`'idle' | 'loading' | 'loaded' | { error: string }`) ou une
  feature réutilisable `withRequestStatus()`.

### Features custom

- Factoriser les comportements transverses (request status, pagination, filtres, persistance) via `signalStoreFeature(...)`.
- Une feature qui dépend de l'état du store hôte déclare ses prérequis avec `type<{ state: ...; props: ...; methods: ... }>()`
  et utilise un type générique (règle `signal-store-feature-should-use-generic-type`).

### Entités (`@ngrx/signals/entities`)

- `withEntities<Book>()` ou, pour plusieurs collections, `withEntities({ entity: type<Book>(), collection: 'book' })`.
- Utiliser les updaters fournis (`addEntity`, `setAllEntities`, `updateEntity`, `upsertEntity`, `removeEntity`, ...) dans `patchState`.
- Si l'identifiant n'est pas `id`, passer `selectId`.

### Events plugin (`@ngrx/signals/events`)

- Grouper les événements par source avec `eventGroup({ source: 'Books Page', events: { opened: type<void>(), queryChanged: type<string>() } })`.
- Les nommer comme des **faits passés** décrits du point de vue de la source (`opened`, `queryChanged`, `loadedSuccess`), pas des commandes.
- Transitions d'état : `withReducer(on(event, ({ payload }) => updater))`.
- Effets de bord : `withEventHandlers((store, events = inject(Events)) => ({ ... }))`, avec `mapResponse` pour mapper vers des événements de succès/échec.
- Dispatcher depuis les composants avec `injectDispatch(bookSearchEvents)`.

### Resources

- Pour du chargement de données basé sur les resources Angular (`resource`, `httpResource`, `rxResource`), les exposer via
  `withProps` et utiliser les resource extensions NgRx (`withPreviousValueOnLoading`, `withValueOnError`, ...) pour éviter
  les valeurs `undefined` pendant le rechargement ou les exceptions en erreur.

### Tests

- Tester le store via `TestBed` en le fournissant (`providers: [BooksStore, { provide: BooksService, useValue: mock }]`).
- Pour poser un état arbitraire dans un test : `patchState(unprotected(store), {...})`.
- Tester les comportements publics (signaux et méthodes), pas l'implémentation interne.

## 3. Store global (`@ngrx/store`, `@ngrx/effects`)

### Actions

- Créer les actions avec `createActionGroup({ source: '[Source]', events: { 'Event Name': props<...>(), ... } })`.
- **Bonne hygiène des actions** : une action = un événement unique, nommé d'après sa source (`[Books Page] Opened`,
  `[Books API] Load Success`). Ne pas réutiliser une même action depuis plusieurs sources.
- Une action décrit _ce qui s'est passé_, pas _ce qu'il faut faire_.
- Ne pas dispatcher plusieurs actions à la suite (`avoid-dispatching-multiple-actions-sequentially`) : créer une action
  d'événement unique et laisser reducers/effects réagir.
- Toujours dispatcher des action creators (`prefer-action-creator-in-dispatch`), payloads inline (`prefer-inline-action-props`).

### Reducers et features

- Utiliser `createFeature({ name, reducer: createReducer(initialState, on(...)) })` : il génère les sélecteurs de base.
- Reducers **purs**, immuables, sans effet de bord ; typer explicitement le retour des `on()` (`on-function-explicit-return-type`).
- Pas de doublon d'action dans un reducer (`avoid-duplicate-actions-in-reducer`), pas de suffixe `Reducer` dans les clés.
- Enregistrer les features au niveau des routes lazy : `providers: [provideState(booksFeature), provideEffects(booksEffects)]`.
- Un seul store global (`no-multiple-global-stores`), injecté via `inject(Store)` sans générique (`no-typed-global-store`).

### Sélecteurs

- Préfixer les sélecteurs par `select` (`selectVisibleBooks`).
- Composer avec `createSelector`, les garder **purs** et mémoïsés ; ne pas mapper ni combiner les sélecteurs dans les composants
  (`avoid-mapping-selectors`, `avoid-combining-selectors`) : créer un sélecteur dédié.
- Dans les composants : `store.selectSignal(selectX)` (signal) de préférence ; ne **jamais** `subscribe` au store
  manuellement (`no-store-subscription`).

### Effects

- Effets fonctionnels : `export const loadBooks = createEffect((actions$ = inject(Actions), api = inject(BooksApi)) => ..., { functional: true })`.
- Utiliser `ofType(actionCreator)` (pas des chaînes), `concatLatestFrom` pour lire l'état (`prefer-concat-latest-from`).
- Gérer les erreurs **dans** l'opérateur d'aplatissement (`mapResponse`/`tapResponse` ou `catchError` interne) pour ne pas tuer l'effet.
- Un effet ne dispatche pas manuellement (`no-dispatch-in-effects`) et ne retourne pas plusieurs actions
  (`no-multiple-actions-in-effects`) ; attention aux boucles (`avoid-cyclic-effects`).
- Effets sans action de sortie : `{ dispatch: false }`.

### Runtime checks

Le shell active tous les runtime checks (immutabilité et sérialisabilité de l'état et des actions, unicité des types
d'action). `strictActionWithinNgZone` est désactivé car l'application est **zoneless**. Ne pas les désactiver pour masquer
une erreur : corriger la cause (ex. pas de `Date`, `Map`, classes ou fonctions dans l'état).

## 4. Interop et templates

- Exposer l'état au template sous forme de **signaux** (SignalStore, `selectSignal`) plutôt que d'observables + `async`.
- Les composants de présentation (`ui`) ne connaissent ni le store ni les services : ils reçoivent des `input()` et émettent des `output()`.
- Seuls les composants conteneurs (libs `feature`) injectent un store.
