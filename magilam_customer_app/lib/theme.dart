import 'package:flutter/material.dart';

class AppColors {
  // Brand Warm Palette (Magilam Signature Theme)
  static const sandalBackground = Color(0xFFF5F2E8);
  static const sandalBeige = Color(0xFFFFF9EC);
  static const sandalBeigeLight = Color(0xFFFFFDF7);
  static const sandalLight = Color(0xFFFEFBF3);
  static const sandalDark = Color(0xFFE5DECC);
  static const mossGreen = Color(0xFF7BA03C);
  static const mossGreenDark = Color(0xFF5A7A2E);
  static const orangeAccent = Color(0xFFFF8C42);
  static const orangeLight = Color(0xFFFFF2EB);
  static const textDark = Color(0xFF2E2E2E);
  static const textSecondary = Color(0xFF757575);
  static const shimmerBase = Color(0xFFE0E0E0);
  static const shimmerHighlight = Color(0xFFF5F5F5);
  static const dividerColor = Color(0xFFE0E0E0);
  static const surfaceWhite = Colors.white;

  // Dark Theme Colors
  static const darkBackground = Color(0xFF1E1E1E);
  static const darkCard = Color(0xFF2C2C2C);
  static const darkText = Color(0xFFF5F5F5);
  static const darkTextSecondary = Color(0xFFB0B0B0);
}

// Full Light Theme (Consistent Sandal & Moss Green Branding)
final ThemeData lightTheme = ThemeData(
  useMaterial3: true,
  brightness: Brightness.light,
  primaryColor: AppColors.mossGreen,
  scaffoldBackgroundColor: AppColors.sandalBackground,
  cardColor: Colors.white,
  canvasColor: AppColors.sandalBackground,
  colorScheme: ColorScheme.fromSeed(
    seedColor: AppColors.mossGreen,
    brightness: Brightness.light,
    primary: AppColors.mossGreen,
    onPrimary: Colors.white,
    surface: Colors.white,
    surfaceTint: Colors.transparent, // Disable M3 tint that darkens cards
    onSurface: AppColors.textDark,
  ),
  elevatedButtonTheme: ElevatedButtonThemeData(
    style: ElevatedButton.styleFrom(
      backgroundColor: AppColors.mossGreen,
      foregroundColor: Colors.white, // Strictly WHITE text for buttons
      textStyle: const TextStyle(
        fontWeight: FontWeight.bold,
        fontSize: 16,
        color: Colors.white,
      ),
    ),
  ),
  cardTheme: CardThemeData(
    color: Colors.white,
    surfaceTintColor: Colors.transparent,
    elevation: 2,
    shadowColor: Colors.black.withOpacity(0.1),
    margin: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(15),
    ),
  ),
  appBarTheme: const AppBarTheme(
    backgroundColor: AppColors.mossGreen,
    foregroundColor: Colors.white,
    elevation: 0,
    centerTitle: false,
    iconTheme: IconThemeData(color: Colors.white),
  ),
  dividerTheme: const DividerThemeData(
    color: AppColors.dividerColor,
    thickness: 1,
  ),
  textTheme: const TextTheme(
    bodyLarge: TextStyle(color: AppColors.textDark),
    bodyMedium: TextStyle(color: AppColors.textDark),
    titleMedium: TextStyle(color: AppColors.textDark, fontWeight: FontWeight.w600),
  ),
);

// Full Dark Theme
final ThemeData darkThemeData = ThemeData(
  useMaterial3: true,
  brightness: Brightness.dark,
  primaryColor: AppColors.mossGreen,
  scaffoldBackgroundColor: AppColors.darkBackground,
  cardColor: AppColors.darkCard,
  canvasColor: AppColors.darkBackground,
  colorScheme: ColorScheme.fromSeed(
    seedColor: AppColors.mossGreen,
    brightness: Brightness.dark,
    primary: AppColors.mossGreen,
    onPrimary: Colors.white,
    surface: AppColors.darkCard,
    surfaceTint: Colors.transparent,
    onSurface: AppColors.darkText,
  ),
  elevatedButtonTheme: ElevatedButtonThemeData(
    style: ElevatedButton.styleFrom(
      backgroundColor: AppColors.mossGreen,
      foregroundColor: Colors.white, // Strictly WHITE text for buttons
      textStyle: const TextStyle(
        fontWeight: FontWeight.bold,
        fontSize: 16,
        color: Colors.white,
      ),
    ),
  ),
  cardTheme: CardThemeData(
    color: AppColors.darkCard,
    surfaceTintColor: Colors.transparent,
    elevation: 2,
    margin: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(15),
    ),
  ),
  appBarTheme: const AppBarTheme(
    backgroundColor: Color(0xFF252525),
    foregroundColor: Colors.white,
    elevation: 0,
    centerTitle: false,
    iconTheme: IconThemeData(color: Colors.white),
  ),
  dividerTheme: const DividerThemeData(
    color: Color(0xFF404040),
    thickness: 1,
  ),
  textTheme: const TextTheme(
    bodyLarge: TextStyle(color: AppColors.darkText),
    bodyMedium: TextStyle(color: AppColors.darkTextSecondary),
    titleMedium: TextStyle(color: AppColors.darkText, fontWeight: FontWeight.w600),
  ),
);

ThemeData appTheme = lightTheme;
