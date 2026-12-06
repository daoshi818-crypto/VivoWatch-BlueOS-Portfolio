import 'dart:ui';
import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../theme/apple_hig_tokens.dart';

/// Tactile Apple-style press feedback wrapper with spring scale down (0.97)
/// and light haptic feedback, preserving >= 44pt accessibility touch targets.
class ApplePressScale extends StatefulWidget {
  final Widget child;
  final VoidCallback? onTap;
  final VoidCallback? onLongPress;
  final double pressedScale;
  final BorderRadius? borderRadius;
  final String? semanticsLabel;

  const ApplePressScale({
    super.key,
    required this.child,
    this.onTap,
    this.onLongPress,
    this.pressedScale = 0.97,
    this.borderRadius,
    this.semanticsLabel,
  });

  @override
  State<ApplePressScale> createState() => _ApplePressScaleState();
}

class _ApplePressScaleState extends State<ApplePressScale> {
  bool _pressed = false;

  void _setPressed(bool v) {
    if (_pressed == v) return;
    setState(() => _pressed = v);
  }

  @override
  Widget build(BuildContext context) {
    final enabled = widget.onTap != null || widget.onLongPress != null;
    Widget content = AnimatedScale(
      scale: _pressed && enabled ? widget.pressedScale : 1.0,
      duration: AppleHigMetrics.fastDuration,
      curve: AppleHigMetrics.springCurve,
      child: AnimatedOpacity(
        opacity: enabled ? (_pressed ? 0.88 : 1.0) : 0.45,
        duration: AppleHigMetrics.fastDuration,
        child: widget.child,
      ),
    );

    if (widget.semanticsLabel != null) {
      content = Semantics(
        button: enabled,
        enabled: enabled,
        label: widget.semanticsLabel,
        child: content,
      );
    }

    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTapDown: enabled ? (_) => _setPressed(true) : null,
      onTapCancel: enabled ? () => _setPressed(false) : null,
      onTapUp: enabled ? (_) => _setPressed(false) : null,
      onTap: widget.onTap == null
          ? null
          : () {
              HapticFeedback.selectionClick();
              widget.onTap!();
            },
      onLongPress: widget.onLongPress == null
          ? null
          : () {
              HapticFeedback.mediumImpact();
              widget.onLongPress!();
            },
      child: content,
    );
  }
}

/// Frosted Glass Navigation / Dock bar following Apple HIG materials.
class AppleGlassSurface extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;
  final BorderRadius? borderRadius;
  final bool showBottomBorder;
  final bool showTopBorder;
  final double blurSigma;

  const AppleGlassSurface({
    super.key,
    required this.child,
    this.padding = EdgeInsets.zero,
    this.borderRadius,
    this.showBottomBorder = false,
    this.showTopBorder = false,
    this.blurSigma = 22,
  });

  @override
  Widget build(BuildContext context) {
    final c = AppleHigColors.of(context);
    final br = borderRadius ?? BorderRadius.zero;
    return ClipRRect(
      borderRadius: br,
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: blurSigma, sigmaY: blurSigma),
        child: Container(
          padding: padding,
          decoration: BoxDecoration(
            color: c.glassFill,
            borderRadius: br,
            border: borderRadius != null
                ? Border.all(color: c.glassBorder, width: 0.75)
                : Border(
                    bottom: showBottomBorder
                        ? BorderSide(color: c.separator, width: 0.5)
                        : BorderSide.none,
                    top: showTopBorder
                        ? BorderSide(color: c.separator, width: 0.5)
                        : BorderSide.none,
                  ),
          ),
          child: child,
        ),
      ),
    );
  }
}

/// Elevated Apple Surface Card with subtle hairline border and soft ambient shadow.
class AppleCard extends StatelessWidget {
  final Widget child;
  final EdgeInsetsGeometry padding;
  final EdgeInsetsGeometry? margin;
  final Color? color;
  final Color? borderColor;
  final double borderWidth;
  final double radius;
  final bool elevated;

