import 'package:api_client/api.dart';
import 'package:material_ui/material_ui.dart';

import 'api_status.dart';
import 'stamp_qr_page.dart';
import 'web_url.dart';

/// The demo merchant: no login yet, the app acts for « Le Fournil ».
const demoMerchantId = 'fournil';
const _fallbackMerchantName = 'Le Fournil';
const _minStamps = 1;
const _maxStamps = 5;

/// Merchant home: pick 1–5 stamps, then generate a one-time QR code.
class MerchantHomePage extends StatefulWidget {
  const MerchantHomePage({
    super.key,
    required this.stampCodes,
    required this.merchants,
    required this.webUrl,
    this.health,
  });

  final StampCodesApi stampCodes;
  final MerchantsApi merchants;
  final String webUrl;

  /// Shows the discreet API status at the bottom when given.
  final HealthApi? health;

  @override
  State<MerchantHomePage> createState() => _MerchantHomePageState();
}

class _MerchantHomePageState extends State<MerchantHomePage> {
  String _name = _fallbackMerchantName;
  int _stamps = _minStamps;
  bool _generating = false;

  @override
  void initState() {
    super.initState();
    _loadName();
  }

  Future<void> _loadName() async {
    try {
      final merchant = await widget.merchants.getActiveMerchant(demoMerchantId);
      if (mounted && merchant != null) setState(() => _name = merchant.name);
    } catch (_) {
      // Keep the fallback name: the QR codes may still work.
    }
  }

  void _setStamps(int stamps) => setState(() => _stamps = stamps);

  Future<void> _generate() async {
    setState(() => _generating = true);
    try {
      final code = await widget.stampCodes.createStampCode(
        CreateStampCodeDto(stamps: _stamps),
      );
      if (code == null) throw StateError('Empty response');
      if (!mounted) return;
      await Navigator.of(context).push(
        MaterialPageRoute<void>(
          builder: (_) => StampQrPage(
            api: widget.stampCodes,
            code: code,
            webUrl: widget.webUrl,
          ),
        ),
      );
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: const Text('Impossible de générer le QR code'),
          action: SnackBarAction(label: 'Réessayer', onPressed: _generate),
        ),
      );
    } finally {
      if (mounted) setState(() => _generating = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    final health = widget.health;
    return Scaffold(
      appBar: AppBar(title: Text(_name)),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Spacer(),
              Text(
                'Coches à ajouter',
                style: textTheme.titleMedium,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 16),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  IconButton.filledTonal(
                    iconSize: 32,
                    constraints: const BoxConstraints.tightFor(
                      width: 56,
                      height: 56,
                    ),
                    tooltip: 'Une coche de moins',
                    onPressed: _stamps > _minStamps
                        ? () => _setStamps(_stamps - 1)
                        : null,
                    icon: const Icon(Icons.remove),
                  ),
                  SizedBox(
                    width: 160,
                    child: Semantics(
                      liveRegion: true,
                      child: Text(
                        stampsLabel(_stamps),
                        style: textTheme.headlineMedium,
                        textAlign: TextAlign.center,
                      ),
                    ),
                  ),
                  IconButton.filledTonal(
                    iconSize: 32,
                    constraints: const BoxConstraints.tightFor(
                      width: 56,
                      height: 56,
                    ),
                    tooltip: 'Une coche de plus',
                    onPressed: _stamps < _maxStamps
                        ? () => _setStamps(_stamps + 1)
                        : null,
                    icon: const Icon(Icons.add),
                  ),
                ],
              ),
              const SizedBox(height: 32),
              FilledButton.icon(
                style: FilledButton.styleFrom(
                  minimumSize: const Size.fromHeight(56),
                ),
                onPressed: _generating ? null : _generate,
                icon: const Icon(Icons.qr_code_2),
                label: const Text('Générer le QR code'),
              ),
              const Spacer(),
              if (health != null)
                DefaultTextStyle.merge(
                  style: textTheme.bodySmall,
                  textAlign: TextAlign.center,
                  child: ApiStatus(api: health),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
