# vivo自定义表盘 (`com.daoshi.watchfacestudio`) — Codex 后端开发技术规范

> GitHub 交接：后端开发和真机联调暂缓。恢复时不需要修改 vivo 开放平台。确认实际 Release APK 的签名后，只将 SHA-256 指纹同步到手表端的 PHONE_FINGERPRINT。RPC SDK 密钥由本机配置提供。

本文档为 `D:\VivoWatch_AppleModular_Suite\phone-app-studio` 的 **Android 原生 Kotlin 后端完整交接规范**。前端 Flutter UI（5 标签交互编辑器 + 1:1 实时预览 + `MethodChannel` 契约 + 预填 `AndroidManifest.xml` / `build.gradle` / `device-rpc.aar`）与手表端 BlueOS 表盘（`Apple Modular Studio` v1.0.0.1）已完成构建；请 Codex 严格按照本规范补齐 Android 原生层与跨 App 数据桥。

---

## 1. 已锁定鉴权与包名信息（严禁改动）

| 项目 | 锁定值 | 说明 |
| :--- | :--- | :--- |
| 手机端包名 (`applicationId`) | `com.daoshi.watchfacestudio` | 已写入 `android/app/build.gradle` |
| 手机端应用名称 | `vivo自定义表盘` | 已写入 `AndroidManifest.xml` `android:label` |
| vivo 开放平台 `APP-ID` | `106187436` | 已写入 `<meta-data vivo.health.rpc.appid & appid>` 与 `BuildConfig.VIVO_APP_ID` |
| vivo `RPC SDK密钥` (`ENCRY_STR`) | `<VIVO_RPC_ENCRY_STR>` | 已写入 `BuildConfig.VIVO_RPC_ENCRY_STR` |
| 手表端目标表盘包名 | `com.vivo.wf.watch712609200` | Apple Modular Studio (`BuildConfig.WATCHFACE_PACKAGE`) |
| `device-rpc.aar` | `android/app/libs/device-rpc.aar` | 版本 `1.0.0.17`，已复制到项目目录并加入 `dependencies` |

> **⚠️ 签名 SHA-256 指纹核对提醒**：
> 真机调通 `DeviceRpcManager` 前，请使用 `AppSignUtil.getSingInfo(context)`（64位小写无冒号 hex）确认实际 APK 签名与 vivo 开放平台 `106187436` 绑定指纹一致；同时如发布 Release 版手表表盘，请将该 SHA-256 填入 `watchface-apple-studio/src/watchface/studio-link.js` 的 `PHONE_FINGERPRINT`（空字符串可用于 Debug 联调阶段）。

---

## 2. 为什么之前 `diet-diary` 在后台无法同步？（根本原因与修复方案）

### 2.1 根因定位
`device-rpc.aar` 内部声明了导出服务 `com.vivo.health.device.rpc.DeviceRpcService`（Action: `com.vivo.health.device.rpc.channel`）。当手表主动请求数据（如亮屏触发 `ping` / `getAllSync`）或系统唤醒传输通道时，**`com.vivo.health` 会直接 Bind 该 Service，仅拉起 Android `Application.onCreate()`，并不会启动 `MainActivity`**。

在原 `D:\diet-diary` 工程中，`VivoWatchRpcBridge` 仅在 `MainActivity.configureFlutterEngine()` 才被实例化并调用 `DeviceRpcManager.getInstance().init(...)` 与 `registerDataReceiver(...)`。导致一旦 App 退后台或进程被冷拉起时，`MainActivity` 未创建，监听回调为空，表盘发来的所有 RPC 请求均超时或无响应。

### 2.2 `phone-app-studio` 的正确架构：`StudioApplication.onCreate()`
Codex 必须在 `com.daoshi.watchfacestudio.StudioApplication` 的 `onCreate()` 中无条件初始化单例 `WatchRpcManager.ensureInitialized(applicationContext)`，**严禁依赖 `MainActivity` 或 Flutter Engine 存活**。

```kotlin
package com.daoshi.watchfacestudio

import android.app.Application

class StudioApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        // 关键：vivo 健康通过 DeviceRpcService 冷拉起进程时，必须在此处完成 init 与 registerDataReceiver
        WatchRpcManager.ensureInitialized(applicationContext)
    }
}
```

