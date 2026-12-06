import 'dart:async';
import 'dart:convert';
import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/watchface_config.dart';
import '../services/watch_rpc_gateway.dart';
import '../theme/apple_hig_tokens.dart';
import '../widgets/apple_components.dart';
import '../widgets/watch_preview_canvas.dart';

enum StudioSectionTab { presets, customize, link }

class StudioHomeScreen extends StatefulWidget {
  final bool initialDarkMode;
  final ValueChanged<bool>? onThemeModeChanged;
  final StudioSectionTab initialTab;

  const StudioHomeScreen({
    super.key,
    this.initialDarkMode = true,
    this.onThemeModeChanged,
    this.initialTab = StudioSectionTab.presets,
  });

  @override
  State<StudioHomeScreen> createState() => _StudioHomeScreenState();
}

class _StudioHomeScreenState extends State<StudioHomeScreen> {
  static const _prefsKey = 'ams_phone_config_v1';

  WatchfaceConfig _cfg = const WatchfaceConfig();
  RpcStatusSnapshot _rpcStatus = const RpcStatusSnapshot();
  late StudioSectionTab _currentTab;
  late bool _isDarkMode;

  String _lastModularLayout = 'modular_card';
  int _activeCardIdx = 0;
  int _waterMl = 1250;
  bool _syncing = false;
  DateTime? _applyFeedbackUntil;
  LiveActivityPayload? _livePreview;

  String? _bannerMessage;
  Timer? _bannerTimer;

  late final TextEditingController _liveTitleCtrl;
  late final TextEditingController _liveSubCtrl;

  @override
  void initState() {
    super.initState();
    _currentTab = widget.initialTab;
    _isDarkMode = widget.initialDarkMode;

    _liveTitleCtrl = TextEditingController(text: '美团骑手距您 320m · 预计3分钟送达');
    _liveSubCtrl = TextEditingController(text: '取餐码 482 · 轻点右上角关闭');

    _loadSaved();
    _refreshStatus();
    WatchRpcGateway.instance.attachInboundHandler(
      onWaterUpdated: (ml) {
        if (!mounted) return;
        setState(() => _waterMl = ml);
      },
      onStatusChanged: (status) {
        if (!mounted) return;
        _refreshStatus();
        final until = _applyFeedbackUntil;
        if (until == null || DateTime.now().isAfter(until)) return;
        if (status == '表盘已应用' ||
            status == '表盘应用失败' ||
            status.startsWith('表盘未确认') ||
            status.startsWith('配置已保存')) {
          _applyFeedbackUntil = null;
          _showTopBanner(status);
        }
      },
    );
  }

  @override
  void dispose() {
    _bannerTimer?.cancel();
    _liveTitleCtrl.dispose();
    _liveSubCtrl.dispose();
    super.dispose();
  }

  void _showTopBanner(String msg) {
    _bannerTimer?.cancel();
    setState(() => _bannerMessage = msg);
    _bannerTimer = Timer(const Duration(seconds: 3), () {
      if (mounted) setState(() => _bannerMessage = null);
    });
  }

  void _toggleThemeMode() {
    HapticFeedback.selectionClick();
    setState(() => _isDarkMode = !_isDarkMode);
    widget.onThemeModeChanged?.call(_isDarkMode);
    _showTopBanner(_isDarkMode ? '已切换至深色外观' : '已切换至浅色外观');
  }

