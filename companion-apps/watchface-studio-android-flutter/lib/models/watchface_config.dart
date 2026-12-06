import 'dart:convert';
import 'package:flutter/material.dart';

enum StudioDisplayMode {
  clockRings,
  clockCardRings,
}

class RulerMetricMeta {
  final String id;
  final String title;
  final String label;
  final String sampleStatus;
  final double sampleRatio;

  const RulerMetricMeta({
    required this.id,
    required this.title,
    required this.label,
    required this.sampleStatus,
    required this.sampleRatio,
  });
}

class StudioPalette {
  final String id;
  final String name;
  final Color accent;
  final Color secondary;
  final Color muted;
  final bool supportsMulti;

  const StudioPalette({
    required this.id,
    required this.name,
    required this.accent,
    required this.secondary,
    required this.muted,
    required this.supportsMulti,
  });
}

class StudioPreset {
  final String id;
  final String name;
  final String subtitle;
  final String layout;
  final String bezel;
  final String themeId;
  final String colorMode;
  final String cardSurface;
  final String nightMode;
  final List<String> middleCards;
  final List<String> rings;

  const StudioPreset({
    required this.id,
    required this.name,
    required this.subtitle,
    required this.layout,
    required this.bezel,
    required this.themeId,
    required this.colorMode,
    required this.cardSurface,
    required this.nightMode,
    required this.middleCards,
    required this.rings,
  });

  StudioDisplayMode get displayMode => layout == 'ultra_tall'
      ? StudioDisplayMode.clockRings
      : StudioDisplayMode.clockCardRings;
}

class CardMeta {
  final String id;
  final String title;
  final String subtitle;
  final Color badgeColor;
  final IconData icon;

  const CardMeta({
    required this.id,
    required this.title,
    required this.subtitle,
    required this.badgeColor,
    required this.icon,
  });
}

class RingMeta {
  final String id;
  final String name;
  final Color color;
  final IconData icon;

  const RingMeta({
    required this.id,
    required this.name,
    required this.color,
    required this.icon,
  });
}

class StudioPalettes {
  static const List<StudioPalette> all = [
    StudioPalette(
      id: 'white',
      name: 'Ultra 国际橙',
      accent: Color(0xFFFF6B1A),
      secondary: Color(0xFFC7C7CC),
      muted: Color(0xFF8E8E93),
      supportsMulti: true,
    ),
    StudioPalette(
      id: 'glass',
      name: '液态冰蓝',
      accent: Color(0xFF64D2FF),
      secondary: Color(0xFFD8ECFF),
      muted: Color(0xFF94A8C4),
      supportsMulti: true,
    ),
    StudioPalette(
      id: 'sand',
      name: '香槟沙金',
      accent: Color(0xFFDFC092),
      secondary: Color(0xFFC4B197),
      muted: Color(0xFF8A7B68),
      supportsMulti: false,
    ),
    StudioPalette(
      id: 'orange',
      name: '纯国际橙',
      accent: Color(0xFFFF6B1A),
      secondary: Color(0xFFC97B57),
      muted: Color(0xFF8C5840),
      supportsMulti: false,
    ),
    StudioPalette(
      id: 'red',
      name: '夜视战术红',
      accent: Color(0xFFFF3B30),
      secondary: Color(0xFFB83028),
      muted: Color(0xFF7D2420),
      supportsMulti: false,
    ),
    StudioPalette(
      id: 'starlight',
      name: '星光钛银',
      accent: Color(0xFFE2DDD2),
      secondary: Color(0xFFABA69C),
      muted: Color(0xFF78746C),
      supportsMulti: false,
    ),
    StudioPalette(
      id: 'volt',
      name: 'Nike 电光绿',
      accent: Color(0xFFCCFF00),
      secondary: Color(0xFFC4D19B),
      muted: Color(0xFF7E8A5C),
      supportsMulti: true,
    ),
  ];

  static StudioPalette byId(String id) {
    return all.firstWhere((e) => e.id == id, orElse: () => all.first);
  }
}

