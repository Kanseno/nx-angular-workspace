# Fiche mobile — app Flutter iOS / Android

## Questions à couvrir

- Quelles plateformes : iOS, Android, les deux ? Versions minimales visées ?
- Comportement hors ligne : que voit l'utilisateur sans réseau, que se passe-t-il à la reconnexion ?
- Permissions natives (caméra, localisation, notifications, NFC…) : quand les demander, que faire en cas de refus ?
- Deep links / liens universels, notifications push : points d'entrée dans l'app ?
- Publication : nécessite une nouvelle version store ? Impacts review Apple / Google (paiement, données perso) ?
- Parité avec le web : même parcours que le site, ou spécifique mobile ?

## Contraintes du workspace

- App : `apps/mobile` (Flutter, SDK figé dans `.fvmrc`, via FVM).
- Cibles Nx (plugin local `tools/nx-flutter`) : `lint` (`flutter analyze`), `format`, `test`, `build` (APK), `build-ios`, `run`.
- Si l'app consomme l'API : partir du contrat OpenAPI (voir `api.md`).

## Nx & labels

- Projet Nx : `mobile`. Vérification : `npx nx affected -t lint test build` (+ `build-ios` si iOS touché, sur macOS).
- Label d'issue : `area: mobile`.
