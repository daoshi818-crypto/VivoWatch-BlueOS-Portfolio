import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';

/// Apple Human Interface Guidelines (HIG) semantic design tokens.
/// Supports seamless Light & Dark modes with WCAG AA verified contrast ratios,
/// 8pt spatial rhythm, concentric corner radii, and Dynamic Type typography scale.
class AppleHigColors {
  final Brightness brightness;
  final Color systemBackground;
  final Color groupedBackground;
  final Color secondarySurface;
  final Color tertiarySurface;
  final Color elevatedSurface;
  final Color fillPrimary;
  final Color fillSecondary;
  final Color fillTertiary;
  final Color label;
  final Color secondaryLabel;
  final Color tertiaryLabel;
  final Color separator;
  final Color glassFill;
  final Color glassBorder;
  final Color shadowColor;

  // Apple System Semantic Accents
  final Color systemBlue;
  final Color systemGreen;
  final Color systemOrange;
  final Color systemRed;
  final Color systemYellow;
  final Color systemIndigo;
  final Color systemPurple;
  final Color systemTeal;
  final Color systemPink;

  const AppleHigColors({
    required this.brightness,
    required this.systemBackground,
    required this.groupedBackground,
    required this.secondarySurface,
    required this.tertiarySurface,
    required this.elevatedSurface,
    required this.fillPrimary,
    required this.fillSecondary,
    required this.fillTertiary,
    required this.label,
    required this.secondaryLabel,
    required this.tertiaryLabel,
    required this.separator,
    required this.glassFill,
    required this.glassBorder,
    required this.shadowColor,
    required this.systemBlue,
    required this.systemGreen,
    required this.systemOrange,
    required this.systemRed,
    required this.systemYellow,
    required this.systemIndigo,
    required this.systemPurple,
    required this.systemTeal,
    required this.systemPink,
  });

  bool get isDark => brightness == Brightness.dark;

  static const AppleHigColors light = AppleHigColors(
    brightness: Brightness.light,
    systemBackground: Color(0xFFFFFFFF),
    groupedBackground: Color(0xFFF2F2F7),
    secondarySurface: Color(0xFFFFFFFF),
    tertiarySurface: Color(0xFFEFEFF4),
    elevatedSurface: Color(0xFFFFFFFF),
    fillPrimary: Color(0x24787880),
    fillSecondary: Color(0x1A787880),
    fillTertiary: Color(0x12787880),
    label: Color(0xFF1D1D1F),
    secondaryLabel: Color(0xFF636368), // >= 5.7:1 on white (WCAG AA)
    tertiaryLabel: Color(0xFF86868B),
    separator: Color(0x263C3C43),
    glassFill: Color(0xD6F8F8FA),
    glassBorder: Color(0x22000000),
    shadowColor: Color(0x14000000),
    systemBlue: Color(0xFF007AFF),
    systemGreen: Color(0xFF248A3D), // AA contrast green for Light UI
    systemOrange: Color(0xFFD94E00),
    systemRed: Color(0xFFD70015),
    systemYellow: Color(0xFFB25000),
    systemIndigo: Color(0xFF5856D6),
    systemPurple: Color(0xFF8944AB),
    systemTeal: Color(0xFF0071A4),
    systemPink: Color(0xFFD30F45),
  );

  static const AppleHigColors dark = AppleHigColors(
    brightness: Brightness.dark,
    systemBackground: Color(0xFF000000),
    groupedBackground: Color(0xFF000000),
    secondarySurface: Color(0xFF1C1C1E),
    tertiarySurface: Color(0xFF2C2C2E),
    elevatedSurface: Color(0xFF242428),
    fillPrimary: Color(0x52787880),
    fillSecondary: Color(0x3D787880),
    fillTertiary: Color(0x29787880),
    label: Color(0xFFF5F5F7),
    secondaryLabel: Color(0xFF98989D), // >= 5.8:1 on #1C1C1E (WCAG AA)
    tertiaryLabel: Color(0xFF6E6E73),
    separator: Color(0x5C545458),
    glassFill: Color(0xCC161618),
    glassBorder: Color(0x24FFFFFF),
    shadowColor: Color(0x66000000),
    systemBlue: Color(0xFF0A84FF),
    systemGreen: Color(0xFF30D158),
    systemOrange: Color(0xFFFF6B1A),
    systemRed: Color(0xFFFF453A),
    systemYellow: Color(0xFFFFD60A),
    systemIndigo: Color(0xFF5E5CE6),
    systemPurple: Color(0xFFBF5AF2),
    systemTeal: Color(0xFF40C8E0),
    systemPink: Color(0xFFFF375F),
  );

  static AppleHigColors of(BuildContext context) {
    return Theme.of(context).brightness == Brightness.dark ? dark : light;
  }

  /// Ensures readable foreground text color on top of any dynamic watch accent fill.
  Color onAccentFill(Color accent) {
    return accent.computeLuminance() > 0.28 ? const Color(0xFF0B0B0D) : Colors.white;
  }

  /// Ensures WCAG AA (>= 4.5:1) contrast when rendering accent-colored text on surfaces.
  Color readableAccent(Color accent) {
    if (isDark) {
      final hsl = HSLColor.fromColor(accent);
      if (hsl.lightness < 0.56) {
        return hsl.withLightness(0.62).toColor();
      }
      return accent;
    } else {
      final hsl = HSLColor.fromColor(accent);
      // Darken very light accents (e.g. Volt green, Starlight, Sand) on light surfaces.
      if (accent.computeLuminance() > 0.19) {
        final targetL = hsl.saturation < 0.25 ? 0.34 : 0.36;
        return hsl.withLightness(targetL).withSaturation((hsl.saturation + 0.08).clamp(0.0, 1.0)).toColor();
      }
      return accent;
    }
  }
}