class StudioPresets {
  static const List<StudioPreset> all = [
    // 模式一：时钟 + 三环（4 款精选预设 · 无中间组件）
    StudioPreset(
      id: 'ultra_tall',
      name: 'Ultra 国际橙巨字',
      subtitle: 'V2-A 76格橙尺 + 166px 瘦高时钟 + 底部三环',
      layout: 'ultra_tall',
      bezel: 'v2a',
      themeId: 'white',
      colorMode: 'multi',
      cardSurface: 'glass',
      nightMode: 'auto',
      middleCards: [],
      rings: ['weather', 'heart', 'battery'],
    ),
    StudioPreset(
      id: 'ultra_tall_v2b',
      name: '金属钛胶囊巨字',
      subtitle: 'V2-B 金属钛尺胶囊游标 + 166px 巨字 + 三环',
      layout: 'ultra_tall',
      bezel: 'v2b',
      themeId: 'white',
      colorMode: 'multi',
      cardSurface: 'glass',
      nightMode: 'auto',
      middleCards: [],
      rings: ['weather', 'activity', 'battery'],
    ),
    StudioPreset(
      id: 'ultra_tall_sand',
      name: '香槟跑道巨字',
      subtitle: '120格方形跑道微粒 + 香槟沙金巨字 + 三环',
      layout: 'ultra_tall',
      bezel: 'seconds',
      themeId: 'sand',
      colorMode: 'mono',
      cardSurface: 'glass',
      nightMode: 'off',
      middleCards: [],
      rings: ['battery', 'calories', 'heart'],
    ),
    StudioPreset(
      id: 'night_red',
      name: '夜视战术红巨字',
      subtitle: '暗光红光护眼巨字表盘 (V2-A + 三环)',
      layout: 'ultra_tall',
      bezel: 'v2a',
      themeId: 'red',
      colorMode: 'mono',
      cardSurface: 'glass',
      nightMode: 'on',
      middleCards: [],
      rings: ['weather', 'heart', 'battery'],
    ),

    // 模式二：时钟 + 组件 + 三环（8 款精选预设 · 支持 16 款中间组件）
    StudioPreset(
      id: 'ultra_orange',
      name: 'Ultra 国际橙',
      subtitle: 'V2-A 76格橙尺 + 玻璃中卡 + 多彩三环',
      layout: 'modular_card',
      bezel: 'v2a',
      themeId: 'white',
      colorMode: 'multi',
      cardSurface: 'glass',
      nightMode: 'auto',
      middleCards: ['diet', 'weather_5h', 'sun_arc', 'hr_chart', 'quote'],
      rings: ['weather', 'battery', 'heart'],
    ),
    StudioPreset(
      id: 'liquid_glass',
      name: '液态玻璃扫秒',
      subtitle: '流光夜蓝 + 120格扫秒 + 5小时天气',
      layout: 'liquid_glass',
      bezel: 'seconds',
      themeId: 'glass',
      colorMode: 'multi',
      cardSurface: 'glass',
      nightMode: 'auto',
      middleCards: ['weather_5h', 'diet', 'sun_arc', 'hr_chart', 'quote'],
      rings: ['weather', 'battery', 'heart'],
    ),
    StudioPreset(
      id: 'ultra_titanium',
      name: '金属钛胶囊',
      subtitle: 'V2-B 金属钛尺 + 发光胶囊游标 + 玻璃中卡',
      layout: 'modular_card',
      bezel: 'v2b',
      themeId: 'white',
      colorMode: 'multi',
      cardSurface: 'glass',
      nightMode: 'auto',
      middleCards: ['hr_chart', 'diet', 'activity_3'],
      rings: ['weather', 'battery', 'heart'],
    ),
    StudioPreset(
      id: 'sand_glass',
      name: '香槟气泡',
      subtitle: '120格方形跑道微粒 + 透明烟熏气泡',
      layout: 'modular_card',
      bezel: 'seconds',
      themeId: 'sand',
      colorMode: 'mono',
      cardSurface: 'glass',
      nightMode: 'off',
      middleCards: ['quote', 'diet', 'lunar', 'calendar'],
      rings: ['battery', 'calories', 'heart'],
    ),
    StudioPreset(
      id: 'nike_volt',
      name: 'Nike 电光绿',
      subtitle: '斜体时间 + 120格跑道秒轨 + 活力三环',
      layout: 'modular_card',
      bezel: 'seconds',
      themeId: 'volt',
      colorMode: 'multi',
      cardSurface: 'glass',
      nightMode: 'off',
      middleCards: ['activity_3', 'diet_net', 'hr_chart'],
      rings: ['activity', 'battery', 'heart'],
    ),
    StudioPreset(
      id: 'infograph',
      name: '图文大日期',
      subtitle: '左上角非对称大日期 + 太阳弧与图形微件',
      layout: 'infograph',
      bezel: 'none',
      themeId: 'white',
      colorMode: 'multi',
      cardSurface: 'glass',
      nightMode: 'auto',
      middleCards: ['sun_arc', 'weather_5h', 'diet'],
      rings: ['activity', 'aqi', 'battery'],
    ),
    StudioPreset(
      id: 'solar_dusk',
      name: 'Solar 暮色',
      subtitle: '暮色大气流光渐变 + 月相盈亏盘',
      layout: 'solar',
      bezel: 'none',
      themeId: 'white',
      colorMode: 'multi',
      cardSurface: 'glass',
      nightMode: 'off',
      middleCards: ['diet', 'sun_arc', 'lunar'],
      rings: ['weather', 'moon', 'diet'],
    ),
    StudioPreset(
      id: 'wayfinder',
      name: 'Wayfinder 罗盘',
      subtitle: '72格方形户外罗盘表圈 + 5小时天气',
      layout: 'modular_card',
      bezel: 'compass',
      themeId: 'white',
      colorMode: 'multi',
      cardSurface: 'glass',
      nightMode: 'auto',
      middleCards: ['weather_5h', 'sun_arc', 'world_clock'],
      rings: ['weather', 'aqi', 'battery'],
    ),
  ];

