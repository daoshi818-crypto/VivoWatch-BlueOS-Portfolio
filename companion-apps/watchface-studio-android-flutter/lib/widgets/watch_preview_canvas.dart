import 'dart:math' as math;
import 'package:flutter/material.dart';
import '../models/watchface_config.dart';
import '../services/watch_rpc_gateway.dart';

/// 1:1 比例尺 (390x450) 实时表盘预览画布
/// 严格对齐 Apple Modular Studio 设计稿：V2-A 76格三阶 / V2-B 金属钛胶囊 / 120格方形跑道秒轨 / 72格方形罗盘 / 6大版式 / 16张中卡 / 8+款原厂微件
class WatchPreviewCanvas extends StatelessWidget {
  final WatchfaceConfig config;
  final int activeCardIndex;
  final int waterMl;
  final LiveActivityPayload? livePreview;
  final VoidCallback? onTapCard;

  const WatchPreviewCanvas({
    super.key,
    required this.config,
    this.activeCardIndex = 0,
    this.waterMl = 1400,
    this.livePreview,
    this.onTapCard,
  });

  @override
  Widget build(BuildContext context) {
    final pal = config.palette;
    final isNight = config.nightMode == 'on';
    final accent = isNight ? const Color(0xFFFF3B30) : pal.accent;
    final secColor = isNight ? const Color(0xFFB83028) : pal.secondary;
    final Color topColor = isNight
        ? const Color(0xFFFF3B30)
        : (config.themeId == 'sand'
            ? const Color(0xFFEED7AE)
            : (config.themeId == 'orange'
                ? const Color(0xFFFF7D3B)
                : (config.themeId == 'starlight'
                    ? const Color(0xFFEFEBE2)
                    : (config.themeId == 'glass'
                        ? const Color(0xFFD8ECFF)
                        : Colors.white))));
    final isMulti = !isNight && config.effectiveColorMode == 'multi';

    return GestureDetector(
      onTap: config.supportsMiddleCards ? onTapCard : null,
      child: Container(
        width: 248,
        height: 286,
        decoration: BoxDecoration(
          color: const Color(0xFF0A0A0D),
          borderRadius: BorderRadius.circular(56),
          border: Border.all(color: const Color(0xFF2E2E36), width: 3),
          boxShadow: [
            BoxShadow(
              color: accent.withAlpha(32),
              blurRadius: 24,
              spreadRadius: 1,
            ),
            const BoxShadow(
              color: Colors.black,
              blurRadius: 16,
              offset: Offset(0, 8),
            ),
          ],
        ),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(53),
          child: FittedBox(
            fit: BoxFit.contain,
            child: SizedBox(
              width: 390,
              height: 450,
              child: CustomPaint(
                painter: _WatchFacePainter(
                  config: config,
                  accent: accent,
                  secColor: secColor,
                  topColor: topColor,
                  isMulti: isMulti,
                  isNight: isNight,
                  activeCardIndex: activeCardIndex,
                  waterMl: waterMl,
                  livePreview: livePreview,
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _PtN {
  final double x, y, nx, ny;
  const _PtN(this.x, this.y, this.nx, this.ny);
}

class _WatchFacePainter extends CustomPainter {
  final WatchfaceConfig config;
  final Color accent;
  final Color secColor;
  final Color topColor;
  final bool isMulti;
  final bool isNight;
  final int activeCardIndex;
  final int waterMl;
  final LiveActivityPayload? livePreview;

  static const _thermalStops = [
    Color(0xFF30D158),
    Color(0xFFA8E036),
    Color(0xFFFFD60A),
    Color(0xFFFF9F0A),
    Color(0xFFFF453A),
  ];

  static const _aqiStops = [
    Color(0xFF30D158),
    Color(0xFFFFD60A),
    Color(0xFFFF9F0A),
    Color(0xFFFF453A),
    Color(0xFFBF5AF2),
  ];

  _WatchFacePainter({
    required this.config,
    required this.accent,
    required this.secColor,
    required this.topColor,
    required this.isMulti,
    required this.isNight,
    required this.activeCardIndex,
    required this.waterMl,
    this.livePreview,
  });

  // 方形跑道周长轨迹采样点 (L=8, T=8, R=382, B=442, cr=86)
  _PtN _racetrackPoint(double tNorm) {
    const double L = 8, T = 8, R = 382, B = 442, cr = 86;
    const double halfTop = 195 - (L + cr);
    const double topW = R - L - 2 * cr;
    const double sideH = B - T - 2 * cr;
    const double arcLen = (math.pi / 2) * cr;
    const double total = 2 * topW + 2 * sideH + 4 * arcLen;
    double d = (tNorm % 1.0) * total;
    if (d < 0) d += total;
    if (d < halfTop) return _PtN(195 + d, T, 0, 1);
    d -= halfTop;
    if (d < arcLen) {
      final a = -math.pi / 2 + d / cr;
      return _PtN(R - cr + math.cos(a) * cr, T + cr + math.sin(a) * cr,
          -math.cos(a), -math.sin(a));
    }
    d -= arcLen;
    if (d < sideH) return _PtN(R, T + cr + d, -1, 0);
    d -= sideH;
    if (d < arcLen) {
      final a = d / cr;
      return _PtN(R - cr + math.cos(a) * cr, B - cr + math.sin(a) * cr,
          -math.cos(a), -math.sin(a));
    }
    d -= arcLen;
    if (d < topW) return _PtN(R - cr - d, B, 0, -1);
    d -= topW;
    if (d < arcLen) {
      final a = math.pi / 2 + d / cr;
      return _PtN(L + cr + math.cos(a) * cr, B - cr + math.sin(a) * cr,
          -math.cos(a), -math.sin(a));
    }
    d -= arcLen;
    if (d < sideH) return _PtN(L, B - cr - d, 1, 0);
    d -= sideH;
    if (d < arcLen) {
      final a = math.pi + d / cr;
      return _PtN(L + cr + math.cos(a) * cr, T + cr + math.sin(a) * cr,
          -math.cos(a), -math.sin(a));
    }
    d -= arcLen;
    return _PtN(L + cr + d, T, 0, 1);
  }

  // V2 56度深弯角左右弧线标尺轨迹
  _PtN _sideRulerPoint(String side, double t) {
    const double r = 86, cyBot = 354, cyTop = 96, cxL = 96;
    const double aSpan = (56 * math.pi) / 180;
    const double arcLen = r * aSpan;
    const double midLen = cyBot - cyTop;
    const double total = arcLen * 2 + midLen;
    final double d = t.clamp(0.0, 1.0) * total;
    double x, y, nx, ny;
    if (d < arcLen) {
      final a = (124 * math.pi) / 180 + d / r;
      x = cxL + math.cos(a) * r;
      y = cyBot + math.sin(a) * r;
      nx = -math.cos(a);
      ny = -math.sin(a);
    } else if (d < arcLen + midLen) {
      x = cxL - r;
      y = cyBot - (d - arcLen);
      nx = 1;
      ny = 0;
    } else {
      final a = math.pi + (d - arcLen - midLen) / r;
      x = cxL + math.cos(a) * r;
      y = cyTop + math.sin(a) * r;
      nx = -math.cos(a);
      ny = -math.sin(a);
    }
    if (side == 'right') return _PtN(390 - x, y, -nx, ny);
    return _PtN(x, y, nx, ny);
  }

  @override
  void paint(Canvas canvas, Size size) {
    canvas.drawRect(
      Offset.zero & size,
      Paint()..color = const Color(0xFF000000),
    );

    // 1. 版式底层背景（暮色渐变 / 液态玻璃流光）
    if (config.layout == 'solar' && !isNight) {
      final solarPaint = Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          stops: [0.0, 0.45, 0.82, 1.0],
          colors: [
            Color(0xFF0B132B),
            Color(0xFF251D44),
            Color(0xFF733224),
            Color(0xFFB8531E),
          ],
        ).createShader(Offset.zero & size);
      canvas.drawRect(Offset.zero & size, solarPaint);
    } else if (config.layout == 'liquid_glass' && !isNight) {
      final glassBg = Paint()
        ..shader = const RadialGradient(
          center: Alignment(0.0, -0.35),
          radius: 1.05,
          colors: [
            Color(0xFF1A3A68),
            Color(0xFF0D1D3B),
            Color(0xFF050812),
          ],
          stops: [0.0, 0.55, 1.0],
        ).createShader(Offset.zero & size);
      canvas.drawRect(Offset.zero & size, glassBg);
    }

    // 2. 外圈刻度系统（V2-A / V2-B / 120格秒轨微粒 / 72格方形罗盘）
    final bool hasDualRuler = config.bezel == 'v2a' || config.bezel == 'v2b';
    final bool isCompass = config.bezel == 'compass';
    if (config.bezel == 'v2a') {
      final leftMeta = StudioCatalog.rulerMetaById(config.leftRuler);
      final rightMeta = StudioCatalog.rulerMetaById(config.rightRuler);
      _drawRulerV2A(canvas, 'left', leftMeta.sampleRatio, leftMeta.title, leftMeta.sampleStatus);
      _drawRulerV2A(canvas, 'right', rightMeta.sampleRatio, rightMeta.title, rightMeta.sampleStatus);
    } else if (config.bezel == 'v2b') {
      final leftMeta = StudioCatalog.rulerMetaById(config.leftRuler);
      final rightMeta = StudioCatalog.rulerMetaById(config.rightRuler);
      _drawRulerV2B(canvas, 'left', leftMeta.sampleRatio, leftMeta.title, leftMeta.sampleStatus);
      _drawRulerV2B(canvas, 'right', rightMeta.sampleRatio, rightMeta.title, rightMeta.sampleStatus);
    } else if (config.bezel == 'seconds') {
      _drawSecondsRacetrack(canvas, 37);
    } else if (isCompass) {
      _drawCompassRacetrack(canvas);
    }

    // 3. 两种结构模式渲染：模式一 (ultra_tall 时钟+三环) / 模式二 (时钟+组件+三环)
    if (config.layout == 'ultra_tall') {
      _drawDateHeader(canvas, 195, isCompass ? 58 : 50);
      _drawText(
        canvas,
        '13:22',
        Offset(195, isCompass ? 184 : 178),
        TextStyle(
          fontFamily: 'AntonioLight',
          color: topColor,
          fontSize: 166,
          fontWeight: FontWeight.w300,
          height: 1.0,
          letterSpacing: -2.0,
        ),
      );
      _drawBottomRings(
        canvas,
        344,
        hasDualRuler ? 84 : 78,
        hasDualRuler ? 306 : 312,
      );
      return;
    }

    if (config.layout == 'infograph') {
      // Apple Infograph 非对称左上大日期 + 右侧时间（与两侧标尺/罗盘安全避让）
      final bool insetForBezel = hasDualRuler || isCompass;
      _drawText(
        canvas,
        '周五',
        Offset(insetForBezel ? 96 : 80, insetForBezel ? 62 : 56),
        TextStyle(color: accent, fontSize: 16, fontWeight: FontWeight.w700),
      );
      _drawText(
        canvas,
        '4',
        Offset(insetForBezel ? 96 : 80, insetForBezel ? 98 : 94),
        TextStyle(
          fontFamily: 'SFProRound',
          color: topColor,
          fontSize: 42,
          fontWeight: FontWeight.w600,
        ),
      );
      _drawText(
        canvas,
        '10:09',
        Offset(insetForBezel ? 248 : 244, insetForBezel ? 86 : 82),
        TextStyle(
          fontFamily: 'SFProRound',
          color: topColor,
          fontSize: insetForBezel ? 68 : 74,
          fontWeight: FontWeight.w500,
        ),
      );
      final double cardLeft = hasDualRuler ? 48 : (isCompass ? 46 : 32);
      final double cardWidth = hasDualRuler ? 294 : (isCompass ? 298 : 326);
      _drawMiddleCard(canvas, cardLeft, 156, cardWidth, 106);
      _drawBottomRings(
        canvas,
        336,
        hasDualRuler ? 84 : 78,
        hasDualRuler ? 306 : 312,
      );
      return;
    }

    // modular_card / solar 经典标准三段布局
    final double dateY = isCompass ? 60 : 50;
    final double timeY = isCompass ? 118 : 114;
    _drawDateHeader(canvas, 195, dateY);

    if (config.themeId == 'volt' && !isNight) {
      // Nike Volt 动感斜体
      canvas.save();
      canvas.translate(195, timeY);
      canvas.transform(Matrix4.skewX(-0.14).storage);
      _drawText(
        canvas,
        '10:09',
        Offset.zero,
        TextStyle(
          fontFamily: 'SFProRound',
          color: topColor,
          fontSize: 88,
          fontWeight: FontWeight.w600,
          height: 1.0,
        ),
      );
      canvas.restore();
    } else {
      _drawText(
        canvas,
        config.layout == 'solar' ? '18:24' : '10:09',
        Offset(195, timeY),
        TextStyle(
          fontFamily: 'SFProRound',
          color: topColor,
          fontSize: 90,
          fontWeight: FontWeight.w500,
          height: 1.0,
        ),
      );
    }

    final double cardLeft = hasDualRuler ? 48 : (isCompass ? 46 : 34);
    final double cardWidth = hasDualRuler ? 294 : (isCompass ? 298 : 322);
    _drawMiddleCard(canvas, cardLeft, 173, cardWidth, 106);
    _drawBottomRings(
      canvas,
      346,
      hasDualRuler ? 84 : 78,
      hasDualRuler ? 306 : 312,
    );
  }

  void _drawDateHeader(Canvas canvas, double x, double y) {
    const leftTxt = '12月4日';
    const rightTxt = ' 周五';
    final leftStyle =
        TextStyle(color: secColor, fontSize: 15, fontWeight: FontWeight.w600);
    final rightStyle = TextStyle(
      color: isNight ? const Color(0xFFFF5E54) : Colors.white.withAlpha(225),
      fontSize: 15,
      fontWeight: FontWeight.w600,
    );
    final w1 = _measureText(leftTxt, leftStyle);
    final w2 = _measureText(rightTxt, rightStyle);
    final startX = x - (w1 + w2) / 2;
    _drawText(canvas, leftTxt, Offset(startX, y), leftStyle, align: TextAlign.left);
    _drawText(canvas, rightTxt, Offset(startX + w1, y), rightStyle,
        align: TextAlign.left);
  }

  void _drawRulerV2A(
      Canvas canvas, String side, double ratio, String metric, String status) {
    const int count = 75;
    final int act = (ratio * count).round();
    for (int i = 0; i <= count; i++) {
      final pt = _sideRulerPoint(side, i / count);
      final bool isS = i % 10 == 0;
      final bool isM = !isS && i % 5 == 0;
      final bool isP = i == act;
      final double len = isP ? 16.0 : (isS ? 13.5 : (isM ? 9.5 : 6.0));
      final double lw = isP ? 2.6 : (isS ? 2.1 : (isM ? 1.5 : 1.05));
      if (isP) {
        canvas.drawLine(
          Offset(pt.x, pt.y),
          Offset(pt.x + pt.nx * (len + 2), pt.y + pt.ny * (len + 2)),
          Paint()
            ..color = accent.withAlpha(110)
            ..strokeWidth = 6.0
            ..strokeCap = StrokeCap.round,
        );
      }
      canvas.drawLine(
        Offset(pt.x, pt.y),
        Offset(pt.x + pt.nx * len, pt.y + pt.ny * len),
        Paint()
          ..color = isP
              ? const Color(0xFFFFD4AD)
              : (i < act
                  ? accent
                  : (isS ? const Color(0xFF6E6E74) : const Color(0xFF3E3E43)))
          ..strokeWidth = lw
          ..strokeCap = StrokeCap.round,
      );
    }
    _drawCornerLabels(canvas, side, metric, status, accent);
  }

  // V2-B：Apple Watch Ultra 金属钛胶囊（11px 凹槽 + Vitals 基准带 + 15x26 同轴悬浮钛胶囊）
  void _drawRulerV2B(
      Canvas canvas, String side, double ratio, String metric, String status) {
    const int count = 75;
    for (int i = 0; i <= count; i++) {
      final t = i / count;
      if (t > 0.18 && t < 0.82) continue; // Clean breathing gap around vertical capsule
      final pt = _sideRulerPoint(side, t);
      final bool isS = i % 10 == 0;
      final bool isM = !isS && i % 5 == 0;
      final double len = isS ? 11.5 : (isM ? 8.0 : 5.0);
      final double lw = isS ? 2.0 : (isM ? 1.45 : 1.0);
      canvas.drawLine(
        Offset(pt.x, pt.y),
        Offset(pt.x + pt.nx * len, pt.y + pt.ny * len),
        Paint()
          ..color = isS
              ? const Color(0xFF868690)
              : (isM ? const Color(0xFF585862) : const Color(0xFF32323A))
          ..strokeWidth = lw
          ..strokeCap = StrokeCap.round,
      );
    }

    final double px = side == 'left' ? 18.0 : 372.0;
    const double yTop = 122.0, yBot = 328.0;
    final double valY = yBot - ratio.clamp(0.10, 0.90) * (yBot - yTop);

    // Bold recessed machined-titanium vertical capsule track (width 11px, r=5.5)
    final trackOuter = Rect.fromLTWH(px - 5.5, yTop, 11.0, yBot - yTop);
    final trackRRect = RRect.fromRectAndRadius(trackOuter, const Radius.circular(5.5));
    canvas.drawRRect(
      trackRRect,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.centerLeft,
          end: Alignment.centerRight,
          colors: [Color(0xFF202028), Color(0xFF14141A)],
        ).createShader(trackOuter),
    );
    canvas.drawRRect(
      trackRRect,
      Paint()
        ..color = const Color(0xFF44444F)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.1,
    );

    // Subtle watchOS Vitals/Training baseline range band (y=186..264)
    canvas.drawRRect(
      RRect.fromRectAndRadius(
          Rect.fromLTWH(px - 4.3, 186, 8.6, 78), const Radius.circular(2.0)),
      Paint()..color = Colors.white.withAlpha(18),
    );
    final baseLinePaint = Paint()
      ..color = Colors.white.withAlpha(56)
      ..strokeWidth = 1.0;
    canvas.drawLine(Offset(px - 4.3, 186), Offset(px + 4.3, 186), baseLinePaint);
    canvas.drawLine(Offset(px - 4.3, 264), Offset(px + 4.3, 264), baseLinePaint);

    // Substantial luminous fill (width 8.6px, r=4.3)
    final double fillH = math.max(8.6, (yBot - 1.2) - valY);
    final fillRect = Rect.fromLTWH(px - 4.3, valY, 8.6, fillH);
    canvas.drawRRect(
      RRect.fromRectAndRadius(fillRect, const Radius.circular(4.3)),
      Paint()
        ..shader = LinearGradient(
          begin: Alignment.bottomCenter,
          end: Alignment.topCenter,
          stops: const [0.0, 0.72, 1.0],
          colors: [
            accent.withAlpha(140),
            accent,
            const Color(0xFFFFDAB3),
          ],
        ).createShader(fillRect),
    );

    // Coaxial Apple Vitals floating titanium indicator capsule (15x26, r=7.5)
    final capRect = RRect.fromRectAndRadius(
      Rect.fromCenter(center: Offset(px, valY), width: 15.0, height: 26.0),
      const Radius.circular(7.5),
    );
    canvas.drawRRect(
      capRect,
      Paint()
        ..color = accent.withAlpha(71)
        ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 6),
    );
    canvas.drawRRect(
      capRect,
      Paint()
        ..shader = const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Color(0xFF181820), Color(0xFF0A0A0E)],
        ).createShader(capRect.outerRect),
    );
    canvas.drawRRect(
      capRect,
      Paint()
        ..color = const Color(0xFFF2F2F7)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.0,
    );

    // Center glowing white-accent dot
    canvas.drawCircle(Offset(px, valY), 4.4, Paint()..color = accent.withAlpha(89));
    canvas.drawCircle(Offset(px, valY), 3.2, Paint()..color = Colors.white);

    _drawCornerLabels(canvas, side, metric, status, accent);
  }

  void _drawCornerLabels(
      Canvas canvas, String side, String topTxt, String status, Color botCol) {
    final double rad = 17 * math.pi / 180;
    if (side == 'left') {
      _drawRotated(canvas, topTxt, const Offset(73, 20), -rad,
          const Color(0xFF98989F));
      _drawRotated(canvas, status, const Offset(73, 430), rad, botCol);
    } else {
      _drawRotated(canvas, topTxt, const Offset(317, 20), rad,
          const Color(0xFF98989F));
      _drawRotated(canvas, status, const Offset(317, 430), -rad, botCol);
    }
  }

  // 120 格方形跑道 + 10 格渐变彗星秒轨微粒
  void _drawSecondsRacetrack(Canvas canvas, int activeSec) {
    final int activeTicks = ((activeSec % 60) * 2).clamp(0, 119);
    for (int i = 0; i < 120; i++) {
      final pt = _racetrackPoint(i / 120);
      final bool isMajor = i % 10 == 0;
      final bool lit = i <= activeTicks;
      final bool isHead = i == activeTicks;
      final int dist = activeTicks - i;
      final bool inTail = lit && dist >= 0 && dist <= 10;
      final double len = isHead ? 14.0 : (isMajor ? 11.2 : 6.8);
      final Color col;
      if (isHead) {
        col = Colors.white;
      } else if (inTail) {
        final int alpha = ((1 - dist / 11) * 200 + 55).round().clamp(55, 255);
        col = accent.withAlpha(alpha);
      } else if (lit) {
        col = accent.withAlpha(115);
      } else {
        col = Colors.white.withAlpha(isMajor ? 66 : 31);
      }
      canvas.drawLine(
        Offset(pt.x, pt.y),
        Offset(pt.x + pt.nx * len, pt.y + pt.ny * len),
        Paint()
          ..color = col
          ..strokeWidth = isHead ? 2.4 : (isMajor ? 1.9 : 1.05)
          ..strokeCap = StrokeCap.round,
      );
    }
    canvas.drawCircle(const Offset(195, 8), 3.2, Paint()..color = accent);
  }

  // Wayfinder 72 格方形罗盘表圈
  void _drawCompassRacetrack(Canvas canvas) {
    for (int i = 0; i < 72; i++) {
      final pt = _racetrackPoint(i / 72);
      final bool isCard = i % 18 == 0;
      final bool isMid = i % 9 == 0;
      final double len = isCard ? 11.5 : (isMid ? 8.0 : 4.8);
      canvas.drawLine(
        Offset(pt.x, pt.y),
        Offset(pt.x + pt.nx * len, pt.y + pt.ny * len),
        Paint()
          ..color = i == 0
              ? const Color(0xFFFF453A)
              : (isMid
                  ? Colors.white.withAlpha(128)
                  : Colors.white.withAlpha(51))
          ..strokeWidth = isCard ? 2.1 : 1.05
          ..strokeCap = StrokeCap.round,
      );
    }
    final tri = Path()
      ..moveTo(195, 19)
      ..lineTo(191.5, 13.5)
      ..lineTo(198.5, 13.5)
      ..close();
    canvas.drawPath(tri, Paint()..color = const Color(0xFFFF453A));
    _drawText(
        canvas,
        'N',
        const Offset(195, 30),
        const TextStyle(
            color: Color(0xFFFF453A),
            fontSize: 12.5,
            fontWeight: FontWeight.w700));
    _drawText(
        canvas,
        'S',
        const Offset(195, 422),
        const TextStyle(
            color: Color(0xFF8E8E93),
            fontSize: 11.5,
            fontWeight: FontWeight.w600));
    _drawText(
        canvas,
        'W',
        const Offset(28, 225),
        const TextStyle(
            color: Color(0xFF8E8E93),
            fontSize: 11.5,
            fontWeight: FontWeight.w600));
    _drawText(
        canvas,
        'E',
        const Offset(362, 225),
        const TextStyle(
            color: Color(0xFF8E8E93),
            fontSize: 11.5,
            fontWeight: FontWeight.w600));
  }

  void _drawGlassRect(Canvas canvas, Rect rect, double radius) {
    final rr = RRect.fromRectAndRadius(rect, Radius.circular(radius));
    if (config.cardSurface == 'glass') {
      final Color fillCol = isNight
          ? const Color(0xDB22080A)
          : (config.layout == 'liquid_glass'
              ? const Color(0xC2121C30)
              : (config.layout == 'solar'
                  ? const Color(0xC2161226)
                  : const Color(0xDB1A1C22)));
      final Color borderCol = isNight
          ? const Color(0x5CFF4C44)
          : (config.layout == 'liquid_glass'
              ? const Color(0x47A0D6FF)
              : const Color(0x29FFFFFF));
      canvas.drawRRect(rr, Paint()..color = fillCol);
      canvas.drawRRect(
        RRect.fromRectAndRadius(rect.deflate(0.5), Radius.circular(radius)),
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.0
          ..color = borderCol,
      );
      canvas.drawLine(
        Offset(rect.left + 22, rect.top + 1.5),
        Offset(rect.right - 22, rect.top + 1.5),
        Paint()
          ..color = isNight ? const Color(0x57FF6E64) : const Color(0x42FFFFFF)
          ..strokeWidth = 1.0
          ..strokeCap = StrokeCap.round,
      );
    } else {
      canvas.drawRRect(
        rr,
        Paint()
          ..color = isNight
              ? const Color(0xEB180608)
              : (config.layout == 'solar' || config.layout == 'liquid_glass'
                  ? const Color(0xC70C0E16)
                  : const Color(0xFF121216)),
      );
      canvas.drawRRect(
        rr,
        Paint()
          ..color = isNight ? const Color(0x3DFF3B30) : const Color(0x14FFFFFF)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.0,
      );
    }
  }

  void _drawMiddleCard(
      Canvas canvas, double left, double top, double w, double h) {
    final rect = Rect.fromLTWH(left, top, w, h);
    _drawGlassRect(canvas, rect, 22);

    if (livePreview != null) {
      _drawText(
          canvas,
          livePreview!.tag,
          Offset(left + 18, top + 20),
          TextStyle(color: accent, fontSize: 12, fontWeight: FontWeight.w700),
          align: TextAlign.left);
      _drawText(
          canvas,
          livePreview!.badge,
          Offset(left + w - 18, top + 20),
          const TextStyle(
              color: Color(0xFFFF9F0A),
              fontSize: 12,
              fontWeight: FontWeight.w800),
          align: TextAlign.right);
      _drawText(
          canvas,
          livePreview!.title,
          Offset(left + 18, top + 52),
          TextStyle(color: topColor, fontSize: 20, fontWeight: FontWeight.w700),
          align: TextAlign.left);
      _drawText(
          canvas,
          livePreview!.subtitle,
          Offset(left + 18, top + 82),
          TextStyle(color: secColor, fontSize: 12.5),
          align: TextAlign.left);
      return;
    }

    final cards = config.middleCards.isEmpty ? ['diet'] : config.middleCards;
    final id = cards[activeCardIndex % cards.length];
    final int goal =
        config.caloriesGoal == 400 ? 1800 : config.caloriesGoal;

    if (id == 'diet') {
      const vStyle = TextStyle(
          fontFamily: 'SFProRound', fontSize: 21, fontWeight: FontWeight.w600);
      _drawText(canvas, '1240', Offset(left + 18, top + 27),
          vStyle.copyWith(color: topColor),
          align: TextAlign.left);
      final wVal = _measureText('1240', vStyle);
      _drawText(
          canvas,
          ' / $goal kcal',
          Offset(left + 21 + wVal, top + 29),
          const TextStyle(
              fontFamily: 'SFProRound',
              color: Color(0xFF8E8E93),
              fontSize: 12,
              fontWeight: FontWeight.w500),
          align: TextAlign.left);
      canvas.drawRRect(
        RRect.fromRectAndRadius(
            Rect.fromLTWH(left + w - 74, top + 16, 56, 20),
            const Radius.circular(10)),
        Paint()..color = accent.withAlpha(40),
      );
      _drawText(
          canvas,
          '剩 ${math.max(0, goal - 1240)}',
          Offset(left + w - 46, top + 26.5),
          TextStyle(color: accent, fontSize: 11, fontWeight: FontWeight.w700));
      final double bw = w - 36;
      canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(left + 18, top + 50, bw, 5.5),
              const Radius.circular(2.75)),
          Paint()..color = Colors.white.withAlpha(26));
      canvas.drawRRect(
          RRect.fromRectAndRadius(
              Rect.fromLTWH(left + 18, top + 50, bw * 0.35, 5.5),
              const Radius.circular(2.75)),
          Paint()..color = const Color(0xFFFF9F0A));
      canvas.drawRRect(
          RRect.fromRectAndRadius(
              Rect.fromLTWH(left + 18 + bw * 0.365, top + 50, bw * 0.24, 5.5),
              const Radius.circular(2.75)),
          Paint()..color = const Color(0xFF30D158));
      canvas.drawRRect(
          RRect.fromRectAndRadius(
              Rect.fromLTWH(left + 18 + bw * 0.62, top + 50, bw * 0.11, 5.5),
              const Radius.circular(2.75)),
          Paint()..color = const Color(0xFF32ADE6));
      final macros = [
        ('碳 140g', const Color(0xFFFF9F0A), 0.0),
        ('蛋 95g', const Color(0xFF30D158), 82.0),
        ('脂 42g', const Color(0xFF32ADE6), 160.0),
      ];
      for (final (lbl, col, dx) in macros) {
        canvas.drawCircle(
            Offset(left + 21 + dx, top + 80), 2.8, Paint()..color = col);
        _drawText(canvas, lbl, Offset(left + 28 + dx, top + 80),
            TextStyle(color: secColor, fontSize: 11.5),
            align: TextAlign.left);
      }
    } else if (id == 'diet_net') {
      final cols = [
        ['摄入', '1240', topColor],
        ['消耗', '420', const Color(0xFFFF375F)],
        ['净余量', '+560', const Color(0xFF30D158)],
      ];
      for (int i = 0; i < 3; i++) {
        final cx = left + 46 + i * ((w - 92) / 2);
        _drawText(canvas, cols[i][0] as String, Offset(cx, top + 20),
            const TextStyle(color: Color(0xFF8E8E93), fontSize: 11));
        _drawText(
            canvas,
            cols[i][1] as String,
            Offset(cx, top + 43),
            TextStyle(
                fontFamily: 'SFProRound',
                color: cols[i][2] as Color,
                fontSize: 18,
                fontWeight: FontWeight.w600));
        if (i < 2) {
          final divX = cx + (w - 92) / 4;
          canvas.drawLine(
            Offset(divX, top + 18),
            Offset(divX, top + 52),
            Paint()..color = Colors.white.withAlpha(20)..strokeWidth = 1.0,
          );
        }
      }
      canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(left + 18, top + 66, w - 36, 5),
              const Radius.circular(2.5)),
          Paint()..color = Colors.white.withAlpha(26));
      canvas.drawRRect(
          RRect.fromRectAndRadius(
              Rect.fromLTWH(left + 18, top + 66, (w - 36) * 0.55, 5),
              const Radius.circular(2.5)),
          Paint()..color = accent);
      canvas.drawRRect(
          RRect.fromRectAndRadius(
              Rect.fromLTWH(
                  left + 18 + (w - 36) * 0.565, top + 66, (w - 36) * 0.24, 5),
              const Radius.circular(2.5)),
          Paint()..color = const Color(0xFF30D158));
      _drawText(canvas, '含运动预算 2220 kcal', Offset(left + 18, top + 88),
          TextStyle(color: secColor, fontSize: 11),
          align: TextAlign.left);
    } else if (id == 'hr_chart') {
      _drawVectorHeart(canvas, Offset(left + 23, top + 20), 9.5, const Color(0xFFFF375F));
      const bpmStyle = TextStyle(
          fontFamily: 'SFProRound', fontSize: 19, fontWeight: FontWeight.w600);
      _drawText(canvas, '61', Offset(left + 32, top + 19.5),
          bpmStyle.copyWith(color: topColor),
          align: TextAlign.left);
      final wBpm = _measureText('61', bpmStyle);
      _drawText(
          canvas,
          'BPM',
          Offset(left + 35 + wBpm, top + 21.5),
          const TextStyle(
              fontFamily: 'SFProRound',
              color: Color(0xFFFF5E7E),
              fontSize: 10,
              fontWeight: FontWeight.w600),
          align: TextAlign.left);
      _drawText(
          canvas,
          '· 刚才',
          Offset(left + 59 + wBpm, top + 21.5),
          const TextStyle(color: Color(0xFF8E8E93), fontSize: 10),
          align: TextAlign.left);
      _drawText(
          canvas,
          '52–118',
          Offset(left + w - 16, top + 20),
          const TextStyle(
              fontFamily: 'SFProRound',
              color: Color(0xFF8E8E93),
              fontSize: 10.5,
              fontWeight: FontWeight.w600),
          align: TextAlign.right);

      final double chartL = left + 18, chartR = left + w - 36;
      final double chartT = top + 36, chartB = top + 84;
      for (final (lbl, gy) in [
        ('120', chartT),
        ('80', (chartT + chartB) / 2),
        ('50', chartB),
      ]) {
        _drawDashedLine(
            canvas,
            Offset(chartL, gy),
            Offset(chartR, gy),
            2,
            3,
            Paint()
              ..color = Colors.white.withAlpha(20)
              ..strokeWidth = 0.8);
        _drawText(
            canvas,
            lbl,
            Offset(left + w - 16, gy),
            TextStyle(
                fontFamily: 'SFProRound',
                color: Colors.white.withAlpha(87),
                fontSize: 8.5,
                fontWeight: FontWeight.w600),
            align: TextAlign.right);
      }

      const bars = [
        [0.14, 0.20], [0.15, 0.19], [0.18, 0.32], [0.24, 0.44], [0.20, 0.48],
        [0.36, 0.78], [0.42, 0.88], [0.34, 0.68], [0.24, 0.52], [0.18, 0.38],
        [0.22, 0.58], [0.46, 0.92], [0.34, 0.70], [0.26, 0.50], [0.18, 0.36],
        [0.15, 0.22], [0.16, 0.34], [0.22, 0.44], [0.19, 0.38], [0.14, 0.19],
        [0.18, 0.34], [0.20, 0.24],
      ];
      final barPaint = Paint()
        ..strokeWidth = 3.2
        ..strokeCap = StrokeCap.round
        ..shader = const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Color(0xFFFF375F), Color(0xFFB81D40)],
        ).createShader(Rect.fromLTRB(chartL, chartT, chartR, chartB));

      for (int i = 0; i < bars.length; i++) {
        final double bx = chartL + 4 + i * ((chartR - chartL - 8) / (bars.length - 1));
        final double yHi = chartB - bars[i][1] * (chartB - chartT);
        final double yLo = chartB - bars[i][0] * (chartB - chartT);
        if (i == bars.length - 1) {
          canvas.drawCircle(Offset(bx, yHi), 5.5,
              Paint()..color = const Color(0x59FF375F));
          canvas.drawCircle(Offset(bx, yHi), 2.7,
              Paint()..color = const Color(0xFFFF6B8A));
        } else if (bars[i][1] - bars[i][0] < 0.08) {
          canvas.drawCircle(Offset(bx, (yHi + yLo) / 2), 1.8,
              Paint()..color = const Color(0xFFE02850));
        } else {
          canvas.drawLine(Offset(bx, yHi), Offset(bx, yLo), barPaint);
        }
      }

      for (final (t, p) in [
        ('00', 0.0),
        ('06', 0.25),
        ('12', 0.5),
        ('18', 0.75),
        ('现在', 1.0),
      ]) {
        final double ax = chartL + 4 + p * (chartR - chartL - 8);
        _drawText(
          canvas,
          t,
          Offset(ax, top + 95),
          TextStyle(
              color: Colors.white.withAlpha(p == 1.0 ? 140 : 87),
              fontSize: 8.5,
              fontWeight: FontWeight.w500),
          align: p == 1.0
              ? TextAlign.right
              : (p == 0.0 ? TextAlign.left : TextAlign.center),
        );
      }
    } else if (id == 'activity_3') {
      final rCenter = Offset(left + 46, top + 53);
      final rings3 = [
        (28.0, 0.74, const Color(0xFFFA114F)),
        (20.5, 0.82, const Color(0xFF92E82A)),
        (13.0, 0.68, const Color(0xFF00D4FF)),
      ];
      for (final (rad, pct, col) in rings3) {
        canvas.drawCircle(
          rCenter,
          rad,
          Paint()
            ..color = col.withAlpha(48)
            ..style = PaintingStyle.stroke
            ..strokeWidth = 5.4,
        );
        canvas.drawArc(
          Rect.fromCircle(center: rCenter, radius: rad),
          -math.pi / 2,
          math.pi * 2 * pct,
          false,
          Paint()
            ..color = col
            ..style = PaintingStyle.stroke
            ..strokeCap = StrokeCap.round
            ..strokeWidth = 5.4,
        );
      }

      final double rx = left + 90, rw = w - 106;
      final rows = [
        ('活动', '158', '/400 千卡', 0.42, const Color(0xFFFA114F)),
        ('锻炼', '18', '/30 分钟', 0.62, const Color(0xFFA4FA38)),
        ('站立', '8', '/12 小时', 0.68, const Color(0xFF00F5EA)),
      ];
      for (int i = 0; i < 3; i++) {
        final (lbl, val, goalTxt, pct, col) = rows[i];
        final double ry = top + 23 + i * 28.5;
        _drawText(canvas, lbl, Offset(rx, ry),
            TextStyle(color: col, fontSize: 10.5, fontWeight: FontWeight.w700),
            align: TextAlign.left);
        const goalStyle = TextStyle(color: Color(0xFF8E8E93), fontSize: 10);
        final gw = _measureText(goalTxt, goalStyle);
        _drawText(canvas, goalTxt, Offset(rx + rw, ry + 0.5), goalStyle,
            align: TextAlign.right);
        _drawText(
            canvas,
            val,
            Offset(rx + rw - gw - 2, ry),
            TextStyle(
                fontFamily: 'SFProRound',
                color: topColor,
                fontSize: 13.5,
                fontWeight: FontWeight.w600),
            align: TextAlign.right);
        canvas.drawRRect(
          RRect.fromRectAndRadius(
              Rect.fromLTWH(rx, ry + 8.5, rw, 3.2), const Radius.circular(1.6)),
          Paint()..color = Colors.white.withAlpha(26),
        );
        canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(rx, ry + 8.5, rw * pct, 3.2),
              const Radius.circular(1.6)),
          Paint()..color = col,
        );
      }
    } else if (id == 'water') {
      final wx = left + 23, wy = top + 23;
      final drop = Path()
        ..moveTo(wx, wy - 6)
        ..cubicTo(wx + 5, wy, wx + 5, wy + 5.5, wx, wy + 5.5)
        ..cubicTo(wx - 5, wy + 5.5, wx - 5, wy, wx, wy - 6)
        ..close();
      canvas.drawPath(drop, Paint()..color = const Color(0xFF32ADE6));
      _drawText(
          canvas,
          '今日饮水',
          Offset(left + 33, top + 23),
          const TextStyle(
              color: Color(0xFF32ADE6),
              fontSize: 11.5,
              fontWeight: FontWeight.w700),
          align: TextAlign.left);
      const wStyle = TextStyle(
          fontFamily: 'SFProRound', fontSize: 20, fontWeight: FontWeight.w600);
      _drawText(canvas, '$waterMl', Offset(left + 18, top + 53),
          wStyle.copyWith(color: topColor),
          align: TextAlign.left);
      final ww = _measureText('$waterMl', wStyle);
      _drawText(
          canvas,
          ' / ${config.waterGoalMl} ml',
          Offset(left + 21 + ww, top + 55),
          const TextStyle(
              fontFamily: 'SFProRound',
              color: Color(0xFF8E8E93),
              fontSize: 11.5,
              fontWeight: FontWeight.w500),
          align: TextAlign.left);
      canvas.drawRRect(
          RRect.fromRectAndRadius(
              Rect.fromLTWH(left + 18, top + 78, w - 122, 5.5),
              const Radius.circular(2.75)),
          Paint()..color = Colors.white.withAlpha(26));
      final double fillW = (w - 122) *
          (waterMl / math.max(1, config.waterGoalMl)).clamp(0.0, 1.0);
      final barRect = Rect.fromLTWH(left + 18, top + 78, fillW, 5.5);
      canvas.drawRRect(
          RRect.fromRectAndRadius(barRect, const Radius.circular(2.75)),
          Paint()
            ..shader = const LinearGradient(
              colors: [Color(0xFF0A84FF), Color(0xFF5AC8FA)],
            ).createShader(barRect));
      final btn = RRect.fromRectAndRadius(
          Rect.fromLTWH(left + w - 88, top + 27, 70, 52),
          const Radius.circular(16));
      canvas.drawRRect(btn, Paint()..color = const Color(0x3D0A84FF));
      canvas.drawRRect(
          btn,
          Paint()
            ..color = const Color(0x8C5AC8FA)
            ..style = PaintingStyle.stroke
            ..strokeWidth = 1.0);
      _drawText(
          canvas,
          '+250',
          Offset(left + w - 53, top + 45),
          const TextStyle(
              fontFamily: 'SFProRound',
              color: Color(0xFF5AC8FA),
              fontSize: 14,
              fontWeight: FontWeight.w700));
      _drawText(
          canvas,
          '喝一杯',
          Offset(left + w - 53, top + 64),
          const TextStyle(color: Color(0xFFE5F4FF), fontSize: 10.5));
    } else if (id == 'weather_5h') {
      const hrs = ['现在', '15时', '16时', '17时', '18时'];
      const kinds = ['sun', 'partly', 'cloudy', 'rain', 'night'];
      const temps = ['20°', '21°', '19°', '17°', '15°'];
      const vals = [20.0, 21.0, 19.0, 17.0, 15.0];
      final double colW = (w - 28) / 5;
      final xs = List.generate(5, (i) => left + 14 + colW * (i + 0.5));

      canvas.drawRRect(
        RRect.fromRectAndRadius(
            Rect.fromLTWH(xs[0] - colW * 0.44, top + 11, colW * 0.88, h - 22),
            const Radius.circular(12)),
        Paint()..color = Colors.white.withAlpha(19),
      );

      final spark = Path();
      for (int i = 0; i < 5; i++) {
        final py = top + 73 - ((vals[i] - 14) / 8) * 9;
        if (i == 0) spark.moveTo(xs[i], py);
        else spark.lineTo(xs[i], py);
      }
      canvas.drawPath(
        spark,
        Paint()
          ..color = const Color(0x59FFD60A)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.4,
      );

      for (int i = 0; i < 5; i++) {
        final cx = xs[i];
        _drawText(
            canvas,
            hrs[i],
            Offset(cx, top + 22),
            TextStyle(
                color: i == 0 ? Colors.white : secColor,
                fontSize: 10.5,
                fontWeight: i == 0 ? FontWeight.w700 : FontWeight.w500));
        _drawWeatherGlyph(canvas, Offset(cx, top + 48), kinds[i]);
        _drawText(
            canvas,
            temps[i],
            Offset(cx, top + 85),
            TextStyle(
                fontFamily: 'SFProRound',
                color: i == 0 ? Colors.white : topColor,
                fontSize: 13.5,
                fontWeight: i == 0 ? FontWeight.w700 : FontWeight.w600));
      }
    } else if (id == 'sun_arc') {
      canvas.drawLine(
          Offset(left + 18, top + 22),
          Offset(left + 30, top + 22),
          Paint()
            ..color = accent
            ..strokeWidth = 1.4
            ..strokeCap = StrokeCap.round);
      canvas.drawArc(
          Rect.fromCircle(center: Offset(left + 24, top + 22), radius: 3.6),
          math.pi,
          math.pi,
          false,
          Paint()
            ..color = accent
            ..style = PaintingStyle.stroke
            ..strokeWidth = 1.4
            ..strokeCap = StrokeCap.round);
      _drawText(
          canvas,
          '日落',
          Offset(left + 34, top + 20),
          const TextStyle(
              color: Color(0xFF8E8E93),
              fontSize: 11,
              fontWeight: FontWeight.w600),
          align: TextAlign.left);
      _drawText(
          canvas,
          '17:34',
          Offset(left + 60, top + 20),
          TextStyle(
              fontFamily: 'SFProRound',
              color: topColor,
              fontSize: 13.5,
              fontWeight: FontWeight.w600),
          align: TextAlign.left);
      canvas.drawRRect(
        RRect.fromRectAndRadius(
            Rect.fromLTWH(left + w - 92, top + 11, 74, 18),
            const Radius.circular(9)),
        Paint()..color = accent.withAlpha(36),
      );
      _drawText(canvas, '还有 2时14分', Offset(left + w - 55, top + 20),
          TextStyle(color: accent, fontSize: 10.5, fontWeight: FontWeight.w700));

      final double gx0 = left + 20, gx1 = left + w - 20, gw = gx1 - gx0;
      final double hy = top + 66;
      Offset sunPt(double t) {
        final yOff = math.sin(((t - 0.14) / 0.72) * math.pi);
        return Offset(gx0 + t * gw, hy - yOff * 28);
      }

      // Above-horizon golden atmosphere fill
      canvas.save();
      canvas.clipRect(Rect.fromLTWH(gx0, top + 30, gw, hy - (top + 30)));
      final dayFill = Path()..moveTo(gx0, hy);
      for (int i = 0; i <= 60; i++) {
        final p = sunPt(i / 60);
        dayFill.lineTo(p.dx, p.dy);
      }
      dayFill..lineTo(gx1, hy)..close();
      canvas.drawPath(
        dayFill,
        Paint()
          ..shader = const LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [Color(0x57FFB030), Color(0x05FF8C14)],
          ).createShader(Rect.fromLTWH(gx0, top + 36, gw, hy - (top + 36))),
      );
      canvas.restore();

      // Below-horizon twilight fill
      canvas.save();
      canvas.clipRect(Rect.fromLTWH(gx0, hy, gw, 20));
      final nightFill = Path()..moveTo(gx0, hy);
      for (int i = 0; i <= 60; i++) {
        final p = sunPt(i / 60);
        nightFill.lineTo(p.dx, p.dy);
      }
      nightFill..lineTo(gx1, hy)..close();
      canvas.drawPath(nightFill, Paint()..color = const Color(0x384468D2));
      canvas.restore();

      // Dashed horizon
      _drawDashedLine(
          canvas,
          Offset(gx0, hy),
          Offset(gx1, hy),
          3,
          3,
          Paint()
            ..color = Colors.white.withAlpha(56)
            ..strokeWidth = 1.0);

      // Night tails
      for (final (t0, t1) in [(0.0, 0.14), (0.86, 1.0)]) {
        final tail = Path();
        for (int i = 0; i <= 14; i++) {
          final p = sunPt(t0 + (t1 - t0) * (i / 14));
          if (i == 0) tail.moveTo(p.dx, p.dy);
          else tail.lineTo(p.dx, p.dy);
        }
        canvas.drawPath(
            tail,
            Paint()
              ..color = const Color(0x7A6E8AD2)
              ..style = PaintingStyle.stroke
              ..strokeCap = StrokeCap.round
              ..strokeWidth = 1.5);
      }

      // Luminous daytime gradient curve
      final dayArc = Path();
      for (int i = 0; i <= 40; i++) {
        final p = sunPt(0.14 + 0.72 * (i / 40));
        if (i == 0) dayArc.moveTo(p.dx, p.dy);
        else dayArc.lineTo(p.dx, p.dy);
      }
      canvas.drawPath(
        dayArc,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeCap = StrokeCap.round
          ..strokeWidth = 2.2
          ..shader = const LinearGradient(
            colors: [Color(0xFFFF9F0A), Color(0xFFFFD60A), Color(0xFFFF6B1A)],
          ).createShader(Rect.fromLTWH(gx0 + gw * 0.14, top + 34, gw * 0.72, 34)),
      );

      for (final t in [0.14, 0.86]) {
        final p = sunPt(t);
        canvas.drawCircle(
            Offset(p.dx, hy), 2.2, Paint()..color = Colors.white.withAlpha(140));
      }

      // 3-layer optical Sun orb
      final orb = sunPt(0.66);
      canvas.drawCircle(orb, 10.0, Paint()..color = const Color(0x42FFB432));
      canvas.drawCircle(orb, 6.0, Paint()..color = const Color(0xADFFD60A));
      canvas.drawCircle(orb, 3.4, Paint()..color = Colors.white);

      _drawText(
          canvas,
          '↑ 06:51',
          Offset(gx0, top + 90),
          TextStyle(
              fontFamily: 'SFProRound',
              color: Colors.white.withAlpha(138),
              fontSize: 10,
              fontWeight: FontWeight.w500),
          align: TextAlign.left);
      _drawText(
          canvas,
          '↓ 17:34',
          Offset(gx1, top + 90),
          TextStyle(
              fontFamily: 'SFProRound',
              color: Colors.white.withAlpha(138),
              fontSize: 10,
              fontWeight: FontWeight.w500),
          align: TextAlign.right);
    } else if (id == 'calendar') {
      canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(left + 18, top + 20, 3.5, 66),
              const Radius.circular(1.75)),
          Paint()..color = accent);
      _drawText(canvas, '14:30 - 15:30', Offset(left + 31, top + 26),
          TextStyle(fontFamily: 'SFProRound', color: accent, fontSize: 11.5, fontWeight: FontWeight.w700),
          align: TextAlign.left);
      canvas.drawRRect(
        RRect.fromRectAndRadius(
            Rect.fromLTWH(left + w - 76, top + 17, 58, 18),
            const Radius.circular(9)),
        Paint()..color = const Color(0x38FF3B30),
      );
      _drawText(
          canvas,
          '15分钟后',
          Offset(left + w - 47, top + 26.5),
          const TextStyle(
              color: Color(0xFFFF453A), fontSize: 10, fontWeight: FontWeight.w700));
      _drawText(canvas, '项目视觉终审会', Offset(left + 31, top + 53),
          TextStyle(color: topColor, fontSize: 17.5, fontWeight: FontWeight.w700),
          align: TextAlign.left);
      _drawText(canvas, '3F 玻璃会议室 · 准时参会', Offset(left + 31, top + 79),
          TextStyle(color: secColor, fontSize: 11.5),
          align: TextAlign.left);
    } else if (id == 'todo') {
      canvas.drawCircle(
          Offset(left + 26, top + 34),
          7.2,
          Paint()
            ..color = accent
            ..style = PaintingStyle.stroke
            ..strokeWidth = 1.8);
      _drawText(canvas, '申请 vivo 开放平台交互权限', Offset(left + 42, top + 34),
          TextStyle(color: topColor, fontSize: 13.5, fontWeight: FontWeight.w600),
          align: TextAlign.left);
      canvas.drawLine(
        Offset(left + 42, top + 53),
        Offset(left + w - 18, top + 53),
        Paint()..color = Colors.white.withAlpha(20)..strokeWidth = 0.7,
      );
      canvas.drawCircle(
          Offset(left + 26, top + 72),
          7.2,
          Paint()..color = const Color(0xFF30D158));
      final chk = Path()
        ..moveTo(left + 22.8, top + 72.2)
        ..lineTo(left + 25.2, top + 74.6)
        ..lineTo(left + 29.5, top + 69.8);
      canvas.drawPath(
        chk,
        Paint()
          ..color = const Color(0xFF0A0A0D)
          ..style = PaintingStyle.stroke
          ..strokeCap = StrokeCap.round
          ..strokeJoin = StrokeJoin.round
          ..strokeWidth = 1.8,
      );
      _drawText(canvas, '完成饮食日记最新构建验证', Offset(left + 42, top + 72),
          TextStyle(color: secColor, fontSize: 12.5),
          align: TextAlign.left);
    } else if (id == 'countdown') {
      _drawText(canvas, config.countdownTitle, Offset(left + 18, top + 27),
          TextStyle(color: topColor, fontSize: 15.5, fontWeight: FontWeight.w700),
          align: TextAlign.left);
      _drawText(
          canvas,
          '38 天',
          Offset(left + w - 18, top + 27),
          TextStyle(
              fontFamily: 'SFProRound',
              color: accent,
              fontSize: 20,
              fontWeight: FontWeight.w700),
          align: TextAlign.right);
      final double bw = w - 36;
      canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(left + 18, top + 54, bw, 5.5),
              const Radius.circular(2.75)),
          Paint()..color = Colors.white.withAlpha(31));
      canvas.drawRRect(
          RRect.fromRectAndRadius(
              Rect.fromLTWH(left + 18, top + 54, bw * 0.92, 5.5),
              const Radius.circular(2.75)),
          Paint()..color = accent);
      canvas.drawCircle(
          Offset(left + 18 + bw * 0.92, top + 56.75), 4.0, Paint()..color = Colors.white);
      _drawText(canvas, '2026 已过 92% · 剩 27 天', Offset(left + 18, top + 81),
          TextStyle(color: secColor, fontSize: 11),
          align: TextAlign.left);
    } else if (id == 'pomodoro') {
      _drawText(
          canvas,
          '24:18',
          Offset(left + 20, top + 35),
          TextStyle(
              fontFamily: 'SFProRound',
              color: topColor,
              fontSize: 30,
              fontWeight: FontWeight.w600),
          align: TextAlign.left);
      _drawText(canvas, '深度专注中 · 第 2 轮', Offset(left + 20, top + 68),
          TextStyle(color: accent, fontSize: 11.5, fontWeight: FontWeight.w600),
          align: TextAlign.left);
      canvas.drawRRect(
          RRect.fromRectAndRadius(Rect.fromLTWH(left + 20, top + 84, w - 126, 3.5),
              const Radius.circular(1.75)),
          Paint()..color = Colors.white.withAlpha(31));
      canvas.drawRRect(
          RRect.fromRectAndRadius(
              Rect.fromLTWH(left + 20, top + 84, (w - 126) * 0.72, 3.5),
              const Radius.circular(1.75)),
          Paint()..color = accent);
      final btn = RRect.fromRectAndRadius(
          Rect.fromLTWH(left + w - 88, top + 29, 70, 46),
          const Radius.circular(15));
      canvas.drawRRect(btn, Paint()..color = Colors.white.withAlpha(26));
      canvas.drawRRect(
          btn,
          Paint()
            ..color = Colors.white.withAlpha(46)
            ..style = PaintingStyle.stroke
            ..strokeWidth = 0.9);
      canvas.drawRect(Rect.fromLTWH(left + w - 57, top + 41, 2.8, 9),
          Paint()..color = topColor);
      canvas.drawRect(Rect.fromLTWH(left + w - 51.5, top + 41, 2.8, 9),
          Paint()..color = topColor);
      _drawText(canvas, '暂停', Offset(left + w - 53, top + 63),
          TextStyle(color: secColor, fontSize: 10.5, fontWeight: FontWeight.w600));
    } else if (id == 'market') {
      _drawText(canvas, '现货黄金 AU9999', Offset(left + 18, top + 22),
          TextStyle(color: secColor, fontSize: 11),
          align: TextAlign.left);
      _drawText(
          canvas,
          '618.4',
          Offset(left + 18, top + 49),
          TextStyle(
              fontFamily: 'SFProRound',
              color: topColor,
              fontSize: 22,
              fontWeight: FontWeight.w600),
          align: TextAlign.left);
      canvas.drawRRect(
        RRect.fromRectAndRadius(
            Rect.fromLTWH(left + 18, top + 69, 54, 18),
            const Radius.circular(9)),
        Paint()..color = const Color(0x2E30D158),
      );
      _drawText(
          canvas,
          '+1.28%',
          Offset(left + 45, top + 78.5),
          const TextStyle(
              fontFamily: 'SFProRound',
              color: Color(0xFF30D158),
              fontSize: 11,
              fontWeight: FontWeight.w700));
      _drawDashedLine(
        canvas,
        Offset(left + 134, top + 70),
        Offset(left + w - 18, top + 70),
        2,
        3,
        Paint()..color = Colors.white.withAlpha(31)..strokeWidth = 0.8,
      );
      const pts = [0.22, 0.38, 0.31, 0.52, 0.46, 0.74, 0.68, 0.90];
      final line = Path();
      final area = Path();
      double lastX = 0, lastY = 0;
      for (int i = 0; i < pts.length; i++) {
        final px = left + 134 + i * ((w - 152) / (pts.length - 1));
        final py = top + 84 - pts[i] * 54;
        lastX = px;
        lastY = py;
        if (i == 0) {
          line.moveTo(px, py);
          area.moveTo(px, top + 86);
          area.lineTo(px, py);
        } else {
          line.lineTo(px, py);
          area.lineTo(px, py);
        }
      }
      area.lineTo(lastX, top + 86);
      area.close();
      canvas.drawPath(
          area,
          Paint()
            ..shader = LinearGradient(
              begin: Alignment.topCenter,
              end: Alignment.bottomCenter,
              colors: [
                const Color(0xFF30D158).withAlpha(71),
                const Color(0xFF30D158).withAlpha(0),
              ],
            ).createShader(Rect.fromLTWH(left + 134, top + 28, w - 152, 58)));
      canvas.drawPath(
          line,
          Paint()
            ..color = const Color(0xFF30D158)
            ..style = PaintingStyle.stroke
            ..strokeCap = StrokeCap.round
            ..strokeJoin = StrokeJoin.round
            ..strokeWidth = 2.2);
      canvas.drawCircle(
          Offset(lastX, lastY), 4.5, Paint()..color = const Color(0x5930D158));
      canvas.drawCircle(Offset(lastX, lastY), 2.4, Paint()..color = Colors.white);
    } else if (id == 'world_clock') {
      final cols = [
        (config.worldClocks[0], '08:37', '-13h', true),
        (config.worldClocks.length > 1 ? config.worldClocks[1] : '伦敦', '13:37', '-8h', true),
        (config.worldClocks.length > 2 ? config.worldClocks[2] : '东京', '22:37', '+1h', false),
      ];
      for (int i = 0; i < 3; i++) {
        final (city, timeStr, diff, isDay) = cols[i];
        final cx = left + 48 + i * ((w - 96) / 2);
        canvas.drawCircle(
            Offset(cx - 18, top + 24),
            2.5,
            Paint()
              ..color =
                  isDay ? const Color(0xFFFFD60A) : const Color(0xFF64D2FF));
        _drawText(canvas, city, Offset(cx + 4, top + 24),
            TextStyle(color: secColor, fontSize: 12));
        _drawText(
            canvas,
            timeStr,
            Offset(cx, top + 53),
            TextStyle(
                fontFamily: 'SFProRound',
                color: topColor,
                fontSize: 18.5,
                fontWeight: FontWeight.w600));
        _drawText(
            canvas,
            diff,
            Offset(cx, top + 79),
            TextStyle(
                fontFamily: 'SFProRound',
                color: accent,
                fontSize: 11,
                fontWeight: FontWeight.w600));
        if (i < 2) {
          final dx = cx + (w - 96) / 4;
          canvas.drawLine(
            Offset(dx, top + 20),
            Offset(dx, top + 84),
            Paint()..color = Colors.white.withAlpha(20)..strokeWidth = 0.9,
          );
        }
      }
    } else if (id == 'live') {
      final px = left + 24, py = top + 22;
      final plane = Path()
        ..moveTo(px + 6, py)
        ..lineTo(px + 1, py - 1.5)
        ..lineTo(px - 2, py - 6)
        ..lineTo(px - 4, py - 6)
        ..lineTo(px - 2, py - 1.5)
        ..lineTo(px - 5.5, py - 1)
        ..lineTo(px - 7, py - 3)
        ..lineTo(px - 8, py - 3)
        ..lineTo(px - 7, py)
        ..lineTo(px - 8, py + 3)
        ..lineTo(px - 7, py + 3)
        ..lineTo(px - 5.5, py + 1)
        ..lineTo(px - 2, py + 1.5)
        ..lineTo(px - 4, py + 6)
        ..lineTo(px - 2, py + 6)
        ..lineTo(px + 1, py + 1.5)
        ..close();
      canvas.drawPath(plane, Paint()..color = const Color(0xFFFF9F0A));
      _drawText(
          canvas,
          'CA1832 · 登机中',
          Offset(left + 35, top + 22),
          const TextStyle(
              color: Color(0xFFFF9F0A),
              fontSize: 11.5,
              fontWeight: FontWeight.w700),
          align: TextAlign.left);
      canvas.drawRRect(
        RRect.fromRectAndRadius(
            Rect.fromLTWH(left + w - 62, top + 13, 44, 18),
            const Radius.circular(9)),
        Paint()..color = const Color(0x2E30D158),
      );
      _drawText(
          canvas,
          '准点',
          Offset(left + w - 40, top + 22.5),
          const TextStyle(
              color: Color(0xFF30D158),
              fontSize: 10.5,
              fontWeight: FontWeight.w700));
      _drawText(canvas, 'B12 登机口', Offset(left + 18, top + 54),
          TextStyle(color: topColor, fontSize: 19.5, fontWeight: FontWeight.w700),
          align: TextAlign.left);
      _drawText(canvas, '19:40 起飞 · T2 航站楼', Offset(left + 18, top + 82),
          TextStyle(color: secColor, fontSize: 12),
          align: TextAlign.left);
    } else if (id == 'quote') {
      _drawText(
          canvas,
          '“',
          Offset(left + 16, top + 24),
          TextStyle(
              fontFamily: 'Georgia',
              color: accent.withAlpha(85),
              fontSize: 22,
              fontWeight: FontWeight.w700),
          align: TextAlign.left);
      _drawText(
          canvas,
          config.customText,
          Offset(left + 24, top + 41),
          TextStyle(
              fontFamily: 'SFProRound',
              color: topColor,
              fontSize: 17,
              fontWeight: FontWeight.w600),
          align: TextAlign.left);
      _drawText(
          canvas,
          config.customAuthor,
          Offset(left + 24, top + 72),
          TextStyle(fontFamily: 'SFProRound', color: secColor, fontSize: 12),
          align: TextAlign.left);
      for (int i = 0; i < 3; i++) {
        canvas.drawCircle(
          Offset(left + w - 42 + i * 10.0, top + 82),
          2.4,
          Paint()..color = i == 0 ? accent : Colors.white.withAlpha(71),
        );
      }
    } else {
      // lunar
      _drawText(canvas, '十月廿六', Offset(left + 18, top + 38),
          TextStyle(color: topColor, fontSize: 21, fontWeight: FontWeight.w700),
          align: TextAlign.left);
      _drawText(canvas, '丙午年 · 己亥月 · 周五', Offset(left + 18, top + 72),
          TextStyle(color: secColor, fontSize: 11.5),
          align: TextAlign.left);
      final badge = RRect.fromRectAndRadius(
          Rect.fromLTWH(left + w - 82, top + 28, 64, 50),
          const Radius.circular(14));
      canvas.drawRRect(badge, Paint()..color = accent.withAlpha(34));
      canvas.drawRRect(
        badge,
        Paint()
          ..color = accent.withAlpha(85)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 1.0,
      );
      _drawText(canvas, '大雪', Offset(left + w - 50, top + 45),
          TextStyle(color: accent, fontSize: 13, fontWeight: FontWeight.w700));
      _drawText(canvas, '3天后', Offset(left + w - 50, top + 64),
          TextStyle(color: secColor, fontSize: 10.5));
    }
  }

  void _drawBottomRings(Canvas canvas, double cy, double xL, double xR) {
    final rings =
        config.rings.length >= 3 ? config.rings : ['weather', 'battery', 'heart'];
    final xs = [xL, 195.0, xR];
    for (int i = 0; i < 3; i++) {
      _drawOneRing(canvas, Offset(xs[i], cy), rings[i]);
    }
  }

  void _drawOneRing(Canvas canvas, Offset center, String type) {
    if (config.layout == 'solar' || config.layout == 'liquid_glass') {
      canvas.drawCircle(
        center,
        43.2,
        Paint()
          ..color = config.layout == 'liquid_glass'
              ? const Color(0x75060A16)
              : const Color(0x61000000),
      );
    } else if (config.cardSurface == 'glass' &&
        type != 'activity' &&
        type != 'calendar' &&
        type != 'moon') {
      canvas.drawCircle(
        center,
        43.2,
        Paint()
          ..color = isNight ? const Color(0x5C24080A) : const Color(0x0FFFFFFF),
      );
    }

    if (type == 'activity') {
      final cols = isMulti
          ? [const Color(0xFFFA114F), const Color(0xFF92E82A), const Color(0xFF00D4FF)]
          : [accent, accent, accent];
      final radii = [37.5, 29.0, 20.5];
      final pcts = [0.74, 0.86, 0.68];
      for (int i = 0; i < 3; i++) {
        canvas.drawCircle(
            center,
            radii[i],
            Paint()
              ..color = cols[i].withAlpha(48)
              ..style = PaintingStyle.stroke
              ..strokeWidth = 5.6);
        canvas.drawArc(
            Rect.fromCircle(center: center, radius: radii[i]),
            -math.pi / 2,
            math.pi * 2 * pcts[i],
            false,
            Paint()
              ..color = cols[i]
              ..style = PaintingStyle.stroke
              ..strokeCap = StrokeCap.round
              ..strokeWidth = 5.6);
      }
      return;
    }

    if (type == 'calendar') {
      _drawText(
          canvas,
          '周五',
          Offset(center.dx, center.dy - 18),
          TextStyle(
              color: isMulti ? const Color(0xFFFF3B30) : accent,
              fontSize: 12,
              fontWeight: FontWeight.w700));
      _drawText(
          canvas,
          '4',
          Offset(center.dx, center.dy + 10),
          TextStyle(
              fontFamily: 'SFProRound',
              color: topColor,
              fontSize: 31,
              fontWeight: FontWeight.w600));
      return;
    }

    if (type == 'moon') {
      final mc = Offset(center.dx, center.dy - 7);
      canvas.drawCircle(mc, 17.5, Paint()..color = const Color(0xFF24242C));
      final glowCol = isNight ? const Color(0xFFFF3B30) : const Color(0xFFEFECE2);
      canvas.drawArc(Rect.fromCircle(center: mc, radius: 16.5), -math.pi / 2,
          math.pi, true, Paint()..color = glowCol);
      canvas.drawOval(
          Rect.fromCenter(center: mc, width: 12.4, height: 33),
          Paint()..color = glowCol);
      canvas.drawCircle(Offset(mc.dx + 5, mc.dy - 5), 2.5,
          Paint()..color = Colors.black.withAlpha(30));
      canvas.drawCircle(Offset(mc.dx + 8, mc.dy + 4), 1.8,
          Paint()..color = Colors.black.withAlpha(30));
      _drawText(canvas, '盈凸月', Offset(center.dx, center.dy + 26),
          TextStyle(color: secColor, fontSize: 11, fontWeight: FontWeight.w600));
      return;
    }

    const double r = 39.0;
    const double startA = 135 * math.pi / 180;
    const double spanA = 270 * math.pi / 180;

    if ((type == 'weather' || type == 'aqi') && isMulti) {
      final stops = type == 'weather' ? _thermalStops : _aqiStops;
      const segs = 24;
      for (int i = 0; i < segs; i++) {
        final t = i / (segs - 1);
        final pos = t * (stops.length - 1);
        final idx = math.min(stops.length - 2, pos.floor());
        final f = pos - idx;
        final col = Color.lerp(stops[idx], stops[idx + 1], f)!;
        canvas.drawArc(
          Rect.fromCircle(center: center, radius: r),
          startA + spanA * (i / segs),
          spanA * (1.06 / segs),
          false,
          Paint()
            ..color = col
            ..style = PaintingStyle.stroke
            ..strokeCap = StrokeCap.round
            ..strokeWidth = 5.2,
        );
      }
      final double pct = type == 'weather' ? 0.64 : 0.24;
      final dotA = startA + spanA * pct;
      final dotPos = Offset(center.dx + math.cos(dotA) * r, center.dy + math.sin(dotA) * r);
      canvas.drawCircle(dotPos, 5.0, Paint()..color = Colors.black);
      canvas.drawCircle(dotPos, 3.1, Paint()..color = Colors.white);

      _drawText(
          canvas,
          type == 'weather' ? '20' : '38',
          Offset(center.dx, center.dy - 2),
          TextStyle(
              fontFamily: 'SFProRound',
              color: topColor,
              fontSize: 24.5,
              fontWeight: FontWeight.w500));
      _drawText(
          canvas,
          type == 'weather' ? '13  22' : 'AQI',
          Offset(center.dx, center.dy + 31),
          TextStyle(
              color: type == 'weather'
                  ? const Color(0xFFFFD60A)
                  : const Color(0xFF30D158),
              fontSize: 11,
              fontWeight: FontWeight.w700));
      return;
    }

    final meta = StudioCatalog.ringById(type);
    final Color ringCol = isMulti
        ? (type == 'battery' ? const Color(0xFF30D158) : meta.color)
        : accent;
    final double pct = switch (type) {
      'battery' => 0.93,
      'heart' => 0.48,
      'diet' => 0.69,
      'weather' => 0.64,
      'aqi' => 0.24,
      'steps' => 0.97,
      'calories' => 0.64,
      'exercise' => 0.80,
      'stand' => 0.67,
      'uv' => 0.44,
      _ => 0.72,
    };

    canvas.drawArc(
      Rect.fromCircle(center: center, radius: r),
      startA,
      spanA,
      false,
      Paint()
        ..color = Colors.white.withAlpha(33)
        ..style = PaintingStyle.stroke
        ..strokeCap = StrokeCap.round
        ..strokeWidth = 5.2,
    );
    canvas.drawArc(
      Rect.fromCircle(center: center, radius: r),
      startA,
      spanA * pct,
      false,
      Paint()
        ..color = ringCol
        ..style = PaintingStyle.stroke
        ..strokeCap = StrokeCap.round
        ..strokeWidth = 5.2,
    );

    final String valStr = switch (type) {
      'battery' => '93',
      'heart' => '61',
      'diet' => '69%',
      'weather' => '20',
      'aqi' => '38',
      'steps' => '7.8k',
      'calories' => '286',
      'exercise' => '24',
      'stand' => '8',
      'uv' => '2',
      _ => '420',
    };
    _drawText(
        canvas,
        valStr,
        Offset(center.dx, center.dy - 2),
        TextStyle(
            fontFamily: 'SFProRound',
            color: topColor,
            fontSize: 23.5,
            fontWeight: FontWeight.w500));

    // 原厂级底部微标：闪电 / 红心 / 火苗 或对应指标短标签
    if (type == 'battery') {
      final bx = center.dx, by = center.dy + 31;
      final bolt = Path()
        ..moveTo(bx + 1.5, by - 6.5)
        ..lineTo(bx - 4.2, by + 0.5)
        ..lineTo(bx + 0.2, by + 0.5)
        ..lineTo(bx - 1.5, by + 6.5)
        ..lineTo(bx + 4.2, by - 0.5)
        ..lineTo(bx - 0.2, by - 0.5)
        ..close();
      canvas.drawPath(bolt, Paint()..color = ringCol);
    } else if (type == 'heart') {
      _drawVectorHeart(canvas, Offset(center.dx, center.dy + 31), 10.0, ringCol);
    } else if (type == 'diet') {
      final fx = center.dx, fy = center.dy + 31;
      final flame = Path()
        ..moveTo(fx, fy - 6.5)
        ..quadraticBezierTo(fx + 5.5, fy - 1, fx + 3.8, fy + 4.2)
        ..quadraticBezierTo(fx, fy + 7, fx - 3.8, fy + 4.2)
        ..quadraticBezierTo(fx - 5.5, fy - 1, fx, fy - 6.5)
        ..close();
      canvas.drawPath(flame, Paint()..color = ringCol);
    } else {
      final String bottomLabel = switch (type) {
        'weather' => '13  22',
        'aqi' => 'AQI',
        'steps' => '步数',
        'calories' => '千卡',
        'exercise' => '分钟',
        'stand' => '小时',
        'uv' => 'UV',
        _ => meta.name,
      };
      _drawText(
          canvas,
          bottomLabel,
          Offset(center.dx, center.dy + 31),
          TextStyle(color: ringCol, fontSize: 11, fontWeight: FontWeight.w700));
    }
  }

  void _drawDashedLine(
      Canvas canvas, Offset p1, Offset p2, double dash, double gap, Paint paint) {
    final dx = p2.dx - p1.dx, dy = p2.dy - p1.dy;
    final len = math.sqrt(dx * dx + dy * dy);
    if (len <= 0) return;
    final ux = dx / len, uy = dy / len;
    double d = 0;
    while (d < len) {
      final double end = math.min(len, d + dash);
      canvas.drawLine(
        Offset(p1.dx + ux * d, p1.dy + uy * d),
        Offset(p1.dx + ux * end, p1.dy + uy * end),
        paint,
      );
      d += dash + gap;
    }
  }

  void _drawVectorHeart(
      Canvas canvas, Offset center, double size, Color color) {
    final s = size / 10.0;
    final cx = center.dx, cy = center.dy;
    final heart = Path()
      ..moveTo(cx, cy + 4.2 * s)
      ..cubicTo(cx - 5.6 * s, cy + 0.5 * s, cx - 5.5 * s, cy - 4.2 * s,
          cx - 2.0 * s, cy - 4.2 * s)
      ..cubicTo(cx - 0.5 * s, cy - 4.2 * s, cx, cy - 2.6 * s, cx, cy - 2.6 * s)
      ..cubicTo(cx, cy - 2.6 * s, cx + 0.5 * s, cy - 4.2 * s, cx + 2.0 * s,
          cy - 4.2 * s)
      ..cubicTo(cx + 5.5 * s, cy - 4.2 * s, cx + 5.6 * s, cy + 0.5 * s, cx,
          cy + 4.2 * s)
      ..close();
    canvas.drawPath(heart, Paint()..color = color);
  }

  void _drawCloudShape(
      Canvas canvas, Offset center, double scale, Shader shader) {
    final path = Path()
      ..addOval(Rect.fromCircle(center: const Offset(-4.2, 1.5), radius: 4.2))
      ..addOval(Rect.fromCircle(center: const Offset(0.4, -1.6), radius: 5.2))
      ..addOval(Rect.fromCircle(center: const Offset(4.8, 1.5), radius: 3.8))
      ..addRect(const Rect.fromLTWH(-4.2, 0.5, 9.0, 5.2));
    canvas.save();
    canvas.translate(center.dx, center.dy);
    canvas.scale(scale, scale);
    canvas.drawPath(path, Paint()..shader = shader);
    canvas.restore();
  }

  void _drawWeatherGlyph(Canvas canvas, Offset c, String kind) {
    if (kind == 'sun') {
      final orbRect = Rect.fromCircle(center: c, radius: 4.8);
      canvas.drawCircle(
        c,
        4.8,
        Paint()
          ..shader = const RadialGradient(
            center: Alignment(-0.25, -0.25),
            colors: [Color(0xFFFFF29C), Color(0xFFFFD60A), Color(0xFFFF9F0A)],
            stops: [0.0, 0.6, 1.0],
          ).createShader(orbRect),
      );
      final rayP = Paint()
        ..color = const Color(0xFFFFD60A)
        ..strokeWidth = 1.45
        ..strokeCap = StrokeCap.round;
      for (int i = 0; i < 8; i++) {
        final a = (i * math.pi) / 4;
        canvas.drawLine(
          Offset(c.dx + math.cos(a) * 6.8, c.dy + math.sin(a) * 6.8),
          Offset(c.dx + math.cos(a) * 9.0, c.dy + math.sin(a) * 9.0),
          rayP,
        );
      }
    } else if (kind == 'partly') {
      final sc = Offset(c.dx + 4.0, c.dy - 3.5);
      canvas.drawCircle(
        sc,
        4.0,
        Paint()
          ..shader = const RadialGradient(
            colors: [Color(0xFFFFE770), Color(0xFFFF9F0A)],
          ).createShader(Rect.fromCircle(center: sc, radius: 4.0)),
      );
      _drawCloudShape(
        canvas,
        Offset(c.dx - 1.2, c.dy + 1.8),
        0.92,
        const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Color(0xFFF5F5FA), Color(0xFFB8B8C2)],
        ).createShader(const Rect.fromLTWH(-10, -7, 20, 14)),
      );
    } else if (kind == 'cloudy') {
      _drawCloudShape(
        canvas,
        Offset(c.dx, c.dy + 0.5),
        1.0,
        const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Color(0xFFE2E2EA), Color(0xFF8E8E98)],
        ).createShader(const Rect.fromLTWH(-10, -7, 20, 14)),
      );
    } else if (kind == 'rain') {
      _drawCloudShape(
        canvas,
        Offset(c.dx, c.dy - 1.5),
        0.92,
        const LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [Color(0xFFD4D8E2), Color(0xFF8890A0)],
        ).createShader(const Rect.fromLTWH(-10, -7, 20, 14)),
      );
      final rp = Paint()
        ..color = const Color(0xFF32ADE6)
        ..strokeWidth = 1.45
        ..strokeCap = StrokeCap.round;
      for (final (dx, dy) in [(-3.8, 4.6), (0.2, 5.6), (4.2, 4.6)]) {
        canvas.drawLine(
            Offset(c.dx + dx, c.dy + dy),
            Offset(c.dx + dx - 1.5, c.dy + dy + 3.8),
            rp);
      }
    } else {
      final moon = Path.combine(
        PathOperation.difference,
        Path()..addOval(Rect.fromCircle(center: Offset(c.dx - 1, c.dy), radius: 5.8)),
        Path()..addOval(Rect.fromCircle(center: Offset(c.dx + 2.2, c.dy - 1.8), radius: 4.9)),
      );
      canvas.drawPath(moon, Paint()..color = const Color(0xFFFFD60A));
      final sx = c.dx + 5.8, sy = c.dy - 4.8;
      final star = Path()
        ..moveTo(sx, sy - 2.6)
        ..lineTo(sx + 0.8, sy - 0.8)
        ..lineTo(sx + 2.6, sy)
        ..lineTo(sx + 0.8, sy + 0.8)
        ..lineTo(sx, sy + 2.6)
        ..lineTo(sx - 0.8, sy + 0.8)
        ..lineTo(sx - 2.6, sy)
        ..lineTo(sx - 0.8, sy - 0.8)
        ..close();
      canvas.drawPath(star, Paint()..color = const Color(0xFFFFE875));
    }
  }

  double _measureText(String text, TextStyle style) {
    final tp = TextPainter(
      text: TextSpan(text: text, style: style),
      textDirection: TextDirection.ltr,
      maxLines: 1,
    )..layout();
    return tp.width;
  }

  void _drawRotated(
      Canvas canvas, String txt, Offset pos, double rad, Color col) {
    canvas.save();
    canvas.translate(pos.dx, pos.dy);
    canvas.rotate(rad);
    _drawText(canvas, txt, Offset.zero,
        TextStyle(color: col, fontSize: 11, fontWeight: FontWeight.w600));
    canvas.restore();
  }

  void _drawText(
    Canvas canvas,
    String text,
    Offset pos,
    TextStyle style, {
    TextAlign align = TextAlign.center,
  }) {
    final tp = TextPainter(
      text: TextSpan(text: text, style: style),
      textDirection: TextDirection.ltr,
      maxLines: 1,
      ellipsis: '…',
    )..layout();
    double dx = pos.dx;
    if (align == TextAlign.center) dx -= tp.width / 2;
    else if (align == TextAlign.right) dx -= tp.width;
    tp.paint(canvas, Offset(dx, pos.dy - tp.height / 2));
  }

  @override
  bool shouldRepaint(covariant _WatchFacePainter oldDelegate) => true;
}
