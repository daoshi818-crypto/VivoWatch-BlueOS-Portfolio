import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:watchface_studio/services/watch_rpc_gateway.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  const channel = MethodChannel('com.daoshi.watchfacestudio/rpc');
  const codec = StandardMethodCodec();
  final messenger =
      TestDefaultBinaryMessengerBinding.instance.defaultBinaryMessenger;
  final gateway = WatchRpcGateway.instance;
  const payload = LiveActivityPayload(
    id: 'test-receipt',
    tag: 'test',
    title: 'title',
    subtitle: 'subtitle',
    badge: '1m',
  );

  Future<void> sendReceipt(String id, {required bool displayed}) async {
    final handled = Completer<void>();
    await messenger.handlePlatformMessage(
      channel.name,
      codec.encodeMethodCall(MethodCall('onLiveActivityAck', {
        'id': id,
        'displayed': displayed,
      })),
      (_) => handled.complete(),
    );
    await handled.future;
  }

  setUp(gateway.attachInboundHandler);
  tearDown(() => messenger.setMockMethodCallHandler(channel, null));

  test('accepts a matching display receipt before the transport returns',
      () async {
    messenger.setMockMethodCallHandler(channel, (call) async {
      expect(call.method, 'pushLiveActivity');
      await sendReceipt('older', displayed: false);
      await sendReceipt(payload.id, displayed: true);
      return false;
    });
    expect(await gateway.pushLiveActivity(payload), '表盘已确认展示实时活动');
  });

  test('distinguishes receipt from actual display', () async {
    messenger.setMockMethodCallHandler(channel, (_) async {
      await sendReceipt(payload.id, displayed: false);
      return true;
    });
    expect(await gateway.pushLiveActivity(payload), contains('未展示'));
  });
}
