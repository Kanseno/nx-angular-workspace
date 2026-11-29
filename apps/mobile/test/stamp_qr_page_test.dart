import 'package:api_client/api.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:material_ui/material_ui.dart';
import 'package:mobile/stamp_qr_page.dart';
import 'package:qr_flutter/qr_flutter.dart';

import 'fake_api.dart';

const _interval = Duration(seconds: 2);

/// Pumps a home screen that opens the QR page; returns the poll request log.
Future<List<http.Request>> _pump(
  WidgetTester tester,
  String Function() status,
) async {
  final requests = <http.Request>[];
  final api = StampCodesApi(
    fakeClient((request) async {
      requests.add(request);
      return jsonResponse(stampCodeJson(status: status()));
    }),
  );
  final code = StampCodeDto.fromJson(stampCodeJson())!;
  await tester.pumpWidget(
    MaterialApp(
      home: Builder(
        builder: (context) => Scaffold(
          body: TextButton(
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute<void>(
                builder: (_) => StampQrPage(
                  api: api,
                  code: code,
                  webUrl: 'http://web.test/',
                  pollInterval: _interval,
                ),
              ),
            ),
            child: const Text('open'),
          ),
        ),
      ),
    ),
  );
  await tester.tap(find.text('open'));
  await tester.pumpAndSettle();
  return requests;
}

Future<void> _wait(WidgetTester tester, Duration duration) async {
  await tester.pump(duration);
  await tester.pump();
}

void main() {
  testWidgets('encodes the scan URL of the code', (tester) async {
    await _pump(tester, () => 'pending');

    expect(
      find.byKey(const ValueKey('http://web.test/scan/$testCode')),
      findsOneWidget,
    );
    expect(find.text('2 coches'), findsOneWidget);
    expect(find.bySemanticsLabel('QR code pour 2 coches'), findsOneWidget);

    await tester.pageBack();
    await tester.pumpAndSettle();
  });

  testWidgets('shows « Scanné ✓ » once redeemed, then stops polling', (
    tester,
  ) async {
    var status = 'pending';
    final requests = await _pump(tester, () => status);

    await _wait(tester, _interval);
    expect(requests, hasLength(1));
    status = 'redeemed';
    await _wait(tester, _interval);

    expect(find.text('Scanné ✓'), findsOneWidget);
    expect(find.text('Nouveau QR'), findsOneWidget);
    expect(find.byType(QrImageView), findsNothing);

    await _wait(tester, _interval * 2);
    expect(requests, hasLength(2));

    await tester.tap(find.text('Nouveau QR'));
    await tester.pumpAndSettle();
    expect(find.byType(StampQrPage), findsNothing);
  });

  testWidgets('shows « QR expiré » when the code expires', (tester) async {
    final requests = await _pump(tester, () => 'expired');

    await _wait(tester, _interval);

    expect(find.text('QR expiré'), findsOneWidget);
    expect(find.text('Nouveau QR'), findsOneWidget);
    await _wait(tester, _interval * 2);
    expect(requests, hasLength(1));
  });

  testWidgets('stops polling when the screen is left', (tester) async {
    final requests = await _pump(tester, () => 'pending');

    await tester.pageBack();
    await tester.pumpAndSettle();
    await _wait(tester, _interval * 3);

    expect(requests, isEmpty);
  });
}
