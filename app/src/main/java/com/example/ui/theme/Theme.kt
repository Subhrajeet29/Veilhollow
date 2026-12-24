package com.example.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp

private val VeilhollowColorScheme = darkColorScheme(
    primary = LanternAmber,
    onPrimary = NightAbyss,
    primaryContainer = LanternAmberContainer,
    onPrimaryContainer = LanternAmberGlow,
    secondary = MistTeal,
    onSecondary = NightAbyss,
    secondaryContainer = MistTealContainer,
    onSecondaryContainer = MistTealSoft,
    tertiary = DawnGold,
    onTertiary = NightAbyss,
    background = NightAbyss,
    onBackground = MoonSilver,
    surface = TwilightDeep,
    onSurface = MoonSilver,
    surfaceVariant = SlateSurface,
    onSurfaceVariant = MistMuted,
    surfaceContainerHigh = SlateSurfaceHigh,
    outline = SlateBorder,
    outlineVariant = SlateBorder,
    error = CrimsonWhisper,
    onError = NightAbyss,
)

private val VeilhollowShapes = Shapes(
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(24.dp),
)

@Composable
fun VeilhollowTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = VeilhollowColorScheme,
        typography = AppTypography,
        shapes = VeilhollowShapes,
        content = content,
    )
}
