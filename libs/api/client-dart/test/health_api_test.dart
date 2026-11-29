import 'dart:convert';

import 'package:api_client/api.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:test/test.dart';

void main() {
  test(
    'getHealth calls GET <basePath>/api/health and decodes the body',
    () async {
      final mock = MockClient((request) async {
        expect(request.method, 'GET');
        expect(request.url.toString(), 'http://x/api/health');
        return http.Response(
          jsonEncode({'status': 'ok', 'uptime': 1.5}),
          200,
          headers: {'content-type': 'application/json'},
        );
      });
      final apiClient = ApiClient(basePath: 'http://x')..client = mock;

      final health = await HealthApi(apiClient).getHealth();

      expect(health?.status, HealthDtoStatusEnum.ok);
      expect(health?.uptime, 1.5);
    },
  );

  test('getHealth throws ApiException on a server error', () async {
    final mock = MockClient((_) async => http.Response('boom', 500));
    final apiClient = ApiClient(basePath: 'http://x')..client = mock;

    expect(HealthApi(apiClient).getHealth(), throwsA(isA<ApiException>()));
  });
}