  static List<StudioPreset> forMode(StudioDisplayMode mode) =>
      all.where((p) => p.displayMode == mode).toList();
}

class StudioCatalog {
  static const List<CardMeta> cards = [
    CardMeta(id: 'diet', title: '今日饮食进度', subtitle: '摄入 / 目标 + 碳蛋脂比例', badgeColor: Color(0xFFFF6B1A), icon: Icons.restaurant),
    CardMeta(id: 'diet_net', title: '能量净缺口', subtitle: '饮食摄入与手表活动消耗联动', badgeColor: Color(0xFF30D158), icon: Icons.balance),
    CardMeta(id: 'hr_chart', title: '心率曲线', subtitle: '全天走势折线 + 区间极值', badgeColor: Color(0xFFFF375F), icon: Icons.monitor_heart),
    CardMeta(id: 'activity_3', title: '活力三环条', subtitle: '活动 / 锻炼 / 站立横向气泡条', badgeColor: Color(0xFFFF2D55), icon: Icons.directions_run),
    CardMeta(id: 'water', title: '快捷饮水', subtitle: '手表端可直接点击 -250 / +250ml', badgeColor: Color(0xFF32ADE6), icon: Icons.water_drop),
    CardMeta(id: 'weather_5h', title: '5 小时天气', subtitle: '逐小时温感柱状走势', badgeColor: Color(0xFFFFD60A), icon: Icons.wb_sunny),
    CardMeta(id: 'sun_arc', title: '太阳日出日落', subtitle: '黄昏轨迹弧线与当前日照位置', badgeColor: Color(0xFFFF9F0A), icon: Icons.wb_twilight),
    CardMeta(id: 'calendar', title: '日程提醒', subtitle: '下一场会议与临近 15 分钟强接管', badgeColor: Color(0xFFFF3B30), icon: Icons.event_note),
    CardMeta(id: 'todo', title: '待办打卡', subtitle: '手机同步今日高频两项清单', badgeColor: Color(0xFF5E5CE6), icon: Icons.check_circle_outline),
    CardMeta(id: 'countdown', title: '目标倒计时', subtitle: '考试 / 旅行 / 纪念日剩余天数', badgeColor: Color(0xFFBF5AF2), icon: Icons.hourglass_bottom),
    CardMeta(id: 'pomodoro', title: '手表番茄钟', subtitle: '25 分钟心流独立本地计时', badgeColor: Color(0xFFFF453A), icon: Icons.timer),
    CardMeta(id: 'market', title: '行情小趋势', subtitle: '自选股 / 指数微型折线与涨跌幅', badgeColor: Color(0xFF30D158), icon: Icons.show_chart),
    CardMeta(id: 'world_clock', title: '世界三城时钟', subtitle: 'LON / NYC / TYO 等跨时区同屏', badgeColor: Color(0xFF64D2FF), icon: Icons.public),
    CardMeta(id: 'live', title: '即时活动槽位', subtitle: '外卖 / 打车 / 快递置顶自动上岛', badgeColor: Color(0xFFFF9F0A), icon: Icons.notifications_active),
    CardMeta(id: 'quote', title: '个人座右铭', subtitle: '自定义情绪文字或目标签名', badgeColor: Color(0xFFE2DDD2), icon: Icons.format_quote),
    CardMeta(id: 'lunar', title: '黄历与节气', subtitle: '阴历日期 + 距下一节气天数', badgeColor: Color(0xFFDFC092), icon: Icons.auto_awesome),
  ];