### 2.3 给现有 `D:\diet-diary` 同步问题的附带修复建议（供 Codex 同步给 `diet-diary` 仓库）
1. 在 `D:\diet-diary\android\app\src\main\kotlin\com\opennutritracker\ont\opennutritracker\` 新增 `DietApplication : Application()`，在 `AndroidManifest.xml` 的 `<application>` 指定 `android:name=".DietApplication"`。
2. 将 `VivoWatchRpcBridge` 的 `DeviceRpcManager.init()`、`registerDataReceiver()` 及从本地 SQLite/Room（或缓存文件 `diet_snapshot_cache.json`）读取今日摄入热量/碳蛋脂的逻辑解耦出 `FlutterEngine`，放入 `DietApplication.onCreate()` 预注册；当没有 `FlutterEngine` 时直接从本地缓存 JSON 响应手表 `requestSync`。
3. 如用户已为 `vivo自定义表盘`（`com.daoshi.watchfacestudio`）配置 `diet-diary` 桥接（见第 4 节），可让两套机制共存，互不冲突：
   - 旧表盘（`712609099 / 712609100 / 712609101`）继续直连 `diet-diary`；
   - 新统一表盘（`712609200` `Apple Modular Studio`）连向 `com.daoshi.watchfacestudio`。

---

## 3. `WatchRpcManager.kt` 通信与双向 JSON 协议规范

基于已验证的 `device-rpc.aar` (`1.0.0.17`) SDK 调用方式：

### 3.1 SDK 初始化与收发模板
```kotlin
object WatchRpcManager {
    private val initialized = AtomicBoolean(false)
    private val watchdogReady = AtomicBoolean(false)

