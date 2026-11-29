import 'package:flutter_test/flutter_test.dart';
import 'package:mobile/web_url.dart';

void main() {
  test(
    'defaultWebUrl targets the host machine from the emulator/simulator',
    () {
      expect(defaultWebUrl(isAndroid: true), 'http://10.0.2.2:4300');
      expect(defaultWebUrl(isAndroid: false), 'http://localhost:4300');
    },
  );

  test('scanUrl joins the base URL and the code without a double slash', () {
    expect(scanUrl('http://h:4300/', 'abc'), 'http://h:4300/scan/abc');
    expect(scanUrl('http://h:4300', 'abc'), 'http://h:4300/scan/abc');
  });

  test('stampsLabel pluralizes', () {
    expect(stampsLabel(1), '1 coche');
    expect(stampsLabel(3), '3 coches');
  });
}
