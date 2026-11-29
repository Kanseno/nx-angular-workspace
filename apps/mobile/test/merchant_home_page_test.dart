import 'dart:convert';

import 'package:api_client/api.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:material_ui/material_ui.dart';
import 'package:mobile/merchant_home_page.dart';
import 'package:mobile/stamp_qr_page.dart';

import 'fake_api.dart';

const _merchant = {
  'id': 'fournil',
  'name': 'Le Fournil d’Élise',
  'template': 'artisanale',
  'active': true,
  'logoUrl': null,
  'rewardName': 'Une viennoiserie offerte',
  'stampsRequired': 10,
  'colors': {
    'background': '#f6ede1',
    'surface': '#fffaf3',
    'onSurface': '#3b2414',
    'primary': '#9a3f12',
    'onPrimary': '#ffffff',
    'stampEmpty': '#8a7563',
  },
  'createdAt': '2026-11-29T12:00:00.000Z',
  'updatedAt': '2026-11-29T12:00:00.000Z',
};

Future<List<http.Request>> _pump(
  WidgetTester tester, {
  int createStatus = 201,
  bool merchantFails = false,
}) async {
  final requests = <http.Request>[];
  final client = fakeClient((request) async {
    requests.add(request);
    if (request.url.path == '/api/merchants/fournil') {
      return merchantFails
          ? http.Response('down', 500)
          : jsonResponse(_merchant);
    }
    if (request.method == 'POST' && request.url.path == '/api/stamp-codes') {
      return createStatus == 201
          ? jsonResponse(stampCodeJson(stamps: 3), 201)
          : http.Response('boom', createStatus);
    }
    return jsonResponse(stampCodeJson(stamps: 3));
  });
  await tester.pumpWidget(
    MaterialApp(
      home: MerchantHomePage(
        stampCodes: StampCodesApi(client),
        merchants: MerchantsApi(client),
        webUrl: 'http://web.test',
      ),
    ),
  );
  await tester.pump();
  return requests;
}

IconButton _button(WidgetTester tester, String tooltip) => tester.widget(
  find.ancestor(
    of: find.byTooltip(tooltip),
    matching: find.byType(IconButton),
  ),
);

void main() {
  testWidgets('shows the merchant name', (tester) async {
    await _pump(tester);

    expect(find.text('Le Fournil d’Élise'), findsOneWidget);
  });

  testWidgets('falls back to « Le Fournil » when the merchant cannot load', (
    tester,
  ) async {
    await _pump(tester, merchantFails: true);

    expect(find.text('Le Fournil'), findsOneWidget);
  });

  testWidgets('bounds the stamp picker to 1–5', (tester) async {
    await _pump(tester);

    expect(find.text('1 coche'), findsOneWidget);
    expect(_button(tester, 'Une coche de moins').onPressed, isNull);
    for (var i = 0; i < 4; i++) {
      await tester.tap(find.byTooltip('Une coche de plus'));
      await tester.pump();
    }
    expect(find.text('5 coches'), findsOneWidget);
    expect(_button(tester, 'Une coche de plus').onPressed, isNull);
    expect(_button(tester, 'Une coche de moins').onPressed, isNotNull);
  });

  testWidgets('generates a code for the chosen stamps and shows its QR', (
    tester,
  ) async {
    final requests = await _pump(tester);
    for (var i = 0; i < 2; i++) {
      await tester.tap(find.byTooltip('Une coche de plus'));
      await tester.pump();
    }

    await tester.tap(find.text('Générer le QR code'));
    await tester.pumpAndSettle();

    final create = requests.singleWhere((r) => r.method == 'POST');
    expect(jsonDecode(create.body), {'stamps': 3});
    expect(find.byType(StampQrPage), findsOneWidget);
    expect(find.text('3 coches'), findsOneWidget);

    // Leave the QR screen so its timers stop before the test ends.
    await tester.pageBack();
    await tester.pumpAndSettle();
  });

  testWidgets('shows a SnackBar when the code cannot be generated', (
    tester,
  ) async {
    await _pump(tester, createStatus: 500);

    await tester.tap(find.text('Générer le QR code'));
    await tester.pump();
    await tester.pump();

    expect(find.text('Impossible de générer le QR code'), findsOneWidget);
    expect(find.text('Réessayer'), findsOneWidget);
    expect(find.byType(StampQrPage), findsNothing);
  });
}
