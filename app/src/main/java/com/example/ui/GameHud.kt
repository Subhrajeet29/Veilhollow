package com.example.ui

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.slideInVertically
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.MenuBook
import androidx.compose.material.icons.automirrored.rounded.VolumeOff
import androidx.compose.material.icons.automirrored.rounded.VolumeUp
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Backpack
import androidx.compose.material.icons.rounded.Build
import androidx.compose.material.icons.rounded.Diamond
import androidx.compose.material.icons.rounded.DirectionsRun
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.Flare
import androidx.compose.material.icons.rounded.GpsFixed
import androidx.compose.material.icons.rounded.KeyboardArrowUp
import androidx.compose.material.icons.rounded.LocalFireDepartment
import androidx.compose.material.icons.rounded.LockOpen
import androidx.compose.material.icons.rounded.Map
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.Phishing
import androidx.compose.material.icons.rounded.Restaurant
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.Spa
import androidx.compose.material.icons.rounded.Terrain
import androidx.compose.material.icons.rounded.Warning
import androidx.compose.material.icons.rounded.WaterDrop
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.game.GameUiState
import com.example.game.InteractType
import com.example.game.WorldData
import com.example.ui.theme.CrimsonWhisper
import com.example.ui.theme.DawnGold
import com.example.ui.theme.LanternAmber
import com.example.ui.theme.MistMuted
import com.example.ui.theme.MistTeal
import com.example.ui.theme.MoonSilver
import com.example.ui.theme.NightAbyss
import com.example.ui.theme.SlateBorder
import com.example.ui.theme.SlateGlass
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.sin

