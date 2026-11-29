# api_client (`api-client-dart`)

Dart client for the API, **generated** from [`libs/api/contract/openapi.json`](../contract/openapi.json) by
[openapi-generator](https://openapi-generator.tech) (`dart` generator). Do not edit `lib/`: run
`npx nx run api-client-dart:generate` (needs Java 11+) and commit the result.

```dart
import 'package:api_client/api.dart';

final health = await HealthApi(ApiClient(basePath: 'http://localhost:3000')).getHealth();
```

`pubspec.yaml`, `analysis_options.yaml`, this README and `test/` are hand-written (see `.openapi-generator-ignore`).