    fun ensureInitialized(context: Context) {
        if (!initialized.compareAndSet(false, true)) return
        val appCtx = context.applicationContext
        val config = HealthAppConfig.Builder() // 参照 VivoWatchRpcBridge.kt 已有调用方式
            .setAppId(BuildConfig.VIVO_APP_ID)           // "106187436"
            .setEncryStr(BuildConfig.VIVO_RPC_ENCRY_STR) // "<VIVO_RPC_ENCRY_STR>"
            .build()
        DeviceRpcManager.getInstance().init(appCtx, config)
        DeviceRpcManager.getInstance().registerDataReceiver(
            BuildConfig.WATCHFACE_PACKAGE,
            object : IDataReceiver.Stub() {
                override fun onReceiveData(pkg: String?, bytes: ByteArray?, reply: IReply?) {
                    handleInboundFromWatch(appCtx, bytes, reply)
                }
            }
        )
    }
}
```
> 注：实际类名与方法签名请直接参照 `D:\diet-diary\android\app\src\main\kotlin\com\opennutritracker\ont\opennutritracker\VivoWatchRpcBridge.kt` 中已验证可用的 `DeviceRpcManager`、`RpcClient.getInstance().callAsync`、`Util.responseData`、`AppSignUtil.getSingInfo` 实现。

### 3.2 手机 -> 手表（Outbound Payloads，目标 `com.vivo.wf.watch712609200`）

手表端 `watchface-apple-studio/src/watchface/studio-link.js` 已实现下列 6 个下行指令解析，JSON 字段必须严格匹配：

#### (1) 全量表盘样式与组件下发 (`watchfaceConfig`)
```json
{
  "type": "watchfaceConfig",
  "config": {
    "configVersion": 1,
    "presetId": "ultra_orange",
    "layout": "modular_card",
    "bezel": "v2a",
    "themeId": "white",
    "colorMode": "multi",
    "accent": "#FF6B1A",
    "cardSurface": "glass",
    "nightMode": "auto",
    "leftRuler": "aqi",
    "rightRuler": "uv",
    "middleCards": ["diet", "hr_chart", "activity_3"],
    "bottomSlot": "rings_3",
    "rings": ["weather", "heart", "battery"],
    "customText": "Stay Hungry, Stay Foolish",
    "customAuthor": "Studio",
    "countdown": { "title": "马拉松备赛", "targetDate": "2026-12-31" },
    "worldClocks": ["LON", "NYC", "TYO"],
    "waterGoalMl": 2000,
    "caloriesGoal": 1800,
    "stepsGoal": 8000,
    "updatedAt": 1796395000000
  }
}
```

#### (2) 今日饮食快照 (`dietSnapshot` / `clearDietSnapshot`)
```json
{
  "type": "dietSnapshot",
  "hasData": true,
  "dayId": "2026-12-04",
  "dayOffsetMinutes": 0,
  "consumed": 1240,
  "goal": 1800,
  "carbsG": 140,
  "carbsGoalG": 225,
  "proteinG": 95,
  "proteinGoalG": 90,
  "fatG": 42,
  "fatGoalG": 60,
  "updatedAt": 1796395000000
}
```

#### (3) 中间卡片动态数据 (`cardData`)
```json
{
  "type": "cardData",
  "waterMl": 1250,
  "waterGoalMl": 2000,
  "calendarTitle": "项目周会",
  "calendarTime": "20:30",
  "todoItems": ["晚间力量训练", "喝水 2000ml"],
  "marketTicker": "NVDA",
  "marketPrice": "142.8",
  "marketDelta": "+2.4%",
  "marketSeries": [136, 138, 137, 139, 141, 140, 142, 142.8]
}
```

#### (4) 即时活动强接管上岛 (`liveActivity` / `clearLiveActivity`)
```json
{
  "type": "liveActivity",
  "active": true,
  "id": "meituan_1796395111",
  "tag": "外卖骑手实时动态",
  "title": "美团骑手距您 320m",
  "subtitle": "预计3分钟送达 · 取餐码 482",
  "badge": "3分钟",
  "accent": "#FF9F0A",
  "expiresAt": 1796396911000
}
```
撤回通知时下发：`{"type": "clearLiveActivity"}`

---

### 3.3 手表 -> 手机（Inbound Payloads）

| Watch 发送 `type` | 携带字段 | 手机端处理动作 |
| :--- | :--- | :--- |
| `ping` | `version` | 返回 `{"ok": true}` |
| `getAllSync` | `version` | 立即按序读取本地 `SharedPreferences` + `diet-diary` 跨 App 饮食桥 + `CalendarContract` 最近日程 + 活跃 `liveActivity`，异步回推至手表 |
| `waterDelta` | `deltaMl`, `newTotalMl` | 更新本地 `waterMl` 持久化存储；若 Flutter 前台活跃则通过 `MethodChannel` 调用 `onWaterUpdated` 刷新 UI |
| `watchfaceConfigAck` | `configVersion`, `presetId`, `status` | 更新 `lastSyncText = "表盘已应用 (" + presetId + ")"`，通知 Flutter 刷新状态 |

---

## 4. `diet-diary` 跨 App 饮食数据桥接协议

为了避免手机上同时跑两个 `DeviceRpc` 频道抢带宽，**推荐方案**如下：
1. 在 `D:\diet-diary` 中暴露只读 `DietSnapshotContentProvider`：
   - `authorities = "com.opennutritracker.ont.opennutritracker.dietprovider"`
   - `exported = true`
   - 支持 `query(Uri.parse("content://com.opennutritracker.ont.opennutritracker.dietprovider/today"))` 返回单行 Cursor，列：`consumed`, `goal`, `carbsG`, `proteinG`, `fatG`, `dayId`, `updatedAt`。
   - 每次新增、修改或删除食物条目时，调用 `ContentResolver.notifyChange(todayUri, null)`，其中 `todayUri` 与查询 URI 相同。Studio 进程运行时订阅该 URI。
   - 同签名的饮食 App 可申请 `com.daoshi.watchfacestudio.permission.UPDATE_DIET` 并发送 `DIET_UPDATED` 包定向广播，用于唤醒 Studio。不同签名的饮食 App 使用 URI 变更通知。
2. 在 `phone-app-studio` 中实现 `DietBridgeClient.kt`：
   - 通过变更通知、受权限保护的广播、手表 `getAllSync` 或「立即拉取」查询今日营养数据。有效数据下发 `dietSnapshot`，确认空结果下发 `clearDietSnapshot`，读取失败时保留表盘上的既有快照。

---

## 5. 即时活动通知解析 (`LiveNotificationListenerService.kt`) 与日历联动

1. **`LiveNotificationListenerService : NotificationListenerService`**:
   - 白名单包名过滤（可配置扩展）：
     - 外卖：`com.sankuai.meituan`, `me.ele`
     - 打车：`com.sdu.didi.psnger`, `com.didapinche.booking`
     - 快递/驿站：`com.sf.activity`, `com.cainiao.wireless`
     - 铁路/航旅：`com.MobileTicket`, `ctrip.android.view`
   - 提取 `EXTRA_TITLE`、`EXTRA_TEXT`，利用正则识别关键字（如 `距离|分钟|送达|到达|取件码|车牌`），生成 `LiveActivityPayload`（`ttlMinutes = 25`）并调用 `WatchRpcManager.pushLiveActivity()`。
   - 触发 `onNotificationRemoved` 且通知被用户滑掉/订单完成时，自动调用 `WatchRpcManager.clearLiveActivity()`。

2. **`CalendarSyncHelper.kt` (`READ_CALENDAR`)**:
   - 查询 `CalendarContract.Instances` 当天接下来的事件。
   - 按下一场日程开始前 15 分钟安排 Android 非精确闹钟。闹钟触发时重新查询，在会议开始前发送 `liveActivity`。Android 的省电策略可能延迟该闹钟。
   - 在 `cardData.calendarTitle` 和 `cardData.calendarTime` 中始终带上下一场日程摘要或空态，覆盖表盘已缓存的日程。

---

## 6. Flutter `MethodChannel` 精确接口表

Channel 名称（与 `lib/services/watch_rpc_gateway.dart` 一致）：
**`com.daoshi.watchfacestudio/rpc`**

### Flutter -> Android (`onMethodCall`)
| Method | Arguments (`Map<String, Any?>`) | Return Type | 说明 |
| :--- | :--- | :--- | :--- |
| `getStatus` | `null` | `Map` | 返回 `watchConnected (bool)`, `watchAppInstalled (bool)`, `notificationPermission (bool)`, `calendarPermission (bool)`, `dietBridgeConnected (bool)`, `lastSyncText (String)` |
| `pushWatchfaceConfig` | Full config Map (`WatchfaceConfig.toWatchfacePayload()`) | `Boolean` | 保存至 `SharedPreferences` 并通过 `WatchRpcManager` 异步发送 `{"type":"watchfaceConfig","config":...}` |
| `pushLiveActivity` | `{active, id, tag, title, subtitle, badge, accent, expiresAt}` | `Boolean` | 发送至手表 `{"type":"liveActivity", ...}` |
| `clearLiveActivity` | `null` | `Boolean` | 发送 `{"type":"clearLiveActivity"}` |
| `pushCardData` | `{waterMl, calendarTitle, calendarTime, todoItems}` | `Boolean` | 持久化卡片数据并发送 `{"type":"cardData", ...}` |
| `openNotificationListenerSettings` | `null` | `Unit` | 跳转 `Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS` |
| `requestRuntimePermissions` | `null` | `Unit` | 动态申请 `POST_NOTIFICATIONS` 与 `READ_CALENDAR` |
| `triggerDietCrossAppSync` | `null` | `Unit` | 主动触发一次 `DietBridgeClient.pullAndPush()` |

### Android -> Flutter (`channel.invokeMethod`)
| Method | Arguments | 触发时机 |
| :--- | :--- | :--- |
| `onWaterUpdated` | `{"waterMl": Int}` | 手表饮水卡 `-250 / +250` 点击后同步回手机 |
| `onWatchSyncStatus` | `{"status": String}` | 连接状态变更或 `watchfaceConfigAck` 到达 |

---

## 7. 真机联调与 Codex 自检清单

1. **冷启动后台拉起测试**：
   - 将手机版 `vivo自定义表盘` 从系统最近任务中**完全划掉**；
   - 在 vivo WATCH GT 上切换至 `Apple Modular Studio` 并点击中卡同步 -> 观察 Logcat `StudioApplication` 是否被 `DeviceRpcService` 拉起并成功下发 `watchfaceConfig` + `dietSnapshot` + `cardData`。
2. **双向联动测试**：
   - 手机点击切换「香槟气泡白昼」-> 点击「应用到手表」-> 手表 1 秒内无重启丝滑刷新且持久化至 `ams_config_v1`；
   - 手表点击 `water` 卡片 `+250ml` -> 手机实时收到 `onWaterUpdated`；
   - 手机「灵动联动」页点击「一键测试上表盘」-> 手表立即接管展示橙色即时活动卡片，点击右上角 `×` 可撤回。
3. **打包签名检查**：
   - 验证 `./gradlew assembleDebug` 与 `./gradlew assembleRelease` 构建零报错；
   - 确认输出 APK 签名 SHA-256 与 vivo 开放平台 `106187436` 一致。