@Composable
fun GameHud(
    state: GameUiState,
    onJoystickChange: (Float, Float) -> Unit,
    onLookDrag: (Float, Float) -> Unit,
    onInteract: () -> Unit,
    onJump: () -> Unit,
    onToggleSprint: () -> Unit,
    onBeaconPulse: () -> Unit,
    onOpenCodex: () -> Unit,
    onOpenPack: () -> Unit,
    onOpenMap: () -> Unit,
    onToggleAudio: () -> Unit,
    onOpenPause: () -> Unit,
) {
    val heartPulse by rememberInfiniteTransition(label = "horrorPulse").animateFloat(
        initialValue = 0.6f,
        targetValue = 1.0f,
        animationSpec = infiniteRepeatable(tween(520), RepeatMode.Reverse),
        label = "horrorAlpha",
    )

    BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
        val isNarrow = maxWidth < 500.dp

        // Right-side look drag surface
        Box(
            modifier = Modifier
                .fillMaxHeight()
                .fillMaxWidth(0.62f)
                .align(Alignment.CenterEnd)
                .pointerInput(Unit) {
                    detectDragGestures { change, dragAmount ->
                        change.consume()
                        onLookDrag(dragAmount.x, dragAmount.y)
                    }
                },
        )

        // Subtle cool water tint when wading in the piranha-filled lake
        if (state.inWater) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(
                        Brush.radialGradient(
                            colorStops = arrayOf(
                                0.42f to Color.Transparent,
                                1.0f to Color(0xFF0E687A).copy(alpha = 0.28f),
                            )
                        )
                    ),
            )
        }

        // Pulsing crimson horror / piranha bite / low-health edge vignette
        val lowVitalThreat = if (state.health < 30f) ((30f - state.health) / 30f) * 0.65f else 0f
        val combinedThreat = maxOf(state.wardenThreatLevel, state.piranhaThreatLevel * 0.92f, state.hurtFlash, lowVitalThreat)
        if (combinedThreat > 0.05f) {
            val alpha = (combinedThreat * 0.58f * heartPulse).coerceIn(0f, 0.72f)
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(
                        Brush.radialGradient(
                            colorStops = arrayOf(
                                0.36f to Color.Transparent,
                                1.0f to Color(0xFFB51722).copy(alpha = alpha),
                            )
                        )
                    ),
            )
        }

        // Dynamic center diamond reticle
        val hasTarget = state.interactPrompt != null
        val reticleScale by rememberInfiniteTransition(label = "reticle").animateFloat(
            initialValue = 0.9f, targetValue = 1.15f,
            animationSpec = infiniteRepeatable(tween(900), RepeatMode.Reverse), label = "rScale",
        )
        Canvas(modifier = Modifier.size(28.dp).align(Alignment.Center)) {
            val c = Offset(size.width / 2f, size.height / 2f)
            val rad = if (hasTarget) 6.5.dp.toPx() * reticleScale else 3.2.dp.toPx()
            val col = when (state.interactPrompt?.type) {
                InteractType.RELIC -> LanternAmber
                InteractType.SHARD -> Color(0xFF66F4FF)
                InteractType.SANCTUARY_GATE -> DawnGold
                InteractType.OSSUARY_MONOLITH -> Color(0xFFD5E1E8)
                InteractType.LORE -> MistTeal
                InteractType.HUNT_ANIMAL -> Color(0xFFFF9B6A)
                InteractType.DRINK_WATER -> Color(0xFF4CE0FF)
                InteractType.COLLECT_TOOL -> DawnGold
                InteractType.FORAGE_HERB -> Color(0xFF6BEBA0)
                InteractType.FISH -> Color(0xFF56D8F4)
                InteractType.CAMPFIRE -> Color(0xFFFF9F4B)
                InteractType.RING_BELL -> DawnGold
                InteractType.STACK_CAIRN -> Color(0xFF9DE8A8)
                null -> MoonSilver.copy(alpha = 0.45f)
            }
            val d = Path().apply {
                moveTo(c.x, c.y - rad); lineTo(c.x + rad, c.y)
                lineTo(c.x, c.y + rad); lineTo(c.x - rad, c.y); close()
            }
            drawPath(d, col, style = Stroke(width = if (hasTarget) 1.8.dp.toPx() else 1.2.dp.toPx()))
            if (hasTarget) drawCircle(col.copy(alpha = 0.85f), radius = 1.8.dp.toPx(), center = c)
        }

        Box(
            modifier = Modifier
                .fillMaxSize()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(horizontal = 14.dp, vertical = 10.dp),
        ) {
            Column(
                modifier = Modifier.align(Alignment.TopCenter).fillMaxWidth(),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    // Counter pill: Relics + Shards (tapping opens Codex!)
                    Surface(
                        color = SlateGlass,
                        shape = RoundedCornerShape(50),
                        border = BorderStroke(1.dp, if (state.gateUnlocked) DawnGold.copy(0.7f) else SlateBorder),
                        modifier = Modifier.clickable(onClick = onOpenCodex).testTag("counters_pill"),
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 11.dp, vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                Icon(Icons.Rounded.AutoAwesome, null, tint = if (state.gateUnlocked) DawnGold else LanternAmber, modifier = Modifier.size(15.dp))
                                Text("${state.relicsCollected}/${state.totalRelics}", style = MaterialTheme.typography.labelMedium, color = MoonSilver)
                            }
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                                Icon(Icons.Rounded.Diamond, null, tint = Color(0xFF66F4FF), modifier = Modifier.size(13.dp))
                                Text("${state.shardsCollected}/${state.totalShards}", style = MaterialTheme.typography.labelMedium, color = Color(0xFF9BEFFF))
                            }
                        }
                    }

                    if (!isNarrow) {
                        CompassRibbon(
                            state = state,
                            modifier = Modifier.weight(1f).padding(horizontal = 14.dp),
                        )
                    }

                    // Action icon cluster (48.dp touch targets!)
                    Surface(
                        color = SlateGlass,
                        shape = RoundedCornerShape(50),
                        border = BorderStroke(1.dp, SlateBorder),
                    ) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            IconButton(onClick = onOpenCodex, modifier = Modifier.testTag("journal_button")) {
                                Icon(Icons.AutoMirrored.Rounded.MenuBook, stringResource(R.string.cd_journal_button), tint = MoonSilver, modifier = Modifier.size(20.dp))
                            }
                            val packCount = state.poulticeCount + state.tonicCount + state.salveCount + state.rawFoodCount
                            IconButton(onClick = onOpenPack, modifier = Modifier.testTag("pack_button")) {
                                Box(contentAlignment = Alignment.Center) {
                                    Icon(
                                        Icons.Rounded.Backpack,
                                        "Field Pack",
                                        tint = if (packCount > 0) DawnGold else MoonSilver,
                                        modifier = Modifier.size(20.dp),
                                    )
                                    if (packCount > 0) {
                                        Box(
                                            modifier = Modifier
                                                .align(Alignment.TopEnd)
                                                .size(8.dp)
                                                .clip(CircleShape)
                                                .background(Color(0xFF6BEBA0)),
                                        )
                                    }
                                }
                            }
                            IconButton(onClick = onOpenMap, modifier = Modifier.testTag("map_button")) {
                                Icon(Icons.Rounded.Map, stringResource(R.string.cd_map_button), tint = MistTeal, modifier = Modifier.size(20.dp))
                            }
                            IconButton(onClick = onToggleAudio, modifier = Modifier.testTag("audio_button")) {
                                Icon(
                                    if (state.settings.audioEnabled) Icons.AutoMirrored.Rounded.VolumeUp else Icons.AutoMirrored.Rounded.VolumeOff,
                                    stringResource(R.string.cd_mute_button), tint = MoonSilver, modifier = Modifier.size(20.dp),
                                )
                            }
                            IconButton(onClick = onOpenPause, modifier = Modifier.testTag("pause_button")) {
                                Icon(Icons.Rounded.Pause, stringResource(R.string.cd_pause_button), tint = MoonSilver, modifier = Modifier.size(20.dp))
                            }
                        }
                    }
                }

                if (isNarrow) {
                    CompassRibbon(state = state, modifier = Modifier.fillMaxWidth(0.92f))
                }

                // Live horror warning badge when Hollow Warden closes in!
                AnimatedVisibility(visible = state.wardenActive && state.wardenDistance < 26f && !state.wardenStunned) {
                    Surface(
                        color = Color(0xFF3E0A10).copy(alpha = 0.85f),
                        shape = RoundedCornerShape(50),
                        border = BorderStroke(1.dp, CrimsonWhisper.copy(alpha = heartPulse)),
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 5.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Icon(Icons.Rounded.Warning, null, tint = Color(0xFFFF666B), modifier = Modifier.size(15.dp))
                            Text(
                                text = "HOLLOW WARDEN · ${state.wardenDistance.toInt()}m · Pulse to stun!",
                                style = MaterialTheme.typography.labelSmall,
                                color = Color(0xFFFFC5C7),
                            )
                        }
                    }
                }

                // Live warning badge when piranhas hunt the player near or in water!
                AnimatedVisibility(visible = state.piranhaAlert) {
                    Surface(
                        color = Color(0xFF470D12).copy(alpha = 0.88f),
                        shape = RoundedCornerShape(50),
                        border = BorderStroke(1.dp, Color(0xFFFF595E).copy(alpha = heartPulse)),
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 14.dp, vertical = 5.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Icon(Icons.Rounded.Warning, null, tint = Color(0xFFFF7A7D), modifier = Modifier.size(15.dp))
                            Text(
                                text = "PIRANHA SWARM · Leave water or Echo Pulse!",
                                style = MaterialTheme.typography.labelSmall,
                                color = Color(0xFFFFD0D2),
                            )
                        }
                    }
                }

                // Active Amber Ward Tonic buff indicator
                AnimatedVisibility(visible = state.piranhaWardSeconds > 0f) {
                    Surface(
                        color = Color(0xFF0E333B).copy(alpha = 0.86f),
                        shape = RoundedCornerShape(50),
                        border = BorderStroke(1.dp, Color(0xFF4FE3FF).copy(alpha = 0.72f)),
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 4.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(5.dp),
                        ) {
                            Icon(Icons.Rounded.Shield, null, tint = Color(0xFF4FE3FF), modifier = Modifier.size(14.dp))
                            Text(
                                text = "WARD TONIC · ${state.piranhaWardSeconds.toInt()}s",
                                style = MaterialTheme.typography.labelSmall,
                                color = Color(0xFFBDFBFF),
                            )
                        }
                    }
                }

                AnimatedVisibility(
                    visible = state.statusBanner != null,
                    enter = fadeIn(tween(260)) + slideInVertically { -it / 2 },
                    exit = fadeOut(tween(420)),
                ) {
                    Surface(
                        color = NightAbyss.copy(alpha = 0.66f),
                        shape = RoundedCornerShape(50),
                        border = BorderStroke(1.dp, MistTeal.copy(alpha = 0.28f)),
                    ) {
                        Text(
                            text = state.statusBanner.orEmpty(),
                            style = MaterialTheme.typography.labelMedium,
                            color = MoonSilver.copy(alpha = 0.94f),
                            modifier = Modifier.padding(horizontal = 16.dp, vertical = 6.dp),
                        )
                    }
                }
            }

            // Compact live radar minimap + Health, Hunger & Water survival bars!
            Row(
                modifier = Modifier
                    .align(Alignment.TopStart)
                    .padding(top = if (isNarrow) 98.dp else 54.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                MiniRadar(
                    state = state,
                    modifier = Modifier
                        .clickable(onClick = onOpenMap)
                        .testTag("minimap_radar"),
                )
                SurvivalVitalsPanel(
                    health = state.health,
                    hunger = state.hunger,
                    hydration = state.hydration,
                    pulse = heartPulse,
                    modifier = Modifier.testTag("survival_vitals_panel"),
                )
            }

            // Contextual glowing interaction prompt
            AnimatedVisibility(
                visible = state.interactPrompt != null,
                enter = fadeIn(tween(180)) + scaleIn(spring(stiffness = 380f), initialScale = 0.9f),
                exit = fadeOut(tween(160)),
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .padding(bottom = if (isNarrow) 150.dp else 94.dp),
            ) {
                val prompt = state.interactPrompt
                if (prompt != null) {
                    val accent = when (prompt.type) {
                        InteractType.RELIC -> LanternAmber
                        InteractType.SHARD -> Color(0xFF66F4FF)
                        InteractType.OSSUARY_MONOLITH -> if (prompt.isReady) Color(0xFFE0ECEF) else MistMuted
                        InteractType.SANCTUARY_GATE -> if (prompt.isReady) DawnGold else MistMuted
                        InteractType.LORE -> MistTeal
                        InteractType.HUNT_ANIMAL -> Color(0xFFFF9B6A)
                        InteractType.DRINK_WATER -> Color(0xFF4CE0FF)
                        InteractType.COLLECT_TOOL -> DawnGold
                        InteractType.FORAGE_HERB -> Color(0xFF6BEBA0)
                        InteractType.FISH -> Color(0xFF56D8F4)
                        InteractType.CAMPFIRE -> Color(0xFFFF9F4B)
                        InteractType.RING_BELL -> DawnGold
                        InteractType.STACK_CAIRN -> Color(0xFF9DE8A8)
                    }
                    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Button(
                            onClick = onInteract,
                            colors = ButtonDefaults.buttonColors(containerColor = accent, contentColor = NightAbyss),
                            shape = RoundedCornerShape(50),
                            modifier = Modifier.height(52.dp).testTag("interact_button"),
                        ) {
                            Icon(
                                imageVector = when (prompt.type) {
                                    InteractType.RELIC -> Icons.Rounded.AutoAwesome
                                    InteractType.SHARD -> Icons.Rounded.Diamond
                                    InteractType.OSSUARY_MONOLITH -> Icons.Rounded.LockOpen
                                    InteractType.SANCTUARY_GATE -> Icons.Rounded.Flare
                                    InteractType.LORE -> Icons.AutoMirrored.Rounded.MenuBook
                                    InteractType.HUNT_ANIMAL -> Icons.Rounded.GpsFixed
                                    InteractType.DRINK_WATER -> Icons.Rounded.WaterDrop
                                    InteractType.COLLECT_TOOL -> Icons.Rounded.Build
                                    InteractType.FORAGE_HERB -> Icons.Rounded.Spa
                                    InteractType.FISH -> Icons.Rounded.Phishing
                                    InteractType.CAMPFIRE -> Icons.Rounded.LocalFireDepartment
                                    InteractType.RING_BELL -> Icons.Rounded.NotificationsActive
                                    InteractType.STACK_CAIRN -> Icons.Rounded.Terrain
                                },
                                contentDescription = null, modifier = Modifier.size(18.dp),
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(prompt.label, style = MaterialTheme.typography.labelLarge)
                        }
                        Surface(
                            color = NightAbyss.copy(alpha = 0.7f),
                            shape = RoundedCornerShape(50),
                        ) {
                            Text(
                                text = prompt.subtitle,
                                style = MaterialTheme.typography.labelSmall,
                                color = accent.copy(alpha = 0.95f),
                                modifier = Modifier.padding(horizontal = 12.dp, vertical = 3.dp),
                            )
                        }
                    }
                }
            }

            // Left virtual joystick
            VirtualJoystick(
                onVectorChange = onJoystickChange,
                modifier = Modifier.align(Alignment.BottomStart).padding(start = 8.dp, bottom = 10.dp),
            )

            // Right action cluster: Echo Pulse/Beacon, Sprint, Jump
            Column(
                modifier = Modifier.align(Alignment.BottomEnd).padding(end = 6.dp, bottom = 10.dp),
                horizontalAlignment = Alignment.End,
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                    val ready = state.beaconCooldownFraction <= 0.01f
                    Surface(
                        color = if (ready) LanternAmber.copy(alpha = 0.24f) else SlateGlass,
                        shape = CircleShape,
                        border = BorderStroke(1.5.dp, if (ready) LanternAmber.copy(0.88f) else SlateBorder),
                        modifier = Modifier.size(54.dp).clip(CircleShape).clickable(enabled = ready, onClick = onBeaconPulse).testTag("beacon_button"),
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(Icons.Rounded.Flare, stringResource(R.string.cd_lantern_button), tint = if (ready) LanternAmber else MistMuted.copy(0.45f), modifier = Modifier.size(24.dp))
                        }
                    }

                    Surface(
                        color = if (state.isSprinting) MistTeal.copy(alpha = 0.28f) else SlateGlass,
                        shape = CircleShape,
                        border = BorderStroke(1.5.dp, if (state.isSprinting) MistTeal else SlateBorder),
                        modifier = Modifier.size(52.dp).clip(CircleShape).clickable(onClick = onToggleSprint).testTag("sprint_button"),
                    ) {
                        Box(contentAlignment = Alignment.Center) {
                            Icon(Icons.Rounded.DirectionsRun, stringResource(R.string.cd_sprint_button), tint = if (state.isSprinting) MistTeal else MoonSilver, modifier = Modifier.size(22.dp))
                        }
                    }
                }
                Surface(
                    color = SlateGlass,
                    shape = CircleShape,
                    border = BorderStroke(1.5.dp, SlateBorder),
                    modifier = Modifier.size(62.dp).clip(CircleShape).clickable(onClick = onJump).testTag("jump_button"),
                ) {
                    Box(contentAlignment = Alignment.Center) {
                        Icon(Icons.Rounded.KeyboardArrowUp, stringResource(R.string.cd_jump_button), tint = MoonSilver, modifier = Modifier.size(30.dp))
                    }
                }
            }
        }
    }
}