  const AppleCard({
    super.key,
    required this.child,
    this.padding = const EdgeInsets.all(16),
    this.margin,
    this.color,
    this.borderColor,
    this.borderWidth = 0.75,
    this.radius = AppleHigMetrics.radiusCard,
    this.elevated = true,
  });

  @override
  Widget build(BuildContext context) {
    final c = AppleHigColors.of(context);
    return AnimatedContainer(
      duration: AppleHigMetrics.standardDuration,
      curve: AppleHigMetrics.smoothCurve,
      margin: margin,
      padding: padding,
      decoration: BoxDecoration(
        color: color ?? c.secondarySurface,
        borderRadius: BorderRadius.circular(radius),
        border: Border.all(
          color: borderColor ?? c.separator,
          width: borderWidth,
        ),
        boxShadow: elevated
            ? [
                BoxShadow(
                  color: c.shadowColor,
                  blurRadius: c.isDark ? 18 : 20,
                  offset: const Offset(0, 6),
                ),
              ]
            : null,
      ),
      child: child,
    );
  }
}

/// Apple HIG Inset Grouped List container with hairline inset dividers.
class AppleInsetGroup extends StatelessWidget {
  final List<Widget> children;
  final EdgeInsetsGeometry? margin;

  const AppleInsetGroup({
    super.key,
    required this.children,
    this.margin,
  });

  @override
  Widget build(BuildContext context) {
    final c = AppleHigColors.of(context);
    final items = <Widget>[];
    for (var i = 0; i < children.length; i++) {
      items.add(children[i]);
      if (i < children.length - 1) {
        items.add(
          Divider(
            height: 0.5,
            thickness: 0.5,
            indent: 16,
            endIndent: 0,
            color: c.separator,
          ),
        );
      }
    }
    return AppleCard(
      padding: EdgeInsets.zero,
      margin: margin,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(AppleHigMetrics.radiusCard),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: items,
        ),
      ),
    );
  }
}

/// Section header with Apple HIG visual hierarchy and optional trailing action.
class AppleSectionHeader extends StatelessWidget {
  final String title;
  final String? subtitle;
  final String? eyebrow;
  final Widget? trailing;
  final EdgeInsetsGeometry padding;

  const AppleSectionHeader({
    super.key,
    required this.title,
    this.subtitle,
    this.eyebrow,
    this.trailing,
    this.padding = const EdgeInsets.only(top: 12, bottom: 10),
  });

  @override
  Widget build(BuildContext context) {
    final c = AppleHigColors.of(context);
    return Padding(
      padding: padding,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                if (eyebrow != null) ...[
                  Text(
                    eyebrow!.toUpperCase(),
                    style: AppleHigText.caption2(c).copyWith(
                      letterSpacing: 0.8,
                      color: c.tertiaryLabel,
                    ),
                  ),
                  const SizedBox(height: 2),
                ],
                Text(title, style: AppleHigText.title3(c)),
                if (subtitle != null) ...[
                  const SizedBox(height: 3),
                  Text(subtitle!, style: AppleHigText.footnote(c)),
                ],
              ],
            ),
          ),
          if (trailing != null) ...[
            const SizedBox(width: 12),
            trailing!,
          ],
        ],
      ),
    );
  }
}

enum AppleButtonStyle { filled, tinted, gray, plain, destructive }

/// Apple HIG compliant button supporting all 5 native styles, >= 44pt tap target,
/// press scale micro-interaction, loading state, and WCAG AA contrast.
class AppleButton extends StatelessWidget {
  final String label;
  final IconData? icon;
  final VoidCallback? onPressed;
  final AppleButtonStyle style;
  final Color? accent;
  final bool loading;
  final bool compact;
  final bool expand;

  const AppleButton({
    super.key,
    required this.label,
    this.icon,
    this.onPressed,
    this.style = AppleButtonStyle.filled,
    this.accent,
    this.loading = false,
    this.compact = false,
    this.expand = false,
  });

