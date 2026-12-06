import 'package:flutter/material.dart';
import 'screens/studio_home_screen.dart';
import 'theme/apple_hig_tokens.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const WatchfaceStudioApp());
}

class WatchfaceStudioApp extends StatefulWidget {
  const WatchfaceStudioApp({super.key});

  @override
  State<WatchfaceStudioApp> createState() => _WatchfaceStudioAppState();
}

class _WatchfaceStudioAppState extends State<WatchfaceStudioApp> {
  ThemeMode _themeMode = ThemeMode.dark;

  void _toggleThemeMode() {
    setState(() {
      _themeMode =
          _themeMode == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark;
    });
  }

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'vivo自定义表盘',
      debugShowCheckedModeBanner: false,
      themeMode: _themeMode,
      theme: AppleHigTheme.build(Brightness.light),
      darkTheme: AppleHigTheme.build(Brightness.dark),
      home: StudioHomeScreen(
        initialDarkMode: _themeMode == ThemeMode.dark,
        onThemeModeChanged: (isDark) {
          if ((_themeMode == ThemeMode.dark) != isDark) {
            _toggleThemeMode();
          }
        },
      ),
    );
  }
}