@Composable
private fun MiniRadar(state: GameUiState, modifier: Modifier = Modifier) {
    Surface(
        color = NightAbyss.copy(alpha = 0.62f),
        shape = CircleShape,
        border = BorderStroke(1.dp, if (state.wardenThreatLevel > 0.2f) CrimsonWhisper else SlateBorder),
        modifier = modifier.size(74.dp),
    ) {
        Canvas(modifier = Modifier.fillMaxSize().padding(6.dp)) {
            val c = Offset(size.width / 2f, size.height / 2f)
            val rad = size.minDimension / 2f
            val range = 52f // meters shown around player
            val cosY = cos(state.player.yaw); val sinY = sin(state.player.yaw)

            fun worldToRadar(wx: Float, wz: Float): Offset {
                val dx = wx - state.player.x; val dz = wz - state.player.z
                // Rotate into player-forward-up radar frame
                val rx = dx * cosY - dz * sinY
                val rz = dx * sinY + dz * cosY
                val sx = (rx / range).coerceIn(-0.92f, 0.92f) * rad
                val sy = (rz / range).coerceIn(-0.92f, 0.92f) * rad
                return Offset(c.x + sx, c.y + sy)
            }

            drawCircle(MistTeal.copy(alpha = 0.18f), radius = rad * 0.55f, center = c, style = Stroke(1.dp.toPx()))
            // Sanctuary dot
            drawCircle(if (state.gateUnlocked) DawnGold else MistTeal, radius = 3.dp.toPx(), center = worldToRadar(0f, 0f))
            // Undiscovered Echo Relics
            for (relic in WorldData.relics) {
                if (relic.id in state.discoveredRelicIds) continue
                drawCircle(Color(relic.colorHex), radius = 3.2.dp.toPx(), center = worldToRadar(relic.x, relic.z))
            }
            // Nearby undiscovered Echo Shards
            for (shard in WorldData.shards) {
                if (shard.id in state.discoveredShardIds) continue
                drawCircle(Color(0xFF66F4FF), radius = 1.9.dp.toPx(), center = worldToRadar(shard.x, shard.z))
            }
            // Nearby wild animals (soft amber hunting pips)
            for (animal in state.visibleAnimals) {
                drawCircle(Color(0xFFFFC188).copy(alpha = 0.85f), radius = 2.0.dp.toPx(), center = worldToRadar(animal.x, animal.z))
            }
            // Fresh drinking spring basins (bright cyan)
            for (spring in WorldData.waterSprings) {
                drawCircle(Color(0xFF42DCFF), radius = 2.4.dp.toPx(), center = worldToRadar(spring.x, spring.z))
            }
            // Hollow Warden crimson blip
            if (state.wardenActive) {
                drawCircle(Color(0xFFFF3A44), radius = 4.2.dp.toPx(), center = worldToRadar(state.wardenX, state.wardenZ))
            }
            // Player arrow center
            drawCircle(MoonSilver, radius = 2.6.dp.toPx(), center = c)
        }
    }
}

