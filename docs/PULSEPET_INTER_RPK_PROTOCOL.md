# PulsePet 纯手表双 RPK 方案 — Codex 传感器与联动优化交接文档

> **项目架构**：纯手表双 RPK（**无需手机端 App，零蓝牙配置**），全部位于 `e:\watdch\VivoWatch_InWave_Grow_Suite\`：
> 1. **手表端表盘 RPK**：`watchface-pulse-pet/`（包名 `com.vivo.wf.watch712609201`）
> 2. **手表端独立 App RPK**：`watchapp-pulse-pet/`（包名 `com.pulsepet.watchapp`）

---

## 1. 两个 RPK 之间的纯手表联动协议

手表端 App（[store.js](file:///e:/watdch/VivoWatch_InWave_Grow_Suite/watchapp-pulse-pet/src/common/store.js)）修改主题、表盘模式、灵敏度或完成一次 HRV 测量后，通过两条 BlueOS 原生通道同步给表盘（[index.ux](file:///e:/watdch/VivoWatch_InWave_Grow_Suite/watchface-pulse-pet/src/watchface/index.ux)）：

1. **事件广播**：`event.publish({ eventName: 'pulsepet.event.STATE_UPDATE', options: { params: state, permissions: ['all'] } })`
2. **全局共享存储**：`storage.set({ key: 'pulsepet.SHARED_STATE_V1', value: JSON.stringify(state), global: true })`

共享状态数据结构：
```json
{
  "activeTheme": "cocoa",
  "appStyle": "inwave_app",
  "faceMode": "inwave_face",
  "sensitivity": "standard",
  "hrvMs": 48,
  "bpm": 66,
  "measuredAt": "13:40",
  "history": [62, 54, 46, 35, 48, 39, 56]
}
```

---

## 2. 交接给 Codex 的可选原生后端强化项（纯手表端）

目前双 RPK 已可独立安装运行，若希望进一步提升手表端压力/HRV 真实精度，Codex 可重点优化以下 3 处 BlueOS 原生能力：

1. **接入 WATCH GT 固件原生压力 / HRV 数据类型**：
   - 在 `watchapp-pulse-pet/src/pages/measure/index.ux` 与 `watchface-pulse-pet/src/watchface/index.ux` 中探测 `health.DATA_TYPES` 是否开放 `STRESS`、`HRV`、`HEART_RATE_VARIABILITY` 或系统全局存储键（类似天气 `weather.WEATHER_INFO_G`）；若开放则优先读取真实值，否则保持当前静息心率波动估算兜底。
2. **读取手表真实每日活动三环进度**：
   - 在 `watchface-pulse-pet/src/watchface/index.ux` 接入 `@blueos.health.health` 步数 / 活动千卡 / 锻炼时长 / 站立小时，替换当前默认的 `_movePct / _exPct / _standPct` 静态演示值。
3. **验证跨包共享存储权限**：
   - 在实机 WATCH GT 上验证 `com.pulsepet.watchapp` → `com.vivo.wf.watch712609201` 的 `event.publish` 与 `storage({ global: true })` 实时同步延迟，必要时增加 `onShow()` 主动重读与容错日志。
