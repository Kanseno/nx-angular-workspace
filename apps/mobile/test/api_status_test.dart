import 'dart:convert';

import 'package:api_client/api.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';
import 'package:mobile/api_status.dart';

HealthApi _api(MockClientHandler handler) =>
    HealthApi(ApiClient(basePath: 'http://x')..client = MockClient(handler));

Future<void> _pump(WidgetTester tester, HealthApi api) async {
  await tester.pumpWidget(
    MaterialApp(
      home: Scaffold(body: ApiStatus(api: api)),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('shows "API : ok" when the health endpoint answers', (
    tester,
  ) async {
    await _pump(
      tester,
      _api(
        (_) async => http.Response(
          jsonEncode({'status': 'ok', 'uptime': 1}),
          200,
          headers: {'content-type': 'application/json'},
        ),
      ),
    );

    expect(find.text('API : ok'), findsOneWidget);
  });

  testWidgets('shows "API indisponible" on a server error', (tester) async {
    await _pump(tester, _api((_) async => http.Response('boom', 500)));

    expect(find.text('API indisponible'), findsOneWidget);
  });

  testWidgets('shows "API indisponible" when the network fails', (
    tester,
  ) async {
    await _pump(
      tester,
      _api((_) async => throw http.ClientException('connection refused')),
    );

    expect(find.text('API indisponible'), findsOneWidget);
  });

  test('defaultApiUrl targets the host machine from the Android emulator', () {
    expect(defaultApiUrl(isAndroid: true), 'http://10.0.2.2:3000');
    expect(defaultApiUrl(isAndroid: false), 'http://localhost:3000');
  });
}