  Future<void> _loadSaved() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_prefsKey);
    if (raw != null) {
      try {
        final decoded = jsonDecode(raw) as Map<String, dynamic>;
        final loaded = WatchfaceConfig.fromJson(decoded);
        if (!mounted) return;
        setState(() {
          _cfg = loaded;
          if (loaded.supportsMiddleCards) {
            _lastModularLayout = loaded.layout;
          }
          if (_activeCardIdx >= _cfg.middleCards.length) {
            _activeCardIdx = 0;
          }
        });
      } catch (_) {}
    }
  }

  Future<void> _updateConfig(WatchfaceConfig next) async {
    setState(() {
      _cfg = next;
      if (next.supportsMiddleCards) {
        _lastModularLayout = next.layout;
      } else {
        _livePreview = null;
      }
      if (_cfg.middleCards.isEmpty) {
        _activeCardIdx = 0;
      } else if (_activeCardIdx >= _cfg.middleCards.length) {
        _activeCardIdx = _cfg.middleCards.length - 1;
      }
    });
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_prefsKey, next.toJsonString());
  }

  Future<void> _switchDisplayMode(StudioDisplayMode mode) async {
    if (_cfg.displayMode == mode) return;
    if (mode == StudioDisplayMode.clockRings && _cfg.supportsMiddleCards) {
      _lastModularLayout = _cfg.layout;
    }
    _activeCardIdx = 0;
    await _updateConfig(
      _cfg.withDisplayMode(mode, preferredModularLayout: _lastModularLayout),
    );
  }

  Future<void> _applyPreset(StudioPreset p) async {
    _activeCardIdx = 0;
    await _updateConfig(_cfg.applyPreset(p));
    _showTopBanner('已应用「${p.name}」');
  }

  Future<void> _refreshStatus() async {
    final st = await WatchRpcGateway.instance.getStatus();
    if (mounted) {
      setState(() {
        _rpcStatus = st;
        _waterMl = st.waterMl ?? _waterMl;
      });
    }
  }

  Future<void> _pushNow() async {
    if (_syncing) return;
    setState(() => _syncing = true);
    _applyFeedbackUntil = DateTime.now().add(const Duration(seconds: 30));
    final msg = await WatchRpcGateway.instance.pushWatchfaceConfig(_cfg);
    if (!mounted) return;
    setState(() => _syncing = false);
    _refreshStatus();
    if (_applyFeedbackUntil != null) _showTopBanner(msg);
  }

  void _cycleMiddleCard() {
    if (!_cfg.supportsMiddleCards || _cfg.middleCards.isEmpty) return;
    HapticFeedback.selectionClick();
    setState(() {
      _activeCardIdx = (_activeCardIdx + 1) % _cfg.middleCards.length;
    });
  }

  String _stageHintText() {
    if (!_cfg.supportsMiddleCards) {
      return '时钟 + 三环（极简巨字）';
    }
    if (_livePreview != null) {
      return '即时活动预览中 · 可在「连接」页撤回';
    }
    final cards = _cfg.middleCards;
    if (cards.isEmpty) return '时钟 + 组件 + 三环';
    final idx = _activeCardIdx % cards.length;
    final meta = StudioCatalog.cardById(cards[idx]);
    return '轻点表盘预览中卡 · ${meta.title} (${idx + 1}/${cards.length})';
  }

  void _confirmResetDialog() {
    showCupertinoDialog<void>(
      context: context,
      builder: (ctx) => CupertinoAlertDialog(
        title: const Text('恢复默认表盘？'),
        content: const Padding(
          padding: EdgeInsets.only(top: 6),
          child: Text('将重置为「Ultra 国际橙」默认布局与组件。'),
        ),
        actions: [
          CupertinoDialogAction(
            onPressed: () => Navigator.of(ctx).pop(),
            child: const Text('取消'),
          ),
          CupertinoDialogAction(
            isDestructiveAction: true,
            onPressed: () {
              Navigator.of(ctx).pop();
              _activeCardIdx = 0;
              _livePreview = null;
              _updateConfig(const WatchfaceConfig());
              _showTopBanner('已恢复默认配置');
            },
            child: const Text('恢复默认'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final brightness = _isDarkMode ? Brightness.dark : Brightness.light;
    final inheritedFont = Theme.of(context).textTheme.bodyMedium?.fontFamily;
    final theme = AppleHigTheme.build(
      brightness,
      seed: _cfg.effectiveAccent,
      fontFamily: inheritedFont,
    );

    return AnimatedTheme(
      data: theme,
      duration: AppleHigMetrics.standardDuration,
      curve: AppleHigMetrics.smoothCurve,
      child: Builder(
        builder: (themedCtx) {
          final c = AppleHigColors.of(themedCtx);
          final accent = _cfg.effectiveAccent;
          return Scaffold(
            backgroundColor: c.groupedBackground,
            body: Stack(
              children: [
                Column(
                  children: [
                    _buildTopNavBar(themedCtx, c, accent),
                    Expanded(
                      child: ListView(
                        padding: const EdgeInsets.fromLTRB(16, 12, 16, 28),
                        children: [
                          _buildHeroWatchStage(c, accent),
                          const SizedBox(height: 16),
                          AnimatedSwitcher(
                            duration: AppleHigMetrics.standardDuration,
                            child: KeyedSubtree(
                              key: ValueKey(_currentTab),
                              child: _buildCurrentTabContent(themedCtx, c, accent),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
                Positioned(
                  top: MediaQuery.of(themedCtx).padding.top + 66,
                  left: 20,
                  right: 20,
                  child: IgnorePointer(
                    child: Center(
                      child: AnimatedSwitcher(
                        duration: AppleHigMetrics.standardDuration,
                        child: _bannerMessage == null
                            ? const SizedBox.shrink()
                            : Container(
                                key: ValueKey(_bannerMessage),
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 16,
                                  vertical: 10,
                                ),
                                decoration: BoxDecoration(
                                  color: c.isDark
                                      ? const Color(0xEE2C2C30)
                                      : const Color(0xEE1D1D1F),
                                  borderRadius: BorderRadius.circular(999),
                                ),
                                child: Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Icon(
                                      CupertinoIcons.checkmark_circle_fill,
                                      color: accent,
                                      size: 16,
                                    ),
                                    const SizedBox(width: 8),
                                    Flexible(
                                      child: Text(
                                        _bannerMessage!,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                        style: const TextStyle(
                                          color: Colors.white,
                                          fontSize: 13,
                                          fontWeight: FontWeight.w500,
                                        ),
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
            bottomNavigationBar: _buildBottomDock(c, accent),
          );
        },
      ),
    );
  }

  Widget _buildTopNavBar(
    BuildContext context,
    AppleHigColors c,
    Color accent,
  ) {
    return AppleGlassSurface(
      showBottomBorder: true,
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
          child: Row(
            children: [
              Container(
                width: 34,
                height: 34,
                decoration: BoxDecoration(
                  color: accent,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(
                  CupertinoIcons.clock_fill,
                  size: 18,
                  color: c.onAccentFill(accent),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Text(
                  'vivo自定义表盘',
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: AppleHigText.headline(c),
                ),
              ),
              PopupMenuButton<String>(
                key: const Key('nav_more_menu_btn'),
                tooltip: '更多',
                color: c.elevatedSurface,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                  side: BorderSide(color: c.separator, width: 0.75),
                ),
                onSelected: (v) {
                  if (v == 'theme') _toggleThemeMode();
                  if (v == 'reset') _confirmResetDialog();
                },
                itemBuilder: (_) => [
                  PopupMenuItem(
                    value: 'theme',
                    child: Row(
                      children: [
                        Icon(
                          _isDarkMode
                              ? CupertinoIcons.sun_max
                              : CupertinoIcons.moon,
                          size: 16,
                          color: c.label,
                        ),
                        const SizedBox(width: 10),
                        Text(
                          _isDarkMode ? '切换浅色外观' : '切换深色外观',
                          style: AppleHigText.callout(c),
                        ),
                      ],
                    ),
                  ),
                  PopupMenuItem(
                    value: 'reset',
                    child: Row(
                      children: [
                        Icon(CupertinoIcons.refresh,
                            size: 16, color: c.systemRed),
                        const SizedBox(width: 10),
                        Text(
                          '恢复默认表盘',
                          style: AppleHigText.callout(c)
                              .copyWith(color: c.systemRed),
                        ),
                      ],
                    ),
                  ),
                ],
                child: Container(
                  width: 36,
                  height: 36,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: c.fillSecondary,
                    shape: BoxShape.circle,
                  ),
                  child: Icon(CupertinoIcons.ellipsis, size: 18, color: c.label),
                ),
              ),
              const SizedBox(width: 8),
              AppleButton(
                key: const Key('nav_apply_watch_btn'),
                label: '应用到手表',
                accent: accent,
                loading: _syncing,
                compact: true,
                onPressed: _pushNow,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildHeroWatchStage(AppleHigColors c, Color accent) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 14),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        color: c.secondarySurface,
        border: Border.all(color: c.separator, width: 0.75),
      ),
      child: Column(
        children: [
          ApplePressScale(
            pressedScale: 0.985,
            onTap: _cfg.supportsMiddleCards ? _cycleMiddleCard : null,
            semanticsLabel: '轻点表盘预览中间组件',
            child: WatchPreviewCanvas(
              config: _cfg,
              activeCardIndex: _activeCardIdx,
              waterMl: _waterMl,
              livePreview: _cfg.supportsMiddleCards ? _livePreview : null,
              onTapCard: _cfg.supportsMiddleCards ? _cycleMiddleCard : null,
            ),
          ),
          const SizedBox(height: 12),
          GestureDetector(
            onTap: _cfg.supportsMiddleCards ? _cycleMiddleCard : null,
            child: Text(
              _stageHintText(),
              style: AppleHigText.caption1(c),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBottomDock(AppleHigColors c, Color accent) {
    final readableAccent = c.readableAccent(accent);
    const items = [
      (StudioSectionTab.presets, CupertinoIcons.square_grid_2x2_fill, '预设'),
      (StudioSectionTab.customize, CupertinoIcons.slider_horizontal_3, '自定义'),
      (StudioSectionTab.link, CupertinoIcons.bolt_fill, '连接'),
    ];
    return AppleGlassSurface(
      showTopBorder: true,
      child: SafeArea(
        top: false,
        child: SizedBox(
          height: 60,
          child: Row(
            children: items.map((item) {
              final selected = _currentTab == item.$1;
              return Expanded(
                child: ApplePressScale(
                  onTap: () => setState(() => _currentTab = item.$1),
                  semanticsLabel: item.$3,
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        item.$2,
                        size: 21,
                        color: selected ? readableAccent : c.secondaryLabel,
                      ),
                      const SizedBox(height: 3),
                      Text(
                        item.$3,
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight:
                              selected ? FontWeight.w700 : FontWeight.w500,
                          color: selected ? readableAccent : c.secondaryLabel,
                        ),
                      ),
                    ],
                  ),
                ),
              );
            }).toList(),
          ),
        ),
      ),
    );
  }

  Widget _buildCurrentTabContent(
    BuildContext context,
    AppleHigColors c,
    Color accent,
  ) {
    return switch (_currentTab) {
      StudioSectionTab.presets => _buildPresetsTab(c, accent),
      StudioSectionTab.customize => _buildCustomizeTab(context, c, accent),
      StudioSectionTab.link => _buildLinkTab(c, accent),
    };
  }

  // ---------------------------------------------------------------------------
  // Tab 1: 预设 (2-Mode Segment + Clean Curated Preset Grid)
  // ---------------------------------------------------------------------------
  Widget _buildPresetsTab(AppleHigColors c, Color accent) {
    final modePresets = StudioPresets.forMode(_cfg.displayMode);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        SizedBox(
          width: double.infinity,
          child: CupertinoSlidingSegmentedControl<StudioDisplayMode>(
            groupValue: _cfg.displayMode,
            thumbColor: c.isDark ? const Color(0xFF3A3A3E) : Colors.white,
            backgroundColor: c.fillSecondary,
            children: {
              StudioDisplayMode.clockCardRings: Padding(
                padding: const EdgeInsets.symmetric(vertical: 8),
                child: Text('时钟 + 组件 + 三环', style: AppleHigText.callout(c)),
              ),
              StudioDisplayMode.clockRings: Padding(
                padding: const EdgeInsets.symmetric(vertical: 8),
                child: Text('时钟 + 三环', style: AppleHigText.callout(c)),
              ),
            },
            onValueChanged: (v) {
              if (v != null) _switchDisplayMode(v);
            },
          ),
        ),
        const SizedBox(height: 16),
        GridView.builder(
          shrinkWrap: true,
          physics: const NeverScrollableScrollPhysics(),
          itemCount: modePresets.length,
          gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
            crossAxisCount: 2,
            mainAxisSpacing: 10,
            crossAxisSpacing: 10,
            childAspectRatio: 1.68,
          ),
          itemBuilder: (_, i) {
            final p = modePresets[i];
            final pal = StudioPalettes.byId(p.themeId);
            final selected = _cfg.presetId == p.id;
            return ApplePressScale(
              onTap: () => _applyPreset(p),
              semanticsLabel: p.name,
              child: AppleCard(
                padding: const EdgeInsets.all(13),
                borderColor: selected ? accent : c.separator,
                borderWidth: selected ? 1.8 : 0.75,
                color: selected
                    ? Color.alphaBlend(
                        accent.withAlpha(c.isDark ? 28 : 18),
                        c.secondarySurface,
                      )
                    : c.secondarySurface,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Row(
                      children: [
                        Container(
                          width: 12,
                          height: 12,
                          decoration: BoxDecoration(
                            color: pal.accent,
                            shape: BoxShape.circle,
                          ),
                        ),
                        const Spacer(),
                        if (selected)
                          Icon(
                            CupertinoIcons.checkmark_circle_fill,
                            color: c.readableAccent(accent),
                            size: 17,
                          ),
                      ],
                    ),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          p.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: AppleHigText.headline(c).copyWith(fontSize: 14),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          p.subtitle,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: AppleHigText.caption2(c),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            );
          },
        ),
      ],
    );
  }

  // ---------------------------------------------------------------------------
  // Tab 2: 自定义 (Clean Grouped Rows + Modal Bottom Sheets, Zero Clutter)
  // ---------------------------------------------------------------------------
  Widget _buildCustomizeTab(
    BuildContext context,
    AppleHigColors c,
    Color accent,
  ) {
    final rings =
        _cfg.rings.length >= 3 ? _cfg.rings : ['weather', 'battery', 'heart'];
    final selectedCards = _cfg.middleCards;

    final String multiColorSubtitle;
    if (_cfg.isNightForced) {
      multiColorSubtitle = '夜间红光已锁定单色';
    } else if (!_cfg.palette.supportsMulti) {
      multiColorSubtitle = '当前单色色盘「${_cfg.palette.name}」仅支持单色圆环';
    } else {
      multiColorSubtitle = '气温 / 电量 / 心率独立色彩';
    }

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // 1. 外观分组
        Padding(
          padding: const EdgeInsets.only(left: 4, bottom: 8),
          child: Text('外观', style: AppleHigText.footnote(c)),
        ),
        AppleInsetGroup(
          children: [
            if (_cfg.supportsMiddleCards)
              _pickerRow(
                c: c,
                title: '背景风格',
                value: StudioCatalog.modularStyleNames[_cfg.layout] ?? '经典纯黑',
                onTap: () => _openSingleOptionSheet(
                  context: context,
                  c: c,
                  accent: accent,
                  title: '选择背景风格',
                  options: StudioCatalog.modularStyleNames,
                  currentValue: _cfg.layout,
                  onSelected: (v) => _updateConfig(
                    _cfg.copyWith(presetId: 'custom', layout: v),
                  ),
                ),
              ),
            _pickerRow(
              c: c,
              title: '外圈刻度',
              value: StudioCatalog.bezelNames[_cfg.bezel] ?? _cfg.bezel,
              onTap: () => _openSingleOptionSheet(
                context: context,
                c: c,
                accent: accent,
                title: '选择外圈刻度',
                options: StudioCatalog.bezelNames,
                currentValue: _cfg.bezel,
                onSelected: (v) => _updateConfig(
                  _cfg.copyWith(presetId: 'custom', bezel: v),
                ),
              ),
            ),
            if (_cfg.hasSideRulers) ...[
              _pickerRow(
                c: c,
                title: '左侧刻度数据',
                value: StudioCatalog.rulerMetaById(_cfg.leftRuler).label,
                onTap: () => _openSingleOptionSheet(
                  context: context,
                  c: c,
                  accent: accent,
                  title: '左侧刻度数据',
                  options: StudioCatalog.rulerMetrics,
                  currentValue: _cfg.leftRuler,
                  onSelected: (v) => _updateConfig(
                    _cfg.copyWith(presetId: 'custom', leftRuler: v),
                  ),
                ),
              ),
              _pickerRow(
                c: c,
                title: '右侧刻度数据',
                value: StudioCatalog.rulerMetaById(_cfg.rightRuler).label,
                onTap: () => _openSingleOptionSheet(
                  context: context,
                  c: c,
                  accent: accent,
                  title: '右侧刻度数据',
                  options: StudioCatalog.rulerMetrics,
                  currentValue: _cfg.rightRuler,
                  onSelected: (v) => _updateConfig(
                    _cfg.copyWith(presetId: 'custom', rightRuler: v),
                  ),
                ),
              ),
            ],
            // 主题色盘（紧凑单行圆点）
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Text('主题色盘', style: AppleHigText.body(c)),
                      const Spacer(),
                      Text(
                        _cfg.isNightForced ? '红光锁定' : _cfg.palette.name,
                        style: AppleHigText.caption1(c),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  IgnorePointer(
                    ignoring: _cfg.isNightForced,
                    child: Opacity(
                      opacity: _cfg.isNightForced ? 0.38 : 1.0,
                      child: Wrap(
                        spacing: 10,
                        runSpacing: 8,
                        children: StudioPalettes.all.map((pal) {
                          final sel = _cfg.themeId == pal.id;
                          return GestureDetector(
                            key: Key('palette_${pal.id}'),
                            onTap: () => _updateConfig(_cfg.copyWith(
                              presetId: 'custom',
                              themeId: pal.id,
                              colorMode:
                                  pal.supportsMulti ? _cfg.colorMode : 'mono',
                            )),
                            child: Tooltip(
                              message: pal.name,
                              child: Container(
                                width: 32,
                                height: 32,
                                decoration: BoxDecoration(
                                  color: pal.accent,
                                  shape: BoxShape.circle,
                                  border: Border.all(
                                    color: sel ? c.label : Colors.transparent,
                                    width: 2.5,
                                  ),
                                ),
                                child: sel
                                    ? Icon(
                                        CupertinoIcons.checkmark_alt,
                                        size: 16,
                                        color: c.onAccentFill(pal.accent),
                                      )
                                    : null,
                              ),
                            ),
                          );
                        }).toList(),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            // 夜间红光模式
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
              child: Row(
                children: [
                  Expanded(
                    child: Text('夜间红光', style: AppleHigText.body(c)),
                  ),
                  CupertinoSlidingSegmentedControl<String>(
                    groupValue: _cfg.nightMode,
                    thumbColor:
                        c.isDark ? const Color(0xFF3A3A3E) : Colors.white,
                    backgroundColor: c.fillSecondary,
                    children: {
                      'auto': Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 10),
                        child: Text('自动', style: AppleHigText.caption1(c)),
                      ),
                      'on': Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 10),
                        child: Text('开启', style: AppleHigText.caption1(c)),
                      ),
                      'off': Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 10),
                        child: Text('关闭', style: AppleHigText.caption1(c)),
                      ),
                    },
                    onValueChanged: (v) {
                      if (v != null) {
                        _updateConfig(
                          _cfg.copyWith(presetId: 'custom', nightMode: v),
                        );
                      }
                    },
                  ),
                ],
              ),
            ),
            AppleSwitchRow(
              title: '玻璃卡片底纹',
              subtitle: '关闭后呈深色纯黑质感',
              icon: CupertinoIcons.sparkles,
              iconBg: c.systemBlue,
              value: _cfg.cardSurface == 'glass',
              activeColor: accent,
              onChanged: (v) => _updateConfig(_cfg.copyWith(
                presetId: 'custom',
                cardSurface: v ? 'glass' : 'solid',
              )),
            ),
            AppleSwitchRow(
              title: '圆环多彩配色',
              subtitle: multiColorSubtitle,
              icon: CupertinoIcons.circle_grid_hex_fill,
              iconBg: c.systemPink,
              value: _cfg.effectiveColorMode == 'multi',
              activeColor: accent,
              onChanged: _cfg.canToggleMultiColor
                  ? (v) => _updateConfig(_cfg.copyWith(
                        presetId: 'custom',
                        colorMode: v ? 'multi' : 'mono',
                      ))
                  : null,
            ),
          ],
        ),

        const SizedBox(height: 18),

        // 2. 中间组件（仅含中卡模式显示）
        if (_cfg.supportsMiddleCards) ...[
          Padding(
            padding: const EdgeInsets.only(left: 4, bottom: 8),
            child: Row(
              children: [
                Text(
                  '中间组件 (${selectedCards.length}/6)',
                  style: AppleHigText.footnote(c),
                ),
                const Spacer(),
                GestureDetector(
                  key: const Key('edit_middle_cards_btn'),
                  onTap: () => _openMiddleCardsSheet(context, c, accent),
                  child: Text(
                    '管理组件',
                    style: AppleHigText.footnote(c).copyWith(
                      color: c.readableAccent(accent),
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
            ),
          ),
          AppleCard(
            padding: const EdgeInsets.all(12),
            child: Wrap(
              spacing: 8,
              runSpacing: 8,
              children: List.generate(selectedCards.length, (i) {
                final meta = StudioCatalog.cardById(selectedCards[i]);
                final isPreviewing = selectedCards.isNotEmpty &&
                    (_activeCardIdx % selectedCards.length) == i;
                return AppleSelectChip(
                  label: '${i + 1}. ${meta.title}',
                  selected: isPreviewing,
                  accent: accent,
                  onTap: () => setState(() => _activeCardIdx = i),
                );
              }),
            ),
          ),
          const SizedBox(height: 18),
        ],

        // 3. 底部三环（3 个精简槽位，点击弹窗选择）
        Padding(
          padding: const EdgeInsets.only(left: 4, bottom: 8),
          child: Text('底部三环（点击槽位更换）', style: AppleHigText.footnote(c)),
        ),
        Row(
          children: List.generate(3, (slot) {
            final meta = StudioCatalog.ringById(rings[slot]);
            final posLabel = slot == 0 ? '左环' : (slot == 1 ? '中环' : '右环');
            return Expanded(
              child: Padding(
                padding: EdgeInsets.only(right: slot < 2 ? 8 : 0),
                child: ApplePressScale(
                  onTap: () => _openRingPickerSheet(context, c, accent, slot),
                  semanticsLabel: '$posLabel ${meta.name}',
                  child: AppleCard(
                    key: Key('ring_slot_$slot'),
                    padding: const EdgeInsets.symmetric(
                        horizontal: 10, vertical: 12),
                    child: Column(
                      children: [
                        Container(
                          width: 32,
                          height: 32,
                          decoration: BoxDecoration(
                            color: meta.color.withAlpha(32),
                            shape: BoxShape.circle,
                          ),
                          child: Icon(meta.icon, color: meta.color, size: 17),
                        ),
                        const SizedBox(height: 8),
                        Text(posLabel, style: AppleHigText.caption2(c)),
                        const SizedBox(height: 2),
                        Text(
                          meta.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: AppleHigText.headline(c)
                              .copyWith(fontSize: 13),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            );
          }),
        ),
      ],
    );
  }

  Widget _pickerRow({
    required AppleHigColors c,
    required String title,
    required String value,
    required VoidCallback onTap,
  }) {
    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
        child: Row(
          children: [
            Text(title, style: AppleHigText.body(c)),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                value,
                textAlign: TextAlign.right,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                style: AppleHigText.callout(c).copyWith(color: c.secondaryLabel),
              ),
            ),
            const SizedBox(width: 6),
            Icon(CupertinoIcons.chevron_right, size: 15, color: c.tertiaryLabel),
          ],
        ),
      ),
    );
  }

  void _openSingleOptionSheet({
    required BuildContext context,
    required AppleHigColors c,
    required Color accent,
    required String title,
    required Map<String, String> options,
    required String currentValue,
    required ValueChanged<String> onSelected,
  }) {
    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        margin: const EdgeInsets.fromLTRB(12, 0, 12, 12),
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
        decoration: BoxDecoration(
          color: c.secondarySurface,
          borderRadius: BorderRadius.circular(24),
          border: Border.all(color: c.separator, width: 0.75),
        ),
        child: Material(
          color: Colors.transparent,
          child: SafeArea(
            top: false,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: AppleHigText.title3(c)),
                const SizedBox(height: 10),
                ...options.entries.map((e) {
                  final selected = e.key == currentValue;
                  return ListTile(
                    dense: true,
                    contentPadding: const EdgeInsets.symmetric(horizontal: 6),
                    title: Text(e.value, style: AppleHigText.body(c)),
                    trailing: selected
                        ? Icon(CupertinoIcons.checkmark_circle_fill,
                            color: c.readableAccent(accent), size: 20)
                        : null,
                    onTap: () {
                      Navigator.of(ctx).pop();
                      onSelected(e.key);
                    },
                  );
                }),
              ],
            ),
          ),
        ),
      ),
    );
  }

  void _openMiddleCardsSheet(
    BuildContext context,
    AppleHigColors c,
    Color accent,
  ) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (ctx) => StatefulBuilder(
        builder: (sheetCtx, setSheetState) {
          final selectedCards = _cfg.middleCards;
          return Container(
            height: MediaQuery.of(context).size.height * 0.68,
            margin: const EdgeInsets.fromLTRB(12, 0, 12, 12),
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 12),
            decoration: BoxDecoration(
              color: c.secondarySurface,
              borderRadius: BorderRadius.circular(24),
              border: Border.all(color: c.separator, width: 0.75),
            ),
            child: Material(
              color: Colors.transparent,
              child: SafeArea(
                top: false,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Text('选择中间组件 (${selectedCards.length}/6)',
                            style: AppleHigText.title3(c)),
                        const Spacer(),
                        TextButton(
                          onPressed: () => Navigator.of(ctx).pop(),
                          child: Text('完成',
                              style:
                                  TextStyle(color: c.readableAccent(accent))),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Expanded(
                      child: ListView.separated(
                        itemCount: StudioCatalog.cards.length,
                        separatorBuilder: (_, __) =>
                            Divider(height: 1, color: c.separator),
                        itemBuilder: (_, i) {
                          final meta = StudioCatalog.cards[i];
                          final isOn = selectedCards.contains(meta.id);
                          final isFull = !isOn && selectedCards.length >= 6;
                          return ListTile(
                            dense: true,
                            contentPadding:
                                const EdgeInsets.symmetric(horizontal: 4),
                            leading: Container(
                              width: 32,
                              height: 32,
                              decoration: BoxDecoration(
                                color: meta.badgeColor.withAlpha(30),
                                borderRadius: BorderRadius.circular(8),
                              ),
                              child: Icon(meta.icon,
                                  color: meta.badgeColor, size: 17),
                            ),
                            title:
                                Text(meta.title, style: AppleHigText.body(c)),
                            subtitle: Text(meta.subtitle,
                                style: AppleHigText.caption2(c)),
                            trailing: CupertinoSwitch(
                              value: isOn,
                              activeTrackColor: accent,
                              onChanged:
                                  (isOn && selectedCards.length <= 1) || isFull
                                      ? null
                                      : (v) async {
                                          final next =
                                              List<String>.from(selectedCards);
                                          if (v &&
                                              !next.contains(meta.id) &&
                                              next.length < 6) {
                                            next.add(meta.id);
                                            _activeCardIdx = next.length - 1;
                                          } else if (!v && next.length > 1) {
                                            next.remove(meta.id);
                                          }
                                          await _updateConfig(_cfg.copyWith(
                                            presetId: 'custom',
                                            middleCards: next,
                                          ));
                                          setSheetState(() {});
                                        },
                            ),
                          );
                        },
                      ),
                    ),
                  ],
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  void _openRingPickerSheet(
    BuildContext context,
    AppleHigColors c,
    Color accent,
    int slot,
  ) {
    final rings =
        _cfg.rings.length >= 3 ? _cfg.rings : ['weather', 'battery', 'heart'];
    final currentId = rings[slot];
    final posLabel = slot == 0 ? '左环' : (slot == 1 ? '中环' : '右环');

    showModalBottomSheet<void>(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (ctx) => Container(
        margin: const EdgeInsets.fromLTRB(12, 0, 12, 12),
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 18),
        decoration: BoxDecoration(
          color: c.secondarySurface,
          borderRadius: BorderRadius.circular(24),
          border: Border.all(color: c.separator, width: 0.75),
        ),
        child: SafeArea(
          top: false,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('选择$posLabel组件', style: AppleHigText.title3(c)),
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: StudioCatalog.rings.map((r) {
                  return AppleSelectChip(
                    label: r.name,
                    selected: currentId == r.id,
                    accent: r.color,
                    onTap: () {
                      final next = List<String>.from(rings);
                      next[slot] = r.id;
                      Navigator.of(ctx).pop();
                      _updateConfig(
                        _cfg.copyWith(presetId: 'custom', rings: next),
                      );
                    },
                  );
                }).toList(),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // ---------------------------------------------------------------------------
  // Tab 3: 连接 (Permissions, Diet Bridge, and Optional Live Activity Test)
  // ---------------------------------------------------------------------------
  Widget _buildLinkTab(AppleHigColors c, Color accent) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(left: 4, bottom: 8),
          child: Text('数据权限与联动', style: AppleHigText.footnote(c)),
        ),
        AppleInsetGroup(
          children: [
            _permRow(
              c,
              CupertinoIcons.bell_circle_fill,
              c.systemOrange,
              '通知使用权（即时活动）',
              _rpcStatus.notificationPermission,
              '去授权',
              () => WatchRpcGateway.instance.openNotificationListenerSettings(),
            ),
            _permRow(
              c,
              CupertinoIcons.calendar_circle_fill,
              c.systemRed,
              '日历强提醒',
              _rpcStatus.calendarPermission,
              '授权',
              () => WatchRpcGateway.instance
                  .requestCalendarAndNotificationPermissions(),
            ),
            _permRow(
              c,
              CupertinoIcons.flame_fill,
              c.systemGreen,
              '饮食日记数据同步',
              _rpcStatus.dietBridgeConnected,
              '同步',
              () => WatchRpcGateway.instance.triggerDietCrossAppSync(),
            ),
          ],
        ),
        const SizedBox(height: 18),
        Padding(
          padding: const EdgeInsets.only(left: 4, bottom: 8),
          child: Text('即时活动测试', style: AppleHigText.footnote(c)),
        ),
        if (_cfg.supportsMiddleCards)
          AppleCard(
            child: Column(
              children: [
                AppleTextField(
                  controller: _liveTitleCtrl,
                  label: '标题',
                  prefixIcon: CupertinoIcons.bell_fill,
                  accent: accent,
                ),
                const SizedBox(height: 10),
                AppleTextField(
                  controller: _liveSubCtrl,
                  label: '副标题',
                  prefixIcon: CupertinoIcons.text_alignleft,
                  accent: accent,
                ),
                const SizedBox(height: 14),
                Row(
                  children: [
                    Expanded(
                      child: AppleButton(
                        label: '测试上表盘',
                        accent: accent,
                        expand: true,
                        onPressed: () async {
                          final payload = LiveActivityPayload(
                            id: 'test_${DateTime.now().millisecondsSinceEpoch}',
                            tag: '即时活动',
                            title: _liveTitleCtrl.text,
                            subtitle: _liveSubCtrl.text,
                            badge: '3分钟',
                          );
                          setState(() => _livePreview = payload);
                          final msg = await WatchRpcGateway.instance
                              .pushLiveActivity(payload);
                          if (!mounted) return;
                          _showTopBanner(msg);
                        },
                      ),
                    ),
                    const SizedBox(width: 10),
                    AppleButton(
                      label: '撤回',
                      style: AppleButtonStyle.gray,
                      onPressed: () async {
                        setState(() => _livePreview = null);
                        final msg =
                            await WatchRpcGateway.instance.clearLiveActivity();
                        if (!mounted) return;
                        _showTopBanner(msg);
                      },
                    ),
                  ],
                ),
              ],
            ),
          )
        else
          AppleCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('当前为「时钟 + 三环」模式', style: AppleHigText.headline(c)),
                const SizedBox(height: 6),
                Text(
                  '切换至「时钟 + 组件 + 三环」后即可使用中间卡片即时活动。',
                  style: AppleHigText.footnote(c),
                ),
                const SizedBox(height: 12),
                AppleButton(
                  label: '切换至含组件模式',
                  style: AppleButtonStyle.tinted,
                  accent: accent,
                  onPressed: () =>
                      _switchDisplayMode(StudioDisplayMode.clockCardRings),
                ),
              ],
            ),
          ),
      ],
    );
  }

  Widget _permRow(
    AppleHigColors c,
    IconData icon,
    Color iconBg,
    String label,
    bool ok,
    String actionText,
    VoidCallback onTap,
  ) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 11),
      child: Row(
        children: [
          Container(
            width: 30,
            height: 30,
            decoration: BoxDecoration(
              color: iconBg,
              borderRadius: BorderRadius.circular(8),
            ),
            child: Icon(icon, size: 16, color: Colors.white),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label,
                    style: AppleHigText.headline(c).copyWith(fontSize: 14)),
                Text(
                  ok ? '已就绪' : '待授权',
                  style: AppleHigText.caption2(c).copyWith(
                    color: ok ? c.systemGreen : c.secondaryLabel,
                  ),
                ),
              ],
            ),
          ),
          AppleButton(
            label: actionText,
            style: AppleButtonStyle.tinted,
            accent: ok ? c.systemGreen : c.systemBlue,
            compact: true,
            onPressed: onTap,
          ),
        ],
      ),
    );
  }
}