  static const List<RingMeta> rings = [
    RingMeta(id: 'weather', name: '热力气温', color: Color(0xFFFFD60A), icon: Icons.thermostat),
    RingMeta(id: 'battery', name: '手表电量', color: Color(0xFF32ADE6), icon: Icons.battery_charging_full),
    RingMeta(id: 'heart', name: '实时心率', color: Color(0xFFFF375F), icon: Icons.favorite),
    RingMeta(id: 'activity', name: '三环活力', color: Color(0xFFFF2D55), icon: Icons.track_changes),
    RingMeta(id: 'aqi', name: '空气质量', color: Color(0xFF30D158), icon: Icons.air),
    RingMeta(id: 'calendar', name: '今日日期', color: Color(0xFFFF3B30), icon: Icons.calendar_today),
    RingMeta(id: 'moon', name: '月相盈亏', color: Color(0xFFE5E5EA), icon: Icons.nightlight_round),
    RingMeta(id: 'diet', name: '饮食余量', color: Color(0xFFFF6B1A), icon: Icons.local_fire_department),
    RingMeta(id: 'steps', name: '今日步数', color: Color(0xFF30D158), icon: Icons.directions_walk),
    RingMeta(id: 'calories', name: '活动千卡', color: Color(0xFFFF2D55), icon: Icons.bolt),
    RingMeta(id: 'exercise', name: '锻炼分钟', color: Color(0xFFA4FA38), icon: Icons.fitness_center),
    RingMeta(id: 'stand', name: '站立小时', color: Color(0xFF00F5EA), icon: Icons.accessibility_new),
    RingMeta(id: 'uv', name: '紫外指数', color: Color(0xFFFF9F0A), icon: Icons.wb_sunny),
  ];

  static const Map<String, String> modularStyleNames = {
    'modular_card': '经典纯黑',
    'liquid_glass': '液态玻璃',
    'infograph': '图文大日期',
    'solar': '暮色渐变',
  };

  static const Map<String, String> bezelNames = {
    'v2a': 'V2-A · 76格橙尺',
    'v2b': 'V2-B · 金属钛尺',
    'seconds': '120格扫秒跑道',
    'compass': '户外罗盘表圈',
    'none': '无外圈极简',
  };

  static const List<RulerMetricMeta> rulerMetricList = [
    RulerMetricMeta(id: 'aqi', title: '空气', label: '空气 AQI', sampleStatus: '良', sampleRatio: 0.62),
    RulerMetricMeta(id: 'uv', title: '紫外', label: '紫外 / 日照', sampleStatus: '适中', sampleRatio: 0.44),
    RulerMetricMeta(id: 'heart', title: '心率', label: '心率区间', sampleStatus: '61', sampleRatio: 0.38),
    RulerMetricMeta(id: 'calories', title: '千卡', label: '活动千卡', sampleStatus: '286', sampleRatio: 0.64),
    RulerMetricMeta(id: 'steps', title: '步数', label: '步数进度', sampleStatus: '7.8k', sampleRatio: 0.86),
    RulerMetricMeta(id: 'stand', title: '站立', label: '站立小时', sampleStatus: '8h', sampleRatio: 0.67),
    RulerMetricMeta(id: 'battery', title: '电量', label: '手表电量', sampleStatus: '93%', sampleRatio: 0.93),
  ];

  static final Map<String, String> rulerMetrics = {
    for (final m in rulerMetricList) m.id: m.label,
  };

  static RulerMetricMeta rulerMetaById(String id) =>
      rulerMetricList.firstWhere((m) => m.id == id, orElse: () => rulerMetricList.first);

  static CardMeta cardById(String id) =>
      cards.firstWhere((c) => c.id == id, orElse: () => cards.first);

  static RingMeta ringById(String id) =>
      rings.firstWhere((r) => r.id == id, orElse: () => rings.first);
}