@Composable
private fun SurvivalVitalsPanel(
    health: Float,
    hunger: Float,
    hydration: Float,
    pulse: Float,
    modifier: Modifier = Modifier,
) {
    val anyLow = health < 30f || hunger < 25f || hydration < 25f
    Surface(
        color = SlateGlass,
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(
            1.dp,
            if (anyLow) CrimsonWhisper.copy(alpha = pulse) else SlateBorder,
        ),
        modifier = modifier.width(126.dp),
    ) {
        Column(
            modifier = Modifier.padding(horizontal = 9.dp, vertical = 7.dp),
            verticalArrangement = Arrangement.spacedBy(5.dp),
        ) {
            VitalBarRow(
                icon = Icons.Rounded.Favorite,
                contentDesc = "Health",
                value = health,
                barColor = Color(0xFFFF5E6C),
                lowPulse = if (health < 30f) pulse else 1f,
            )
            VitalBarRow(
                icon = Icons.Rounded.Restaurant,
                contentDesc = "Hunger",
                value = hunger,
                barColor = Color(0xFFF6AE55),
                lowPulse = if (hunger < 25f) pulse else 1f,
            )
            VitalBarRow(
                icon = Icons.Rounded.WaterDrop,
                contentDesc = "Hydration",
                value = hydration,
                barColor = Color(0xFF48D5F8),
                lowPulse = if (hydration < 25f) pulse else 1f,
            )
        }
    }
}