  @override
  Widget build(BuildContext context) {
    final c = AppleHigColors.of(context);
    final baseAccent = accent ?? c.systemOrange;
    final readable = c.readableAccent(baseAccent);

    final Color bg;
    final Color fg;
    switch (style) {
      case AppleButtonStyle.filled:
        bg = baseAccent;
        fg = c.onAccentFill(baseAccent);
        break;
      case AppleButtonStyle.tinted:
        bg = baseAccent.withAlpha(c.isDark ? 44 : 28);
        fg = readable;
        break;
      case AppleButtonStyle.gray:
        bg = c.fillPrimary;
        fg = c.label;
        break;
      case AppleButtonStyle.plain:
        bg = Colors.transparent;
        fg = readable;
        break;
      case AppleButtonStyle.destructive:
        bg = c.systemRed.withAlpha(c.isDark ? 46 : 24);
        fg = c.systemRed;
        break;
    }

    final minHeight = compact ? 38.0 : AppleHigMetrics.minTapTarget;
    final hPad = compact ? 14.0 : 18.0;

    return ApplePressScale(
      onTap: loading ? null : onPressed,
      semanticsLabel: label,
      child: ConstrainedBox(
        constraints: BoxConstraints(
          minHeight: minHeight,
          minWidth: expand ? double.infinity : AppleHigMetrics.minTapTarget,
        ),
        child: Container(
          padding: EdgeInsets.symmetric(horizontal: hPad, vertical: compact ? 8 : 10),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(AppleHigMetrics.radiusPill),
          ),
          child: Row(
            mainAxisSize: expand ? MainAxisSize.max : MainAxisSize.min,
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              if (loading) ...[
                SizedBox(
                  width: 15,
                  height: 15,
                  child: CircularProgressIndicator(
                    strokeWidth: 2,
                    color: fg,
                  ),
                ),
                const SizedBox(width: 8),
              ] else if (icon != null) ...[
                Icon(icon, size: compact ? 15 : 17, color: fg),
                const SizedBox(width: 6),
              ],
              Flexible(
                child: Text(
                  label,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    color: fg,
                    fontSize: compact ? 13 : 14.5,
                    fontWeight: FontWeight.w600,
                    letterSpacing: -0.1,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Circular 44x44pt Apple icon button for navigation bars and toolbars.
class AppleIconButton extends StatelessWidget {
  final IconData icon;
  final String tooltip;
  final VoidCallback? onPressed;
  final Color? color;
  final bool highlighted;

  const AppleIconButton({
    super.key,
    required this.icon,
    required this.tooltip,
    this.onPressed,
    this.color,
    this.highlighted = false,
  });

  @override
  Widget build(BuildContext context) {
    final c = AppleHigColors.of(context);
    final fg = color ?? (highlighted ? c.systemOrange : c.label);
    return Tooltip(
      message: tooltip,
      child: ApplePressScale(
        onTap: onPressed,
        semanticsLabel: tooltip,
        child: Container(
          width: AppleHigMetrics.minTapTarget,
          height: AppleHigMetrics.minTapTarget,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: highlighted
                ? fg.withAlpha(c.isDark ? 42 : 24)
                : c.fillSecondary,
            shape: BoxShape.circle,
          ),
          child: Icon(icon, size: 19, color: fg),
        ),
      ),
    );
  }
}

/// Apple-style rounded status pill with optional live indicator dot.
class AppleStatusPill extends StatelessWidget {
  final String text;
  final Color? dotColor;
  final IconData? icon;
  final Color? accent;
  final VoidCallback? onTap;

  const AppleStatusPill({
    super.key,
    required this.text,
    this.dotColor,
    this.icon,
    this.accent,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final c = AppleHigColors.of(context);
    final content = Container(
      constraints: const BoxConstraints(minHeight: 32),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: accent != null
            ? accent!.withAlpha(c.isDark ? 36 : 22)
            : c.fillSecondary,
        borderRadius: BorderRadius.circular(AppleHigMetrics.radiusPill),
        border: Border.all(
          color: accent != null ? accent!.withAlpha(90) : c.separator,
          width: 0.75,
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (dotColor != null) ...[
            Container(
              width: 7,
              height: 7,
              decoration: BoxDecoration(
                color: dotColor,
                shape: BoxShape.circle,
                boxShadow: [
                  BoxShadow(
                    color: dotColor!.withAlpha(120),
                    blurRadius: 6,
                  ),
                ],
              ),
            ),
            const SizedBox(width: 7),
          ] else if (icon != null) ...[
            Icon(
              icon,
              size: 14,
              color: accent != null ? c.readableAccent(accent!) : c.secondaryLabel,
            ),
            const SizedBox(width: 6),
          ],
          Flexible(
            child: Text(
              text,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: AppleHigText.caption1(c).copyWith(
                color: accent != null ? c.readableAccent(accent!) : c.label,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
    if (onTap == null) return content;
    return ApplePressScale(onTap: onTap, child: content);
  }
}

/// Interactive Cupertino-style Inset Row with trailing CupertinoSwitch.
class AppleSwitchRow extends StatelessWidget {
  final String title;
  final String? subtitle;
  final IconData? icon;
  final Color? iconBg;
  final bool value;
  final ValueChanged<bool>? onChanged;
  final Color? activeColor;

  const AppleSwitchRow({
    super.key,
    required this.title,
    this.subtitle,
    this.icon,
    this.iconBg,
    required this.value,
    required this.onChanged,
    this.activeColor,
  });

  @override
  Widget build(BuildContext context) {
    final c = AppleHigColors.of(context);
    final enabled = onChanged != null;
    return Opacity(
      opacity: enabled ? 1.0 : 0.48,
      child: ConstrainedBox(
        constraints: const BoxConstraints(minHeight: 56),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
          child: Row(
            children: [
              if (icon != null) ...[
                Container(
                  width: 32,
                  height: 32,
                  decoration: BoxDecoration(
                    color: iconBg ?? c.systemOrange,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Icon(icon, size: 18, color: Colors.white),
                ),
                const SizedBox(width: 12),
              ],
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(title, style: AppleHigText.headline(c).copyWith(fontSize: 15)),
                    if (subtitle != null) ...[
                      const SizedBox(height: 2),
                      Text(subtitle!, style: AppleHigText.caption1(c)),
                    ],
                  ],
                ),
              ),
              const SizedBox(width: 12),
              CupertinoSwitch(
                value: value,
                activeTrackColor: activeColor ?? c.systemGreen,
                onChanged: onChanged == null
                    ? null
                    : (v) {
                        HapticFeedback.selectionClick();
                        onChanged!(v);
                      },
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Apple-style Pill Chip with >= 38pt height and crisp active border & spring transition.
class AppleSelectChip extends StatelessWidget {
  final String label;
  final bool selected;
  final Color accent;
  final IconData? icon;
  final Color? dotColor;
  final bool compact;
  final VoidCallback onTap;

  const AppleSelectChip({
    super.key,
    required this.label,
    required this.selected,
    required this.accent,
    this.icon,
    this.dotColor,
    this.compact = false,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final c = AppleHigColors.of(context);
    final readable = c.readableAccent(accent);
    return ApplePressScale(
      onTap: onTap,
      semanticsLabel: label,
      child: AnimatedContainer(
        duration: AppleHigMetrics.fastDuration,
        curve: AppleHigMetrics.springCurve,
        constraints: BoxConstraints(minHeight: compact ? 36 : 38),
        padding: EdgeInsets.symmetric(
          horizontal: compact ? 10 : 14,
          vertical: compact ? 6 : 8,
        ),
        decoration: BoxDecoration(
          color: selected
              ? accent.withAlpha(c.isDark ? 44 : 26)
              : c.fillSecondary,
          borderRadius: BorderRadius.circular(AppleHigMetrics.radiusPill),
          border: Border.all(
            color: selected ? accent : c.separator,
            width: selected ? 1.4 : 0.75,
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            if (dotColor != null) ...[
              Container(
                width: 9,
                height: 9,
                decoration: BoxDecoration(
                  color: dotColor,
                  shape: BoxShape.circle,
                ),
              ),
              const SizedBox(width: 7),
            ] else if (icon != null) ...[
              Icon(
                icon,
                size: compact ? 14 : 15,
                color: selected ? readable : c.secondaryLabel,
              ),
              SizedBox(width: compact ? 4 : 6),
            ],
            Text(
              label,
              style: TextStyle(
                fontSize: compact ? 12 : 13,
                fontWeight: selected ? FontWeight.w600 : FontWeight.w500,
                color: selected ? readable : c.label,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Apple-style filled rounded TextField with focus ring, clear button & label.
class AppleTextField extends StatefulWidget {
  final TextEditingController controller;
  final String label;
  final String? placeholder;
  final String? helperText;
  final IconData? prefixIcon;
  final int? maxLength;
  final ValueChanged<String>? onChanged;
  final Color? accent;

  const AppleTextField({
    super.key,
    required this.controller,
    required this.label,
    this.placeholder,
    this.helperText,
    this.prefixIcon,
    this.maxLength,
    this.onChanged,
    this.accent,
  });

  @override
  State<AppleTextField> createState() => _AppleTextFieldState();
}

class _AppleTextFieldState extends State<AppleTextField> {
  final FocusNode _focus = FocusNode();
  bool _focused = false;

  @override
  void initState() {
    super.initState();
    _focus.addListener(() {
      if (mounted) setState(() => _focused = _focus.hasFocus);
    });
  }

  @override
  void dispose() {
    _focus.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final c = AppleHigColors.of(context);
    final accent = widget.accent ?? c.systemBlue;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(left: 4, bottom: 6),
          child: Text(widget.label, style: AppleHigText.caption1(c)),
        ),
        AnimatedContainer(
          duration: AppleHigMetrics.fastDuration,
          decoration: BoxDecoration(
            color: c.fillTertiary,
            borderRadius: BorderRadius.circular(AppleHigMetrics.radiusInner),
            border: Border.all(
              color: _focused ? accent : c.separator,
              width: _focused ? 1.6 : 0.75,
            ),
          ),
          child: Row(
            children: [
              if (widget.prefixIcon != null) ...[
                const SizedBox(width: 12),
                Icon(
                  widget.prefixIcon,
                  size: 18,
                  color: _focused ? c.readableAccent(accent) : c.secondaryLabel,
                ),
              ],
              Expanded(
                child: TextField(
                  controller: widget.controller,
                  focusNode: _focus,
                  maxLength: widget.maxLength,
                  style: AppleHigText.body(c),
                  decoration: InputDecoration(
                    hintText: widget.placeholder,
                    hintStyle: AppleHigText.body(c).copyWith(color: c.tertiaryLabel),
                    counterText: '',
                    border: InputBorder.none,
                    contentPadding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 12,
                    ),
                  ),
                  onChanged: (v) {
                    setState(() {});
                    widget.onChanged?.call(v);
                  },
                ),
              ),
              if (widget.controller.text.isNotEmpty)
                IconButton(
                  tooltip: '清空输入',
                  icon: Icon(
                    CupertinoIcons.clear_circled_solid,
                    size: 18,
                    color: c.tertiaryLabel,
                  ),
                  onPressed: () {
                    widget.controller.clear();
                    setState(() {});
                    widget.onChanged?.call('');
                  },
                ),
            ],
          ),
        ),
        if (widget.helperText != null) ...[
          const SizedBox(height: 5),
          Padding(
            padding: const EdgeInsets.only(left: 4),
            child: Text(widget.helperText!, style: AppleHigText.caption2(c)),
          ),
        ],
      ],
    );
  }
}
