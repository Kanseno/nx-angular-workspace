import 'package:flutter/foundation.dart';

const _webUrlFromEnvironment = String.fromEnvironment('WEB_URL');

/// Port of the loyalty card site (`apps/loyalty-card`, `nx serve loyalty-card`).
const loyaltyCardPort = 4300;

/// Base URL of the loyalty card site encoded in the QR code:
/// `--dart-define=WEB_URL=...` when given, otherwise the host machine as seen
/// from the Android emulator (10.0.2.2) or the iOS simulator.
String defaultWebUrl({bool? isAndroid}) {
  if (_webUrlFromEnvironment.isNotEmpty) return _webUrlFromEnvironment;
  final android = isAndroid ?? defaultTargetPlatform == TargetPlatform.android;
  return android
      ? 'http://10.0.2.2:$loyaltyCardPort'
      : 'http://localhost:$loyaltyCardPort';
}

/// URL the customer opens by scanning the QR code of [code].
String scanUrl(String webUrl, String code) {
  final base = webUrl.endsWith('/')
      ? webUrl.substring(0, webUrl.length - 1)
      : webUrl;
  return '$base/scan/$code';
}

/// « 1 coche », « 3 coches ».
String stampsLabel(int stamps) => '$stamps ${stamps > 1 ? 'coches' : 'coche'}';
