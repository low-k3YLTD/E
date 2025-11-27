package com.horseracepredictorapp.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

private val DarkColorScheme = darkColorScheme(
    primary = PrimaryGold,
    onPrimary = DarkBackground,
    primaryContainer = PrimaryGoldDark,
    onPrimaryContainer = PrimaryGold,
    secondary = SecondaryGray,
    onSecondary = DarkBackground,
    secondaryContainer = SecondaryGrayDark,
    onSecondaryContainer = SecondaryGray,
    tertiary = AccentBlue,
    onTertiary = DarkBackground,
    tertiaryContainer = AccentBlueDark,
    onTertiaryContainer = AccentBlue,
    error = ErrorRed,
    onError = DarkBackground,
    errorContainer = ErrorRedDark,
    onErrorContainer = ErrorRed,
    background = DarkBackground,
    onBackground = LightText,
    surface = SurfaceDark,
    onSurface = LightText,
    surfaceVariant = SurfaceVariantDark,
    onSurfaceVariant = SecondaryGray,
    outline = SecondaryGray,
    outlineVariant = SecondaryGrayDark,
    scrim = Color.Black
)

private val LightColorScheme = lightColorScheme(
    primary = PrimaryGold,
    onPrimary = Color.White,
    primaryContainer = PrimaryGoldLight,
    onPrimaryContainer = PrimaryGold,
    secondary = SecondaryGray,
    onSecondary = Color.White,
    secondaryContainer = SecondaryGrayLight,
    onSecondaryContainer = SecondaryGray,
    tertiary = AccentBlue,
    onTertiary = Color.White,
    tertiaryContainer = AccentBlueLight,
    onTertiaryContainer = AccentBlue,
    error = ErrorRed,
    onError = Color.White,
    errorContainer = ErrorRedLight,
    onErrorContainer = ErrorRed,
    background = LightBackground,
    onBackground = DarkText,
    surface = Color.White,
    onSurface = DarkText,
    surfaceVariant = SurfaceVariantLight,
    onSurfaceVariant = SecondaryGray,
    outline = SecondaryGray,
    outlineVariant = SecondaryGrayLight,
    scrim = Color.Black
)

@Composable
fun HorseRacePredictorTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    content: @Composable () -> Unit
) {
    val colorScheme = when {
        darkTheme -> DarkColorScheme
        else -> LightColorScheme
    }

    MaterialTheme(
        colorScheme = colorScheme,
        typography = Typography,
        content = content
    )
}