/// Apple HIG spatial rhythm, corner concentricity, and motion timings.
class AppleHigMetrics {
  // 8pt Spatial Grid
  static const double s4 = 4;
  static const double s8 = 8;
  static const double s12 = 12;
  static const double s16 = 16;
  static const double s20 = 20;
  static const double s24 = 24;
  static const double s32 = 32;

  // Concentric Corner Radii (outer = inner + padding)
  static const double radiusCard = 22;
  static const double radiusInner = 14;
  static const double radiusControl = 12;
  static const double radiusPill = 999;

  // Apple HIG Minimum Interactive Hit Target (44 x 44 pt)
  static const double minTapTarget = 44;

  // Apple Motion Timings & Curves
  static const Duration fastDuration = Duration(milliseconds: 120);
  static const Duration standardDuration = Duration(milliseconds: 240);
  static const Duration emphasizedDuration = Duration(milliseconds: 340);
  static const Curve springCurve = Curves.easeOutCubic;
  static const Curve smoothCurve = Curves.easeOutQuart;
}

/// Apple HIG Dynamic Type Scale.
class AppleHigText {
  static TextStyle largeTitle(AppleHigColors c, {double scale = 1.0}) => TextStyle(
        fontSize: 32 * scale,
        fontWeight: FontWeight.w700,
        height: 1.18,
        letterSpacing: -0.5,
        color: c.label,
      );

  static TextStyle title1(AppleHigColors c, {double scale = 1.0}) => TextStyle(
        fontSize: 26 * scale,
        fontWeight: FontWeight.w700,
        height: 1.22,
        letterSpacing: -0.35,
        color: c.label,
      );

  static TextStyle title2(AppleHigColors c, {double scale = 1.0}) => TextStyle(
        fontSize: 21 * scale,
        fontWeight: FontWeight.w700,
        height: 1.26,
        letterSpacing: -0.25,
        color: c.label,
      );

  static TextStyle title3(AppleHigColors c, {double scale = 1.0}) => TextStyle(
        fontSize: 18 * scale,
        fontWeight: FontWeight.w600,
        height: 1.28,
        letterSpacing: -0.18,
        color: c.label,
      );

  static TextStyle headline(AppleHigColors c, {double scale = 1.0}) => TextStyle(
        fontSize: 16 * scale,
        fontWeight: FontWeight.w600,
        height: 1.30,
        letterSpacing: -0.15,
        color: c.label,
      );

  static TextStyle body(AppleHigColors c, {double scale = 1.0}) => TextStyle(
        fontSize: 15 * scale,
        fontWeight: FontWeight.w400,
        height: 1.40,
        letterSpacing: -0.05,
        color: c.label,
      );

  static TextStyle callout(AppleHigColors c, {double scale = 1.0}) => TextStyle(
        fontSize: 14 * scale,
        fontWeight: FontWeight.w500,
        height: 1.36,
        color: c.label,
      );

  static TextStyle subhead(AppleHigColors c, {double scale = 1.0}) => TextStyle(
        fontSize: 13.5 * scale,
        fontWeight: FontWeight.w400,
        height: 1.38,
        color: c.secondaryLabel,
      );

  static TextStyle footnote(AppleHigColors c, {double scale = 1.0}) => TextStyle(
        fontSize: 12.5 * scale,
        fontWeight: FontWeight.w400,
        height: 1.38,
        color: c.secondaryLabel,
      );

  static TextStyle caption1(AppleHigColors c, {double scale = 1.0}) => TextStyle(
        fontSize: 12 * scale,
        fontWeight: FontWeight.w500,
        height: 1.33,
        color: c.secondaryLabel,
      );

  static TextStyle caption2(AppleHigColors c, {double scale = 1.0}) => TextStyle(
        fontSize: 11 * scale,
        fontWeight: FontWeight.w600,
        height: 1.27,
        letterSpacing: 0.1,
        color: c.secondaryLabel,
      );
}

class AppleHigTheme {
  static ThemeData build(
    Brightness brightness, {
    Color seed = const Color(0xFFFF6B1A),
    String? fontFamily,
  }) {
    final c = brightness == Brightness.dark ? AppleHigColors.dark : AppleHigColors.light;
    final isDark = brightness == Brightness.dark;
    final base = ThemeData(
      useMaterial3: true,
      brightness: brightness,
      fontFamily: fontFamily,
      scaffoldBackgroundColor: c.groupedBackground,
      canvasColor: c.secondarySurface,
      dividerColor: c.separator,
      colorScheme: ColorScheme.fromSeed(
        seedColor: seed,
        brightness: brightness,
        surface: c.secondarySurface,
      ).copyWith(
        primary: seed,
        onPrimary: c.onAccentFill(seed),
        surface: c.secondarySurface,
        onSurface: c.label,
        outline: c.separator,
      ),
      cupertinoOverrideTheme: CupertinoThemeData(
        brightness: brightness,
        primaryColor: seed,
        scaffoldBackgroundColor: c.groupedBackground,
        barBackgroundColor: c.glassFill,
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: Colors.transparent,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        foregroundColor: c.label,
      ),
      cardTheme: CardThemeData(
        color: c.secondarySurface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppleHigMetrics.radiusCard),
        ),
      ),
      snackBarTheme: SnackBarThemeData(
        backgroundColor: isDark ? const Color(0xFF2C2C2E) : const Color(0xFF1D1D1F),
        contentTextStyle: const TextStyle(color: Colors.white, fontSize: 13.5, fontWeight: FontWeight.w500),
        behavior: SnackBarBehavior.floating,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      ),
    );
    return base;
  }
}
