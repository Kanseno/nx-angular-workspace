import 'package:api_client/api.dart';
import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';

const _apiUrlFromEnvironment = String.fromEnvironment('API_URL');

/// Base URL of the API: `--dart-define=API_URL=...` when given, otherwise the
/// host machine as seen from the Android emulator (10.0.2.2) or the iOS simulator.
String defaultApiUrl({bool? isAndroid}) {
  if (_apiUrlFromEnvironment.isNotEmpty) return _apiUrlFromEnvironment;
  final android = isAndroid ?? defaultTargetPlatform == TargetPlatform.android;
  return android ? 'http://10.0.2.2:3000' : 'http://localhost:3000';
}

/// Shows whether the backend answers, through the client generated from the OpenAPI contract.
class ApiStatus extends StatefulWidget {
  const ApiStatus({super.key, required this.api});

  final HealthApi api;

  @override
  State<ApiStatus> createState() => _ApiStatusState();
}

class _ApiStatusState extends State<ApiStatus> {
  late final Future<HealthDto?> _health = widget.api.getHealth();

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<HealthDto?>(
      future: _health,
      builder: (context, snapshot) {
        final String label;
        if (snapshot.connectionState != ConnectionState.done) {
          label = 'API : vérification…';
        } else if (snapshot.hasError || snapshot.data == null) {
          label = 'API indisponible';
        } else {
          label = 'API : ${snapshot.data!.status}';
        }
        return Semantics(liveRegion: true, child: Text(label));
      },
    );
  }
}