class WatchfaceConfig {
  final int configVersion;
  final String presetId;
  final String layout;
  final String bezel;
  final String themeId;
  final String colorMode; // 'multi' | 'mono'
  final String cardSurface; // 'glass' | 'solid'
  final String nightMode; // 'auto' | 'on' | 'off'
  final String leftRuler;
  final String rightRuler;
  final List<String> middleCards;
  final List<String> rings;
  final String customText;
  final String customAuthor;
  final String countdownTitle;
  final String countdownDate;
  final List<String> worldClocks;
  final int waterGoalMl;
  final int caloriesGoal;
  final int stepsGoal;

  const WatchfaceConfig({
    this.configVersion = 1,
    this.presetId = 'ultra_orange',
    this.layout = 'modular_card',
    this.bezel = 'v2a',
    this.themeId = 'white',
    this.colorMode = 'multi',
    this.cardSurface = 'glass',
    this.nightMode = 'auto',
    this.leftRuler = 'aqi',
    this.rightRuler = 'uv',
    this.middleCards = const ['diet', 'weather_5h', 'sun_arc', 'hr_chart', 'quote'],
    this.rings = const ['weather', 'battery', 'heart'],
    this.customText = 'Less, but better.',
    this.customAuthor = '— Dieter Rams',
    this.countdownTitle = '距离春节假期',
    this.countdownDate = '2027-02-06',
    this.worldClocks = const ['纽约', '伦敦', '东京'],
    this.waterGoalMl = 2000,
    this.caloriesGoal = 1800,
    this.stepsGoal = 8000,
  });

  StudioPalette get palette => StudioPalettes.byId(themeId);

  StudioDisplayMode get displayMode => layout == 'ultra_tall'
      ? StudioDisplayMode.clockRings
      : StudioDisplayMode.clockCardRings;

  bool get supportsMiddleCards => displayMode == StudioDisplayMode.clockCardRings;

  bool get hasSideRulers => bezel == 'v2a' || bezel == 'v2b';

  bool get isNightForced => nightMode == 'on';

  bool get canToggleMultiColor => !isNightForced && palette.supportsMulti;

  String get effectiveColorMode => canToggleMultiColor ? colorMode : 'mono';

  Color get effectiveAccent =>
      isNightForced ? const Color(0xFFFF3B30) : palette.accent;

  WatchfaceConfig withDisplayMode(
    StudioDisplayMode mode, {
    String preferredModularLayout = 'modular_card',
  }) {
    if (mode == StudioDisplayMode.clockRings) {
      return copyWith(presetId: 'custom', layout: 'ultra_tall');
    }
    final validLayout = StudioCatalog.modularStyleNames.containsKey(preferredModularLayout)
        ? preferredModularLayout
        : 'modular_card';
    return copyWith(presetId: 'custom', layout: validLayout);
  }

  WatchfaceConfig copyWith({
    String? presetId,
    String? layout,
    String? bezel,
    String? themeId,
    String? colorMode,
    String? cardSurface,
    String? nightMode,
    String? leftRuler,
    String? rightRuler,
    List<String>? middleCards,
    List<String>? rings,
    String? customText,
    String? customAuthor,
    String? countdownTitle,
    String? countdownDate,
    List<String>? worldClocks,
    int? waterGoalMl,
    int? caloriesGoal,
    int? stepsGoal,
  }) {
    return WatchfaceConfig(
      configVersion: configVersion,
      presetId: presetId ?? this.presetId,
      layout: layout ?? this.layout,
      bezel: bezel ?? this.bezel,
      themeId: themeId ?? this.themeId,
      colorMode: colorMode ?? this.colorMode,
      cardSurface: cardSurface ?? this.cardSurface,
      nightMode: nightMode ?? this.nightMode,
      leftRuler: leftRuler ?? this.leftRuler,
      rightRuler: rightRuler ?? this.rightRuler,
      middleCards: middleCards ?? this.middleCards,
      rings: rings ?? this.rings,
      customText: customText ?? this.customText,
      customAuthor: customAuthor ?? this.customAuthor,
      countdownTitle: countdownTitle ?? this.countdownTitle,
      countdownDate: countdownDate ?? this.countdownDate,
      worldClocks: worldClocks ?? this.worldClocks,
      waterGoalMl: waterGoalMl ?? this.waterGoalMl,
      caloriesGoal: caloriesGoal ?? this.caloriesGoal,
      stepsGoal: stepsGoal ?? this.stepsGoal,
    );
  }