@Composable
private fun VitalBarRow(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    contentDesc: String,
    value: Float,
    barColor: Color,
    lowPulse: Float,
) {
    val frac = (value / 100f).coerceIn(0f, 1f)
    Row(
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(5.dp),
    ) {
        Icon(
            imageVector = icon,
            contentDescription = contentDesc,
            tint = barColor.copy(alpha = (0.75f + 0.25f * lowPulse).coerceIn(0f, 1f)),
            modifier = Modifier.size(12.dp),
        )
        Box(
            modifier = Modifier
                .weight(1f)
                .height(6.dp)
                .clip(RoundedCornerShape(50))
                .background(NightAbyss.copy(alpha = 0.72f)),
        ) {
            Box(
                modifier = Modifier
                    .fillMaxHeight()
                    .fillMaxWidth(frac)
                    .clip(RoundedCornerShape(50))
                    .background(barColor.copy(alpha = lowPulse)),
            )
        }
        Text(
            text = "${value.toInt()}",
            style = MaterialTheme.typography.labelSmall,
            color = MoonSilver.copy(alpha = 0.88f),
            textAlign = androidx.compose.ui.text.style.TextAlign.End,
            modifier = Modifier.width(24.dp),
        )
    }
}

@Composable
private fun CompassRibbon(state: GameUiState, modifier: Modifier = Modifier) {
    Surface(
        color = SlateGlass,
        shape = RoundedCornerShape(50),
        border = BorderStroke(1.dp, SlateBorder),
        modifier = modifier.height(38.dp),
    ) {
        Box(contentAlignment = Alignment.Center) {
            Canvas(modifier = Modifier.fillMaxSize().padding(horizontal = 14.dp)) {
                val w = size.width; val h = size.height; val cy = h / 2f
                val fovRad = (130f * PI / 180f).toFloat()

                fun norm(a: Float): Float {
                    var res = a
                    while (res > PI) res -= (2f * PI).toFloat()
                    while (res < -PI) res += (2f * PI).toFloat()
                    return res
                }
                fun xFor(yaw: Float): Float? {
                    val d = norm(yaw - state.player.yaw)
                    if (kotlin.math.abs(d) > fovRad * 0.5f) return null
                    return (w * 0.5f) - (d / (fovRad * 0.5f)) * (w * 0.48f)
                }
                for (deg in 0 until 360 step 15) {
                    val x = xFor(-deg * (PI / 180f).toFloat()) ?: continue
                    val major = deg % 90 == 0
                    drawLine(
                        if (major) MoonSilver.copy(0.72f) else MistMuted.copy(0.35f),
                        Offset(x, h - 3.dp.toPx()),
                        Offset(x, h - 3.dp.toPx() - if (major) 9.dp.toPx() else 4.dp.toPx()),
                        strokeWidth = if (major) 1.6.dp.toPx() else 1.dp.toPx(),
                    )
                }
                xFor(WorldData.bearingAngle(state.player.x, state.player.z, 0f, 0f))?.let { x ->
                    val s = if (state.gateUnlocked) 5.5.dp.toPx() else 4.dp.toPx()
                    val path = Path().apply { moveTo(x, cy - s - 2.dp.toPx()); lineTo(x + s, cy - 2.dp.toPx()); lineTo(x, cy + s - 2.dp.toPx()); lineTo(x - s, cy - 2.dp.toPx()); close() }
                    drawPath(path, if (state.gateUnlocked) DawnGold else MistTeal.copy(0.85f), style = Stroke(1.6.dp.toPx()))
                }
                for (relic in WorldData.relics) {
                    if (relic.id in state.discoveredRelicIds) continue
                    xFor(WorldData.bearingAngle(state.player.x, state.player.z, relic.x, relic.z))?.let { x ->
                        val s = 4.6.dp.toPx()
                        val path = Path().apply { moveTo(x, cy - s - 2.dp.toPx()); lineTo(x + s, cy - 2.dp.toPx()); lineTo(x, cy + s - 2.dp.toPx()); lineTo(x - s, cy - 2.dp.toPx()); close() }
                        drawPath(path, Color(relic.colorHex))
                    }
                }
                if (state.wardenActive) {
                    xFor(WorldData.bearingAngle(state.player.x, state.player.z, state.wardenX, state.wardenZ))?.let { x ->
                        drawCircle(Color(0xFFFF3A44), radius = 4.2.dp.toPx(), center = Offset(x, cy - 2.dp.toPx()))
                    }
                }
                drawLine(LanternAmber, Offset(w * 0.5f, 2.dp.toPx()), Offset(w * 0.5f, 8.dp.toPx()), strokeWidth = 2.dp.toPx())
            }
        }
    }
}

