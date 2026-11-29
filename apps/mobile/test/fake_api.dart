import 'dart:convert';

import 'package:api_client/api.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

const testCode = '6b1f0c2a-3d4e-4f5a-8b6c-7d8e9f0a1b2c';

/// API client answering through [handler].
ApiClient fakeClient(MockClientHandler handler) =>
    ApiClient(basePath: 'http://api.test')..client = MockClient(handler);

http.Response jsonResponse(Object body, [int status = 200]) => http.Response(
  jsonEncode(body),
  status,
  headers: {'content-type': 'application/json; charset=utf-8'},
);

Map<String, Object> stampCodeJson({
  String status = 'pending',
  int stamps = 2,
  Duration expiresIn = const Duration(minutes: 5),
}) => {
  'code': testCode,
  'merchantId': 'fournil',
  'stamps': stamps,
  'expiresAt': DateTime.now().add(expiresIn).toUtc().toIso8601String(),
  'status': status,
};
