import 'package:api_client/api.dart';
import 'package:material_ui/material_ui.dart';

import 'api_status.dart';
import 'merchant_home_page.dart';
import 'web_url.dart';

void main() {
  runApp(const MerchantApp());
}

/// Merchant app of the loyalty card demo: issues one-time stamp QR codes.
class MerchantApp extends StatelessWidget {
  const MerchantApp({super.key, this.client});

  /// API client; defaults to `--dart-define=API_URL` (see [defaultApiUrl]).
  final ApiClient? client;

  @override
  Widget build(BuildContext context) {
    final client = this.client ?? ApiClient(basePath: defaultApiUrl());
    return MaterialApp(
      title: 'Carte fidélité — Restaurateur',
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(seedColor: const Color(0xFF9A3F12)),
      ),
      home: MerchantHomePage(
        stampCodes: StampCodesApi(client),
        merchants: MerchantsApi(client),
        health: HealthApi(client),
        webUrl: defaultWebUrl(),
      ),
    );
  }
}
