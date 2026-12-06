import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:watchface_studio/main.dart';
import 'package:watchface_studio/models/watchface_config.dart';
import 'package:watchface_studio/widgets/watch_preview_canvas.dart';

void main() {
  group('WatchfaceConfig 2-mode & dependency rules', () {
    test('mode switching preserves middleCards and separates layouts', () {
      const initial = WatchfaceConfig();
      expect(initial.displayMode, StudioDisplayMode.clockCardRings);
      expect(initial.supportsMiddleCards, isTrue);

      final mode1 = initial.withDisplayMode(StudioDisplayMode.clockRings);
      expect(mode1.displayMode, StudioDisplayMode.clockRings);
      expect(mode1.layout, 'ultra_tall');
      expect(mode1.presetId, 'custom');
      expect(mode1.supportsMiddleCards, isFalse);
      expect(mode1.middleCards, initial.middleCards);

      final backToMode2 = mode1.withDisplayMode(
        StudioDisplayMode.clockCardRings,
        preferredModularLayout: 'liquid_glass',
      );
      expect(backToMode2.displayMode, StudioDisplayMode.clockCardRings);
      expect(backToMode2.layout, 'liquid_glass');
      expect(backToMode2.middleCards, initial.middleCards);
    });

    test('fromJson migrates legacy flux/wayfinder and preserves liquid_glass', () {
      final flux = WatchfaceConfig.fromJson({
        'layout': 'flux',
        'bezel': 'none',
        'themeId': 'white',
      });
      expect(flux.layout, 'ultra_tall');
      expect(flux.displayMode, StudioDisplayMode.clockRings);

      final wayfinder = WatchfaceConfig.fromJson({
        'layout': 'wayfinder',
        'bezel': 'none',
        'themeId': 'white',
      });
      expect(wayfinder.layout, 'modular_card');
      expect(wayfinder.bezel, 'compass');

      final glass = WatchfaceConfig.fromJson({
        'layout': 'liquid_glass',
        'bezel': 'seconds',
        'themeId': 'glass',
      });
      expect(glass.layout, 'liquid_glass');
      expect(glass.themeId, 'glass');
    });

    test('mono theme and forced night mode lock multi-color ring mode', () {
      const cfg = WatchfaceConfig(themeId: 'sand', colorMode: 'multi');
      expect(cfg.canToggleMultiColor, isFalse);
      expect(cfg.effectiveColorMode, 'mono');

      const nightCfg = WatchfaceConfig(
        themeId: 'white',
        colorMode: 'multi',
        nightMode: 'on',
      );
      expect(nightCfg.canToggleMultiColor, isFalse);
      expect(nightCfg.effectiveColorMode, 'mono');
    });
  });

  group('Streamlined 3-Tab StudioHomeScreen UI', () {
    setUp(() {
      SharedPreferences.setMockInitialValues({});
    });

    Finder mainScroll() => find.byType(Scrollable).first;

    testWidgets('Legacy toggle and showcase gallery are completely removed',
        (tester) async {
      await tester.binding.setSurfaceSize(const Size(430, 920));
      addTearDown(() => tester.binding.setSurfaceSize(null));

      await tester.pumpWidget(const WatchfaceStudioApp());
      await tester.pumpAndSettle();

      expect(find.byType(WatchPreviewCanvas), findsOneWidget);
      expect(find.text('预设'), findsOneWidget);
      expect(find.text('自定义'), findsOneWidget);
      expect(find.text('连接'), findsOneWidget);
      expect(find.text('优化前'), findsNothing);
      expect(find.text('组件画廊'), findsNothing);
      expect(find.text('Apple HIG 界面对比'), findsNothing);
      expect(tester.takeException(), isNull);
    });

    testWidgets('Mode 1 hides middle cards and locks Live Activity',
        (tester) async {
      await tester.binding.setSurfaceSize(const Size(430, 920));
      addTearDown(() => tester.binding.setSurfaceSize(null));

      await tester.pumpWidget(const WatchfaceStudioApp());
      await tester.pumpAndSettle();

      await tester.tap(find.text('时钟 + 三环'));
      await tester.pumpAndSettle();

      await tester.tap(find.text('自定义'));
      await tester.pumpAndSettle();
      expect(find.text('背景风格'), findsNothing);
      expect(find.byKey(const Key('edit_middle_cards_btn')), findsNothing);

      await tester.tap(find.text('连接'));
      await tester.pumpAndSettle();
      await tester.scrollUntilVisible(
        find.text('当前为「时钟 + 三环」模式'),
        180,
        scrollable: mainScroll(),
      );
      expect(find.text('当前为「时钟 + 三环」模式'), findsOneWidget);

      await tester.tap(find.text('切换至含组件模式'));
      await tester.pumpAndSettle();
      expect(find.text('测试上表盘'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets(
        'Customize tab picker sheets work and hide side rulers when bezel is none',
        (tester) async {
      await tester.binding.setSurfaceSize(const Size(430, 920));
      addTearDown(() => tester.binding.setSurfaceSize(null));

      await tester.pumpWidget(const WatchfaceStudioApp());
      await tester.pumpAndSettle();

      await tester.tap(find.text('自定义'));
      await tester.pumpAndSettle();

      expect(find.text('左侧刻度数据'), findsOneWidget);

      // Open Bezel sheet and pick 无外圈极简
      await tester.tap(find.text('外圈刻度'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('无外圈极简'));
      await tester.pumpAndSettle();
      expect(find.text('左侧刻度数据'), findsNothing);

      // Select mono palette (sand) -> multi-color ring switch becomes locked
      await tester.scrollUntilVisible(
        find.byKey(const Key('palette_sand')),
        150,
        scrollable: mainScroll(),
      );
      await tester.tap(find.byKey(const Key('palette_sand')));
      await tester.pumpAndSettle();
      await tester.scrollUntilVisible(
        find.text('当前单色色盘「香槟沙金」仅支持单色圆环'),
        150,
        scrollable: mainScroll(),
      );
      expect(find.text('当前单色色盘「香槟沙金」仅支持单色圆环'), findsOneWidget);

      // Tap ring slot 0 -> opens ring picker sheet
      await tester.scrollUntilVisible(
        find.byKey(const Key('ring_slot_0')),
        180,
        scrollable: mainScroll(),
      );
      await tester.tap(find.byKey(const Key('ring_slot_0')));
      await tester.pumpAndSettle();
      expect(find.text('选择左环组件'), findsOneWidget);
      await tester.tap(find.text('今日步数'));
      await tester.pumpAndSettle();
      expect(find.text('今日步数'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  });
}
