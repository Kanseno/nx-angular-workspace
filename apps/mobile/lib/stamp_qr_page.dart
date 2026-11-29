import 'dart:async';

import 'package:api_client/api.dart';
import 'package:material_ui/material_ui.dart';
import 'package:qr_flutter/qr_flutter.dart';

import 'web_url.dart';

/// Full-screen one-time QR code, polled until it is scanned or expires.
class StampQrPage extends StatefulWidget {
  const StampQrPage({
    super.key,
    required this.api,
    required this.code,
    required this.webUrl,
    this.pollInterval = const Duration(seconds: 2),
  });

  final StampCodesApi api;
  final StampCodeDto code;
  final String webUrl;
  final Duration pollInterval;

  @override
  State<StampQrPage> createState() => _StampQrPageState();
}

class _StampQrPageState extends State<StampQrPage> {
  late StampCodeStatus _status = widget.code.status;
  late Duration _remaining = _timeLeft();
  Timer? _poll;
  Timer? _countdown;
  bool _polling = false;

  late final String _qrData = scanUrl(widget.webUrl, widget.code.code);

  bool get _pending => _status == StampCodeStatus.pending;

  @override
  void initState() {
    super.initState();
    if (!_pending) return;
    _poll = Timer.periodic(widget.pollInterval, (_) => _refresh());
    _countdown = Timer.periodic(const Duration(seconds: 1), (_) => _tick());
  }

  @override
  void dispose() {
    _stopTimers();
    super.dispose();
  }

  Duration _timeLeft() {
    final left = widget.code.expiresAt.difference(DateTime.now());
    return left.isNegative ? Duration.zero : left;
  }

  void _stopTimers() {
    _poll?.cancel();
    _countdown?.cancel();
  }

  void _finish(StampCodeStatus status) {
    _stopTimers();
    setState(() => _status = status);
  }

  void _tick() {
    final remaining = _timeLeft();
    if (remaining == Duration.zero) {
      _finish(StampCodeStatus.expired);
    } else {
      setState(() => _remaining = remaining);
    }
  }

  Future<void> _refresh() async {
    if (_polling) return;
    _polling = true;
    try {
      final code = await widget.api.getStampCode(widget.code.code);
      if (!mounted || !_pending || code == null) return;
      if (code.status != StampCodeStatus.pending) _finish(code.status);
    } catch (_) {
      // Transient network error: the next tick tries again.
    } finally {
      _polling = false;
    }
  }

  String get _statusLabel {
    if (_status == StampCodeStatus.redeemed) return 'Scanné ✓';
    if (_status == StampCodeStatus.expired) return 'QR expiré';
    final minutes = _remaining.inMinutes.toString().padLeft(2, '0');
    final seconds = (_remaining.inSeconds % 60).toString().padLeft(2, '0');
    return 'Expire dans $minutes:$seconds';
  }

  @override
  Widget build(BuildContext context) {
    final textTheme = Theme.of(context).textTheme;
    final label = stampsLabel(widget.code.stamps.toInt());
    return Scaffold(
      appBar: AppBar(title: const Text('QR code de coches')),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                label,
                style: textTheme.headlineMedium,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 16),
              Expanded(
                child: Center(
                  child: FractionallySizedBox(
                    widthFactor: 0.7,
                    child: AspectRatio(
                      aspectRatio: 1,
                      child: _pending
                          ? Semantics(
                              label: 'QR code pour $label',
                              image: true,
                              excludeSemantics: true,
                              child: ColoredBox(
                                color: Colors.white,
                                child: QrImageView(
                                  key: ValueKey(_qrData),
                                  data: _qrData,
                                  backgroundColor: Colors.white,
                                  eyeStyle: const QrEyeStyle(
                                    eyeShape: QrEyeShape.square,
                                    color: Colors.black,
                                  ),
                                  dataModuleStyle: const QrDataModuleStyle(
                                    dataModuleShape: QrDataModuleShape.square,
                                    color: Colors.black,
                                  ),
                                ),
                              ),
                            )
                          : Icon(
                              _status == StampCodeStatus.redeemed
                                  ? Icons.check_circle
                                  : Icons.timer_off,
                              size: 120,
                              color: Theme.of(context).colorScheme.primary,
                            ),
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Semantics(
                liveRegion: true,
                child: Text(
                  _statusLabel,
                  style: textTheme.titleLarge,
                  textAlign: TextAlign.center,
                ),
              ),
              if (!_pending) ...[
                const SizedBox(height: 24),
                FilledButton(
                  style: FilledButton.styleFrom(
                    minimumSize: const Size.fromHeight(56),
                  ),
                  onPressed: () => Navigator.of(context).pop(),
                  child: const Text('Nouveau QR'),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