@Composable
private fun VirtualJoystick(onVectorChange: (Float, Float) -> Unit, modifier: Modifier = Modifier) {
    var knobOffset by remember { mutableStateOf(Offset.Zero) }
    Box(
        modifier = modifier
            .size(116.dp)
            .pointerInput(Unit) {
                val radiusPx = 40f * density
                detectDragGestures(
                    onDragEnd = { knobOffset = Offset.Zero; onVectorChange(0f, 0f) },
                    onDragCancel = { knobOffset = Offset.Zero; onVectorChange(0f, 0f) },
                    onDrag = { change, dragAmount ->
                        change.consume()
                        val next = knobOffset + dragAmount
                        val mag = hypot(next.x, next.y)
                        val clamped = if (mag > radiusPx) Offset(next.x / mag * radiusPx, next.y / mag * radiusPx) else next
                        knobOffset = clamped
                        onVectorChange(clamped.x / radiusPx, -clamped.y / radiusPx)
                    },
                )
            }
            .testTag("virtual_joystick"),
        contentAlignment = Alignment.Center,
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val c = Offset(size.width / 2f, size.height / 2f)
            val outerR = size.minDimension * 0.46f
            drawCircle(NightAbyss.copy(alpha = 0.36f), radius = outerR, center = c)
            drawCircle(MistTeal.copy(alpha = 0.35f), radius = outerR, center = c, style = Stroke(1.5.dp.toPx()))
            val knobPos = c + knobOffset
            drawCircle(LanternAmber.copy(alpha = 0.28f), radius = 24.dp.toPx(), center = knobPos)
            drawCircle(MoonSilver.copy(alpha = 0.85f), radius = 17.dp.toPx(), center = knobPos)
            drawCircle(LanternAmber, radius = 17.dp.toPx(), center = knobPos, style = Stroke(2.dp.toPx()))
        }
    }
}
