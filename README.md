# Vivo WATCH GT · BlueOS 表盘与应用作品集 (Watchface & App Portfolio)

面向 **vivo WATCH GT（蓝河 BlueOS 方屏 `390×450`，`watch-square`）** 的智能穿戴生态作品集，涵盖 **5 款自研表盘**、**1 款纯手表独立健康应用** 及 **1 款 Flutter + Android Kotlin 跨端伴侣应用**，包含完整前端/原生源码、自动化切图与渲染管线、单元测试及可安装 `.rpk` 构建产物。

> **目标平台**：vivo WATCH GT（BlueOS `watch-square` `390×450`） & Android（Flutter + Kotlin）
> **开发者仓库**：[`daoshi818-crypto`](https://github.com/daoshi818-crypto) · 配套开源项目：[`diet-diary`](https://github.com/daoshi818-crypto/diet-diary)

---

## 作品总览 (Portfolio Overview)

| 类别 | 作品名称 | 包名 / ID | 最新版本 | 核心技术栈 | 亮点特性 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **旗舰可定制表盘** | **Apple Modular Studio** | `com.vivo.wf.watch712609200` | `v1.0.0.15` | BlueOS UX / JS / Canvas | 6 大版式、9 套主题、16 张交互式智能中卡、60 秒扫秒轨与夜间战术红、BlueXlink 跨端同步 |
| **萌宠健康表盘** | **PulsePet InWave & Grow** | `com.vivo.wf.watch712609201` | `v1.0.0.12` | BlueOS UX / JS / Canvas | 3 套 IP 萌宠主题（可可/汉顿/桔梗）、3 种表盘模式、压力渐变轨、可定制底部三环 |
| **纯手表独立应用** | **萌宠压力 (PulsePet WatchApp)** | `com.pulsepet.watchapp` | `v1.0.0.5` | BlueOS UX / JS / Health API | 零手机配置独立运行、HRV/心率采样估算、7 日趋势图、跨 RPK 原生事件与全局存储联动 |
| **经典独立表盘** | **Siri Modular Diet** | `com.vivo.wf.watch712609099` | `v1.0.0.8` | BlueOS UX / JS | 120 格精密标尺 + 60 格动态秒轨、香槟沙金数字、实时饮食同步卡片 |
| **经典独立表盘** | **Modular Ultra** | `com.vivo.wf.watch712609100` | `v1.0.0.3` | BlueOS UX / JS | 动态百分比弧形双标尺（空气/紫外）、15 套 Ultra 主题色、温度光谱环 |
| **经典独立表盘** | **Ultra Tall Orange** | `com.vivo.wf.watch712609101` | `v1.0.0.1` | BlueOS UX / JS | 超修长 `188px` 巨字数字、弧形双标尺、底部国际橙饮食条与三圆环 |
| **手机端伴侣应用** | **vivo自定义表盘 (Studio Companion)** | `com.daoshi.watchfacestudio` | `v1.0.8+9` | Flutter / Android Kotlin / BlueXlink | 5 标签实时可视化表盘编辑器、vivo Health RPC 通道、日历/通知/饮食跨 App 桥接 |

---

## 视觉展示 (Visual Showcase)

### 1. Apple Modular Studio & 手机端伴侣应用
支持 `modular_card` / `ultra_tall` / `flux` / `infograph` / `solar` / `wayfinder` 6 大版式、16 张可轻点轮播的智能中卡（饮食、能量缺口、心率曲线、快捷饮水、5h 天气、日出日落、日程待办、番茄钟、即时活动接管等）以及液态玻璃材质。

| 真机渲染总览 | 16 张智能中卡矩阵 | 手机端伴侣编辑器 |
| :---: | :---: | :---: |
| ![Apple Modular Studio](assets/previews/watchface_real_render_preview.png) | ![16 Smart Cards](assets/previews/studio_16cards_in_watch.png) | ![Phone Companion App](assets/previews/phone_app_ui_preview.png) |

| 默认版式 (`390×450`) | Ultra Tall 版式 (`390×450`) | 天气版式 (`390×450`) |
| :---: | :---: | :---: |
| ![Default](assets/previews/watchface_real_default_390x450.png) | ![Tall](assets/previews/watchface_real_tall_390x450.png) | ![Weather](assets/previews/watchface_real_weather_390x450.png) |

---

### 2. PulsePet InWave & Grow（纯手表双 RPK 生态）
**无需手机端 App、零蓝牙配置**的纯手表联动方案：独立手表应用 `PulsePet WatchApp` 与表盘 `PulsePet Watchface` 通过 BlueOS 原生 `event.publish` 与全局共享存储 `storage({ global: true })` 实时同步主题、表盘模式、压力/HRV 样本与 7 日历史趋势。

| 多主题表盘合集 | Cocoa 主题 | Hangyodon 主题 | Kikyo 主题 |
| :---: | :---: | :---: | :---: |
| ![PulsePet Board](assets/previews/pulse_pet_watchface_board.png) | ![Cocoa](assets/previews/pulse_pet_cocoa_390x450.png) | ![Hangyodon](assets/previews/pulse_pet_hangyodon_390x450.png) | ![Kikyo](assets/previews/pulse_pet_kikyo_390x450.png) |

| Infograph 压力版式设计 | 抬腕单次轻浮动效（低功耗局部刷新） |
| :---: | :---: |
| ![Infograph](assets/previews/pulsepet-infograph.png) | ![Wake Animation](assets/previews/pulsepet-wake.gif) |

---

### 3. 三款经典独立表盘 (Standalone Classic Watchfaces)

| Siri Modular Diet | Modular Ultra | Ultra Tall Orange |
| :---: | :---: | :---: |
| ![Siri Modular Diet](assets/previews/preview_wf1.png) | ![Modular Ultra](assets/previews/preview_wf2.png) | ![Ultra Tall Orange](assets/previews/preview_wf3.png) |

---

## 核心工程与技术亮点 (Engineering Highlights)

1. **跨端双向 RPC 通信架构 (`Flutter` ↔ `Android Kotlin` ↔ `BlueOS JS`)**
   - 手机端基于 `vivo` 健康开放通道（`device-rpc.aar` / `WatchRpcManager.kt`）实现冷启动后台初始化、会话状态管理与请求级 ACK 关联（`watchfaceConfig` / `watchfaceConfigAck` / `getAllSync` / `waterDelta`）。
   - 支持系统通知监听（`LiveNotificationListenerService` 即时活动接管）、系统日历同步（`CalendarSyncHelper`）与跨 App 饮食数据桥接（`DietBridgeClient`）。
2. **纯手表跨 RPK 原生通信协议**
   - `PulsePet WatchApp` 与 `PulsePet Watchface` 通过 `event.publish`（`pulsepet.event.STATE_UPDATE`）与全局存储（`pulsepet.SHARED_STATE_V1`）实现毫秒级配置与测量结果同步，详见 [docs/PULSEPET_INTER_RPK_PROTOCOL.md](docs/PULSEPET_INTER_RPK_PROTOCOL.md)。
3. **BlueOS 表盘渲染与低功耗生命周期优化**
   - 四象限局部 Canvas 扫秒尾迹与亮屏首帧取时同步，熄屏 / AOD / `onHide` 自动销毁定时器并清理动态帧，避免后台空转耗电。
   - 自动化 Node.js 资源生成与真机尺寸预览管线（`tools/`），确保 `390×450` 像素级还原。
4. **完善的自动化测试与包体校验**
   - 包含表盘端 Node VM 会话与渲染回归测试、Flutter Widget 测试、Android JUnit 单元测试，以及 RPK 签名与摘要校验脚本。

---

## 目录结构 (Repository Structure)

```text
VivoWatch-BlueOS-Portfolio/
├── README.md                                 # 作品集总览（本文件）
├── LICENSE                                   # MIT 开源协议
├── assets/previews/                          # 各作品真机渲染图与交互动效预览
├── watchfaces/                               # 5 款 BlueOS 表盘源码
│   ├── apple-modular-studio/                 # 旗舰可配置表盘 (712609200)
│   ├── pulse-pet-watchface/                  # 萌宠压力表盘 (712609201)
│   ├── siri-modular-diet/                    # Siri Modular Diet (712609099)
│   ├── modular-ultra/                        # Modular Ultra (712609100)
│   └── ultra-tall-orange/                    # Ultra Tall Orange (712609101)
├── watch-apps/                               # 手表端独立应用源码
│   └── pulse-pet-watchapp/                   # 萌宠压力 WatchApp (com.pulsepet.watchapp)
├── companion-apps/                           # 手机端伴侣应用源码
│   └── watchface-studio-android-flutter/     # Flutter + Android Kotlin (com.daoshi.watchfacestudio)
├── tools/                                    # 自动化切图、预览渲染与回归测试脚本
│   ├── apple-modular/
│   └── pulse-pet/
├── docs/                                     # 架构与协议技术文档
│   ├── APPLE_STUDIO_ANDROID_RPC_SPEC.md
│   └── PULSEPET_INTER_RPK_PROTOCOL.md
└── releases/                                 # 已构建的 RPKDebug 安装包
    ├── Apple_Modular_Studio_712609200_v1.0.0.15_RPKDebug.rpk
    ├── PulsePet_Watchface_712609201_v1.0.0.12_RPKDebug.rpk
    ├── PulsePet_WatchApp_v1.0.0.5_RPKDebug.rpk
    ├── Siri_Modular_Diet_712609099_v1.0.0.8_RPKDebug.rpk
    ├── Modular_Ultra_712609100_v1.0.0.3_RPKDebug.rpk
    └── Ultra_Tall_Orange_712609101_v1.0.0.1_RPKDebug.rpk
```

---

## 本地构建与测试 (Build & Test)

- **表盘端回归测试**：
  ```bash
  node --experimental-vm-modules --test tools/apple-modular/studio-link.test.mjs
  ```
- **手机端伴侣 App 测试**：
  ```bash
  cd companion-apps/watchface-studio-android-flutter
  flutter test
  cd android && ./gradlew :app:testDebugUnitTest
  ```
- **重新打包 RPK**：需安装 **BlueOS Studio**，并在各表盘/应用工程本地配置 `sign/` 签名目录后通过 BlueOS CLI 打包导出。可直接安装 `releases/` 目录下的 `*_RPKDebug.rpk` 进行体验。

> 注：本公开仓库已剔除所有本地签名密钥（`sign/`、`*.jks`、`*.pem`）、`VIVO_RPC_ENCRY_STR` 密钥属性及编译中间产物。