  WatchfaceConfig applyPreset(StudioPreset p) {
    final pal = StudioPalettes.byId(p.themeId);
    return copyWith(
      presetId: p.id,
      layout: p.layout,
      bezel: p.bezel,
      themeId: p.themeId,
      colorMode: pal.supportsMulti ? p.colorMode : 'mono',
      cardSurface: p.cardSurface,
      nightMode: p.nightMode,
      middleCards: p.displayMode == StudioDisplayMode.clockCardRings
          ? List<String>.from(p.middleCards)
          : middleCards,
      rings: List<String>.from(p.rings),
    );
  }

  Map<String, dynamic> toWatchfacePayload() {
    final accentHex =
        '#${palette.accent.toARGB32().toRadixString(16).padLeft(8, '0').substring(2).toUpperCase()}';
    return {
      'configVersion': configVersion,
      'presetId': presetId,
      'layout': layout,
      'bezel': bezel,
      'themeId': themeId,
      'colorMode': effectiveColorMode,
      'accent': accentHex,
      'cardSurface': cardSurface,
      'nightMode': nightMode,
      'leftRuler': leftRuler,
      'rightRuler': rightRuler,
      'middleCards': middleCards,
      'bottomSlot': 'rings_3',
      'rings': rings,
      'customText': customText,
      'customAuthor': customAuthor,
      'countdown': {'title': countdownTitle, 'targetDate': countdownDate},
      'worldClocks': worldClocks,
      'waterGoalMl': waterGoalMl,
      'caloriesGoal': caloriesGoal,
      'stepsGoal': stepsGoal,
      'updatedAt': DateTime.now().millisecondsSinceEpoch,
    };
  }

  String toJsonString() => jsonEncode(toWatchfacePayload());

  factory WatchfaceConfig.fromJson(Map<String, dynamic> m) {
    final cd = m['countdown'] is Map ? m['countdown'] as Map : {};
    final rawLayout = (m['layout'] as String?) ?? 'modular_card';
    final rawBezel = m['bezel'] as String?;

    // Migrate legacy 'flux' and 'wayfinder' layouts into the 2-mode system.
    String layout;
    String bezel = rawBezel ?? 'v2a';
    if (rawLayout == 'flux') {
      layout = 'ultra_tall';
    } else if (rawLayout == 'wayfinder') {
      layout = 'modular_card';
      if (rawBezel == null || rawBezel == 'none') {
        bezel = 'compass';
      }
    } else if (const {'ultra_tall', 'modular_card', 'liquid_glass', 'infograph', 'solar'}.contains(rawLayout)) {
      layout = rawLayout;
    } else {
      layout = 'modular_card';
    }

    final themeId = (m['themeId'] as String?) ?? 'white';
    final pal = StudioPalettes.byId(themeId);
    final rawColorMode = (m['colorMode'] as String?) ?? 'multi';
    final colorMode = pal.supportsMulti ? rawColorMode : 'mono';

    return WatchfaceConfig(
      configVersion: (m['configVersion'] as num?)?.toInt() ?? 1,
      presetId: (m['presetId'] as String?) ?? 'ultra_orange',
      layout: layout,
      bezel: bezel,
      themeId: themeId,
      colorMode: colorMode,
      cardSurface: (m['cardSurface'] as String?) ?? 'glass',
      nightMode: (m['nightMode'] as String?) ?? 'auto',
      leftRuler: (m['leftRuler'] as String?) ?? 'aqi',
      rightRuler: (m['rightRuler'] as String?) ?? 'uv',
      middleCards: (m['middleCards'] as List?)?.cast<String>() ??
          const ['diet', 'weather_5h', 'sun_arc', 'hr_chart', 'quote'],
      rings: (m['rings'] as List?)?.cast<String>() ??
          const ['weather', 'battery', 'heart'],
      customText: (m['customText'] as String?) ?? 'Less, but better.',
      customAuthor: (m['customAuthor'] as String?) ?? '— Dieter Rams',
      countdownTitle: (cd['title'] as String?) ?? '距离春节假期',
      countdownDate: (cd['targetDate'] as String?) ?? '2027-02-06',
      worldClocks: (m['worldClocks'] as List?)?.cast<String>() ??
          const ['纽约', '伦敦', '东京'],
      waterGoalMl: (m['waterGoalMl'] as num?)?.toInt() ?? 2000,
      caloriesGoal: (m['caloriesGoal'] as num?)?.toInt() ?? 1800,
      stepsGoal: (m['stepsGoal'] as num?)?.toInt() ?? 8000,
    );
  }
}
