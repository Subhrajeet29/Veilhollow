package com.example.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.VolumeOff
import androidx.compose.material.icons.automirrored.rounded.VolumeUp
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Explore
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.ui.theme.LanternAmber
import com.example.ui.theme.MistMuted
import com.example.ui.theme.MistTeal
import com.example.ui.theme.MoonSilver
import com.example.ui.theme.NightAbyss
import com.example.ui.theme.SlateBorder
import com.example.ui.theme.SlateGlass

/**
 * Cinematic title screen floating cleanly over the live 3D orbiting Veilhollow valley.
 */
@Composable
fun TitleOverlay(
    hasSavedProgress: Boolean,
    audioEnabled: Boolean,
    onContinue: () -> Unit,
    onNewGame: () -> Unit,
    onToggleAudio: () -> Unit,
) {
    val pulse by rememberInfiniteTransition(label = "titleGlow").animateFloat(
        initialValue = 0.72f,
        targetValue = 1.0f,
        animationSpec = infiniteRepeatable(
            animation = tween(2800, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "glowAlpha",
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.verticalGradient(
                    colorStops = arrayOf(
                        0.0f to NightAbyss.copy(alpha = 0.56f),
                        0.32f to Color.Transparent,
                        0.68f to Color.Transparent,
                        1.0f to NightAbyss.copy(alpha = 0.84f),
                    )
                )
            )
            .windowInsetsPadding(WindowInsets.safeDrawing)
            .padding(horizontal = 24.dp, vertical = 20.dp),
    ) {
        // Subtle top-right audio toggle
        Surface(
            color = SlateGlass,
            shape = RoundedCornerShape(50),
            border = BorderStroke(1.dp, SlateBorder),
            modifier = Modifier.align(Alignment.TopEnd),
        ) {
            IconButton(
                onClick = onToggleAudio,
                modifier = Modifier.testTag("title_audio_toggle"),
            ) {
                Icon(
                    imageVector = if (audioEnabled) {
                        Icons.AutoMirrored.Rounded.VolumeUp
                    } else {
                        Icons.AutoMirrored.Rounded.VolumeOff
                    },
                    contentDescription = stringResource(R.string.cd_mute_button),
                    tint = MoonSilver,
                    modifier = Modifier.size(22.dp),
                )
            }
        }

        // Floating title block in upper third leaving the central 3D Astral Gate unobstructed
        Column(
            modifier = Modifier
                .align(Alignment.TopCenter)
                .padding(top = 44.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.alpha(pulse),
            ) {
                Box(
                    modifier = Modifier
                        .size(28.dp, 1.dp)
                        .background(MistTeal.copy(alpha = 0.65f)),
                )
                Icon(
                    imageVector = Icons.Rounded.AutoAwesome,
                    contentDescription = null,
                    tint = LanternAmber,
                    modifier = Modifier.size(16.dp),
                )
                Box(
                    modifier = Modifier
                        .size(28.dp, 1.dp)
                        .background(MistTeal.copy(alpha = 0.65f)),
                )
            }
            Spacer(modifier = Modifier.height(10.dp))
            Text(
                text = "VEILHOLLOW",
                style = MaterialTheme.typography.displayLarge.copy(
                    fontSize = 40.sp,
                    letterSpacing = 7.sp,
                ),
                color = MoonSilver,
                textAlign = TextAlign.Center,
            )
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = stringResource(R.string.title_tagline),
                style = MaterialTheme.typography.bodyMedium.copy(letterSpacing = 0.8.sp),
                color = MistTeal.copy(alpha = 0.9f),
                textAlign = TextAlign.Center,
            )
        }

        // Bottom CTA cluster
        AnimatedVisibility(
            visible = true,
            enter = fadeIn(tween(500)),
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .padding(bottom = 18.dp),
        ) {
            Column(
                modifier = Modifier.widthIn(max = 320.dp).fillMaxWidth(),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Button(
                    onClick = if (hasSavedProgress) onContinue else onNewGame,
                    colors = ButtonDefaults.buttonColors(
                        containerColor = LanternAmber,
                        contentColor = NightAbyss,
                    ),
                    shape = RoundedCornerShape(16.dp),
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(54.dp)
                        .testTag(if (hasSavedProgress) "continue_button" else "enter_mist_button"),
                ) {
                    Icon(
                        imageVector = if (hasSavedProgress) Icons.Rounded.PlayArrow else Icons.Rounded.Explore,
                        contentDescription = null,
                        modifier = Modifier.size(20.dp),
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = if (hasSavedProgress) {
                            stringResource(R.string.action_continue)
                        } else {
                            stringResource(R.string.action_enter)
                        },
                        style = MaterialTheme.typography.labelLarge,
                    )
                }

                if (hasSavedProgress) {
                    OutlinedButton(
                        onClick = onNewGame,
                        border = BorderStroke(1.dp, SlateBorder),
                        colors = ButtonDefaults.outlinedButtonColors(
                            containerColor = SlateGlass,
                            contentColor = MoonSilver,
                        ),
                        shape = RoundedCornerShape(16.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp)
                            .testTag("new_journey_button"),
                    ) {
                        Text(
                            text = stringResource(R.string.action_new_journey),
                            style = MaterialTheme.typography.labelLarge,
                        )
                    }
                }

                Text(
                    text = stringResource(R.string.settings_controls_hint),
                    style = MaterialTheme.typography.labelSmall,
                    color = MistMuted.copy(alpha = 0.85f),
                    textAlign = TextAlign.Center,
                )
            }
        }
    }
}
