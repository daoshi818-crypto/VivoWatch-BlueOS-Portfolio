import 'dart:async';
import 'package:flutter/services.dart';
import '../models/watchface_config.dart';

class RpcStatusSnapshot {
  final int? waterMl;
  final bool? watchConnected;
  final bool watchFaceRecentlyResponded;
  final bool notificationPermission;
  final bool calendarPermission;
  final bool dietBridgeConnected;
  final String lastSyncText;

  const RpcStatusSnapshot({
    this.waterMl,
    this.watchConnected,
    this.watchFaceRecentlyResponded = false,
    this.notificationPermission = false,
    this.calendarPermission = false,
    this.dietBridgeConnected = false,
    this.lastSyncText = '正在连接 vivo 健康',
  });
}

class LiveActivityPayload {
  final String id;
  final String tag;
  final String title;
  final String subtitle;
  final String badge;
  final String accentHex;
  final int ttlMinutes;

  const LiveActivityPayload({
    required this.id,
    required this.tag,
    required this.title,
    required this.subtitle,
    required this.badge,
    this.accentHex = '#FF9F0A',
    this.ttlMinutes = 30,
  });

  Map<String, dynamic> toMap() {
    final now = DateTime.now().millisecondsSinceEpoch;
    return {
      'active': true,
      'id': id,
      'tag': tag,
      'title': title,
      'subtitle': subtitle,
      'badge': badge,
      'accent': accentHex,
      'expiresAt': now + ttlMinutes * 60 * 1000,
    };
  }
}

/// 与 Android 原生 Kotlin 端通信的统一 MethodChannel 契约网关
/// Channel: com.daoshi.watchfacestudio/rpc
class WatchRpcGateway {
  WatchRpcGateway._();
  static final WatchRpcGateway instance = WatchRpcGateway._();

  static const MethodChannel _channel =
      MethodChannel('com.daoshi.watchfacestudio/rpc');

  final StreamController<String> _events = StreamController<String>.broadcast();
  final _liveReceipts = <String, Completer<bool>>{};
  Stream<String> get events => _events.stream;

  void attachInboundHandler({
    void Function(int waterMl)? onWaterUpdated,
    void Function(String status)? onStatusChanged,
  }) {
    _channel.setMethodCallHandler((call) async {
      switch (call.method) {
        case 'onWaterUpdated':
          final ml = (call.arguments as Map?)?['waterMl'] as int?;
          if (ml != null) onWaterUpdated?.call(ml);
          break;
        case 'onWatchSyncStatus':
          final s = (call.arguments as Map?)?['status']?.toString() ?? '';
          onStatusChanged?.call(s);
          break;
        case 'onLiveActivityAck':
          final args = call.arguments;
          if (args is Map && args['displayed'] is bool) {
            final receipt = _liveReceipts[args['id']];
            if (receipt != null && !receipt.isCompleted) {
              receipt.complete(args['displayed'] as bool);
            }
          }
          break;
      }
      _events.add(call.method);
    });
  }

  Future<RpcStatusSnapshot> getStatus() async {
    try {
      final res = await _channel.invokeMapMethod<String, dynamic>('getStatus');
      if (res != null) {
        return RpcStatusSnapshot(
          waterMl: res['waterMl'] as int?,
          watchConnected: res['watchConnected'] as bool?,
          watchFaceRecentlyResponded: res['watchFaceRecentlyResponded'] == true,
          notificationPermission: res['notificationPermission'] == true,
          calendarPermission: res['calendarPermission'] == true,
          dietBridgeConnected: res['dietBridgeConnected'] == true,
          lastSyncText: res['lastSyncText']?.toString() ?? '已就绪',
        );
      }
    } on MissingPluginException {
      return const RpcStatusSnapshot(
        lastSyncText: 'UI 预览模式（原生后端待 Codex 接入）',
      );
    } catch (e) {
      return RpcStatusSnapshot(lastSyncText: '状态读取异常: $e');
    }
    return const RpcStatusSnapshot();
  }

  Future<String> pushWatchfaceConfig(WatchfaceConfig cfg) async {
    try {
      final ok = await _channel.invokeMethod<bool>(
        'pushWatchfaceConfig',
        cfg.toWatchfacePayload(),
      );
      return ok == true ? '已交给 vivo 健康，等待表盘确认' : '配置已在手机保存，未确认送达表盘';
    } on MissingPluginException {
      return '配置已本地保存（等待 Codex 接入原生 WatchRpcManager）';
    } catch (e) {
      return '推送失败: $e';
    }
  }

  Future<String> pushLiveActivity(LiveActivityPayload payload) async {
    if (_liveReceipts.containsKey(payload.id)) return '正在等待这条活动的表盘回执';
    final receipt = Completer<bool>();
    _liveReceipts[payload.id] = receipt;
    try {
      final ok = await _channel.invokeMethod<bool>(
          'pushLiveActivity', payload.toMap());
      if (ok != true && !receipt.isCompleted) return '未交付至 vivo 健康';
      final shown = await receipt.future.timeout(const Duration(seconds: 8));
      return shown ? '表盘已确认展示实时活动' : '表盘已收到，当前布局或屏幕状态未展示中卡';
    } on TimeoutException {
      return '已发送，未收到表盘展示回执';
    } on MissingPluginException {
      return '仅本地预览，未发送到手表';
    } catch (e) {
      return '发送异常: $e';
    } finally {
      _liveReceipts.remove(payload.id);
    }
  }

  Future<String> clearLiveActivity() async {
    try {
      final ok = await _channel.invokeMethod<bool>('clearLiveActivity');
      if (ok != true) return '已在手机撤回，等待手表同步';
      return '已交给 vivo 健康，未确认表盘撤回';
    } on MissingPluginException {
      return '预览态已撤回即时活动';
    } catch (e) {
      return '撤回失败: $e';
    }
  }

  Future<String> pushCardData({
    required int waterMl,
    required String calendarTitle,
    required String calendarTime,
    required List<String> todoItems,
  }) async {
    try {
      final ok = await _channel.invokeMethod<bool>('pushCardData', {
        'waterMl': waterMl,
        'calendarTitle': calendarTitle,
        'calendarTime': calendarTime,
        'todoItems': todoItems,
      });
      return ok == true ? '已交给 vivo 健康，未确认表盘收到' : '已在手机保存，等待手表同步';
    } on MissingPluginException {
      return '卡片预览数据已更新';
    } catch (e) {
      return '同步异常: $e';
    }
  }

  Future<void> openNotificationListenerSettings() async {
    try {
      await _channel.invokeMethod<void>('openNotificationListenerSettings');
    } catch (_) {}
  }

  Future<void> requestCalendarAndNotificationPermissions() async {
    try {
      await _channel.invokeMethod<void>('requestRuntimePermissions');
    } catch (_) {}
  }

  Future<void> triggerDietCrossAppSync() async {
    try {
      await _channel.invokeMethod<void>('triggerDietCrossAppSync');
    } catch (_) {}
  }
}
