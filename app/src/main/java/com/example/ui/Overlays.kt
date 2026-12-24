package com.example.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.MenuBook
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Diamond
import androidx.compose.material.icons.rounded.Explore
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Warning
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Slider
import androidx.compose.material3.SliderDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.game.EchoRelic
import com.example.game.GameUiState
import com.example.game.GraphicsQuality
import com.example.game.LoreNote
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
import com.example.ui.theme.SlateSurface
import com.example.ui.theme.SlateSurfaceHigh

@Composable
fun RelicDiscoveryOverlay(
    relic: EchoRelic,
    collectedCount: Int,
    totalCount: Int,
    onContinue: () -> Unit,
) {
    val accent = Color(relic.colorHex)
    Box(
        modifier = Modifier.fillMaxSize().background(NightAbyss.copy(alpha = 0.72f)).padding(24.dp),
        contentAlignment = Alignment.Center,
    ) {
        Surface(
            color = SlateSurface, shape = RoundedCornerShape(26.dp),
            border = BorderStroke(1.5.dp, accent.copy(alpha = 0.72f)),
            modifier = Modifier.widthIn(max = 420.dp).fillMaxWidth(),
        ) {
            Column(modifier = Modifier.padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Surface(color = accent.copy(0.16f), shape = CircleShape, border = BorderStroke(1.dp, accent.copy(0.55f)), modifier = Modifier.size(64.dp)) {
                    Box(contentAlignment = Alignment.Center) { Icon(Icons.Rounded.AutoAwesome, null, tint = accent, modifier = Modifier.size(30.dp)) }
                }
                Spacer(modifier = Modifier.height(14.dp))
                Text("ECHO AWAKENED · $collectedCount / $totalCount", style = MaterialTheme.typography.labelMedium, color = accent)
                Spacer(modifier = Modifier.height(6.dp))
                Text(relic.title, style = MaterialTheme.typography.headlineSmall, color = MoonSilver, textAlign = TextAlign.Center)
                Text(relic.siteName, style = MaterialTheme.typography.labelSmall, color = MistMuted)
                Spacer(modifier = Modifier.height(16.dp))
                Text(relic.inscription, style = MaterialTheme.typography.bodyLarge.copy(fontStyle = FontStyle.Italic), color = MoonSilver.copy(0.94f), textAlign = TextAlign.Center)
                Spacer(modifier = Modifier.height(10.dp))
                Text(relic.mysteryClue, style = MaterialTheme.typography.bodyMedium, color = MistMuted, textAlign = TextAlign.Center)
                if (collectedCount >= WorldData.WARDEN_AWAKEN_RELICS) {
                    Spacer(modifier = Modifier.height(12.dp))
                    Text("⚠ The Hollow Warden stirs in the mist!", style = MaterialTheme.typography.labelMedium, color = CrimsonWhisper, textAlign = TextAlign.Center)
                }
                Spacer(modifier = Modifier.height(20.dp))
                Button(
                    onClick = onContinue,
                    colors = ButtonDefaults.buttonColors(containerColor = accent, contentColor = NightAbyss),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth().height(50.dp).testTag("dismiss_relic_button"),
                ) {
                    Text(if (collectedCount >= totalCount) "Flee to the Dawn Gate" else "Continue Exploring", style = MaterialTheme.typography.labelLarge)
                }
            }
        }
    }
}

@Composable
fun LoreOverlay(note: LoreNote, onClose: () -> Unit) {
    Box(
        modifier = Modifier.fillMaxSize().background(NightAbyss.copy(alpha = 0.72f)).padding(24.dp),
        contentAlignment = Alignment.Center,
    ) {
        Surface(
            color = SlateSurface, shape = RoundedCornerShape(24.dp),
            border = BorderStroke(1.dp, MistTeal.copy(0.55f)),
            modifier = Modifier.widthIn(max = 420.dp).fillMaxWidth(),
        ) {
            Column(modifier = Modifier.padding(22.dp)) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Icon(Icons.AutoMirrored.Rounded.MenuBook, null, tint = MistTeal, modifier = Modifier.size(18.dp))
                        Text(note.locationName.uppercase(), style = MaterialTheme.typography.labelSmall, color = MistTeal)
                    }
                    IconButton(onClick = onClose, modifier = Modifier.testTag("close_lore_button")) {
                        Icon(Icons.Rounded.Close, stringResource(R.string.action_close), tint = MoonSilver)
                    }
                }
                Text(note.title, style = MaterialTheme.typography.headlineSmall, color = MoonSilver)
                Spacer(modifier = Modifier.height(12.dp))
                Text(note.entry, style = MaterialTheme.typography.bodyLarge, color = MoonSilver.copy(0.9f))
                Spacer(modifier = Modifier.height(12.dp))
                Text("— ${note.author}", style = MaterialTheme.typography.labelMedium.copy(fontStyle = FontStyle.Italic), color = LanternAmber)
                Spacer(modifier = Modifier.height(18.dp))
                Button(
                    onClick = onClose,
                    colors = ButtonDefaults.buttonColors(containerColor = MistTeal, contentColor = NightAbyss),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth().height(48.dp),
                ) {
                    Text("Save to Codex", style = MaterialTheme.typography.labelLarge)
                }
            }
        }
    }
}

/**
 * Full Codices Menu (toggleable via HUD button OR hardware key J / Tab).
 * Tabs: Echo Relics & Hints | Inscriptions (8) | Echo Shards (10) + overall completion percentage!
 */
@Composable
fun CodexOverlay(state: GameUiState, onClose: () -> Unit) {
    var activeTab by remember { mutableIntStateOf(0) }
    val tabs = listOf("Echoes (${state.relicsCollected}/5)", "Lore (${state.loreCollected}/${state.totalLore})", "Shards (${state.shardsCollected}/10)")

    Box(
        modifier = Modifier.fillMaxSize().background(NightAbyss.copy(alpha = 0.80f)).padding(16.dp),
        contentAlignment = Alignment.Center,
    ) {
        Surface(
            color = SlateSurface, shape = RoundedCornerShape(24.dp),
            border = BorderStroke(1.dp, SlateBorder),
            modifier = Modifier.widthIn(max = 540.dp).heightIn(max = 680.dp).fillMaxWidth(),
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                Box(modifier = Modifier.fillMaxWidth().height(132.dp)) {
                    Image(
                        painter = painterResource(id = R.drawable.img_journal_header_1798085225513),
                        contentDescription = stringResource(R.string.cd_journal_banner),
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.fillMaxSize(),
                    )
                    Box(modifier = Modifier.fillMaxSize().background(Brush.verticalGradient(listOf(NightAbyss.copy(0.28f), SlateSurface))))
                    IconButton(onClick = onClose, modifier = Modifier.align(Alignment.TopEnd).padding(6.dp).testTag("close_journal_button")) {
                        Icon(Icons.Rounded.Close, stringResource(R.string.action_close), tint = MoonSilver)
                    }
                    Column(modifier = Modifier.align(Alignment.BottomStart).fillMaxWidth().padding(horizontal = 20.dp, vertical = 10.dp)) {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Text("CODICES", style = MaterialTheme.typography.headlineSmall, color = MoonSilver)
                            Text("${state.completionPercent}% COMPLETE", style = MaterialTheme.typography.labelMedium, color = DawnGold)
                        }
                        Spacer(modifier = Modifier.height(6.dp))
                        LinearProgressIndicator(
                            progress = { state.completionPercent / 100f },
                            color = LanternAmber,
                            trackColor = SlateSurfaceHigh,
                            modifier = Modifier.fillMaxWidth().height(6.dp).clip(RoundedCornerShape(50)),
                        )
                    }
                }

                Row(
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    tabs.forEachIndexed { idx, label ->
                        FilterChip(
                            selected = activeTab == idx,
                            onClick = { activeTab = idx },
                            label = { Text(label, style = MaterialTheme.typography.labelSmall) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = MistTeal.copy(alpha = 0.25f),
                                selectedLabelColor = MistTeal,
                            ),
                            modifier = Modifier.weight(1f),
                        )
                    }
                }

                LazyColumn(
                    modifier = Modifier.fillMaxWidth().weight(1f, fill = false).padding(horizontal = 16.dp, vertical = 6.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    when (activeTab) {
                        0 -> items(WorldData.relics, key = { it.id }) { relic ->
                            val found = relic.id in state.discoveredRelicIds
                            Surface(
                                color = SlateSurfaceHigh.copy(alpha = if (found) 0.9f else 0.45f),
                                shape = RoundedCornerShape(14.dp),
                                border = BorderStroke(1.dp, if (found) Color(relic.colorHex).copy(0.55f) else SlateBorder),
                            ) {
                                Row(modifier = Modifier.fillMaxWidth().padding(12.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                    Icon(if (found) Icons.Rounded.CheckCircle else Icons.Rounded.Lock, null, tint = if (found) Color(relic.colorHex) else MistMuted.copy(0.6f), modifier = Modifier.size(22.dp))
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(if (found) relic.title else relic.siteName, style = MaterialTheme.typography.titleMedium, color = if (found) MoonSilver else LanternAmber)
                                        Text(
                                            text = if (found) relic.inscription else "Hint: ${relic.codexHint}",
                                            style = MaterialTheme.typography.bodyMedium,
                                            color = if (found) MoonSilver.copy(0.84f) else MistMuted,
                                        )
                                    }
                                }
                            }
                        }

                        1 -> items(WorldData.loreNotes, key = { it.id }) { note ->
                            val found = note.id in state.discoveredLoreIds
                            Surface(
                                color = SlateSurfaceHigh.copy(alpha = if (found) 0.85f else 0.35f),
                                shape = RoundedCornerShape(14.dp),
                                border = BorderStroke(1.dp, SlateBorder),
                            ) {
                                Column(modifier = Modifier.fillMaxWidth().padding(12.dp)) {
                                    Text(if (found) note.title else "Undiscovered · ${note.locationName}", style = MaterialTheme.typography.titleMedium, color = if (found) MoonSilver else MistMuted.copy(0.75f))
                                    if (found) {
                                        Spacer(modifier = Modifier.height(4.dp))
                                        Text(note.entry, style = MaterialTheme.typography.bodyMedium, color = MoonSilver.copy(0.84f))
                                        Text("— ${note.author}", style = MaterialTheme.typography.labelSmall, color = LanternAmber, modifier = Modifier.padding(top = 4.dp))
                                    } else if (note.hiddenUntilSolved) {
                                        Text("Step on the 3 Clockwork Spire floor plates (I → II → III) to reveal this inscription.", style = MaterialTheme.typography.labelSmall, color = DawnGold.copy(0.85f), modifier = Modifier.padding(top = 3.dp))
                                    }
                                }
                            }
                        }

                        else -> items(WorldData.shards, key = { it.id }) { shard ->
                            val found = shard.id in state.discoveredShardIds
                            Surface(
                                color = SlateSurfaceHigh.copy(alpha = if (found) 0.88f else 0.4f),
                                shape = RoundedCornerShape(14.dp),
                                border = BorderStroke(1.dp, if (found) Color(0xFF66F4FF).copy(0.55f) else SlateBorder),
                            ) {
                                Row(modifier = Modifier.fillMaxWidth().padding(12.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                    Icon(Icons.Rounded.Diamond, null, tint = if (found) Color(0xFF66F4FF) else MistMuted.copy(0.45f), modifier = Modifier.size(20.dp))
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(shard.title, style = MaterialTheme.typography.titleMedium, color = if (found) MoonSilver else MistMuted)
                                        Text(if (found) "Collected · ${shard.areaName}" else "Hint: ${shard.hint}", style = MaterialTheme.typography.bodyMedium, color = if (found) MistTeal else MistMuted.copy(0.75f))
                                    }
                                }
                            }
                        }
                    }
                    item { Spacer(modifier = Modifier.height(10.dp)) }
                }

                Text(
                    text = "Tip: Press J or Tab anytime to toggle Codices",
                    style = MaterialTheme.typography.labelSmall,
                    color = MistMuted.copy(0.7f),
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth().padding(bottom = 12.dp),
                )
            }
        }
    }
}

@Composable
fun CaughtOverlay(state: GameUiState, onRetry: () -> Unit, onRestart: () -> Unit) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(listOf(Color(0xD930050A), Color(0xEE120205))))
            .padding(24.dp),
        contentAlignment = Alignment.Center,
    ) {
        Surface(
            color = Color(0xFF1D0A0E),
            shape = RoundedCornerShape(26.dp),
            border = BorderStroke(1.5.dp, CrimsonWhisper.copy(0.8f)),
            modifier = Modifier.widthIn(max = 420.dp).fillMaxWidth(),
        ) {
            Column(modifier = Modifier.padding(26.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Icon(Icons.Rounded.Warning, null, tint = Color(0xFFFF5E66), modifier = Modifier.size(44.dp))
                Spacer(modifier = Modifier.height(12.dp))
                Text(state.defeatCause.title, style = MaterialTheme.typography.displayMedium, color = Color(0xFFFF7A80), textAlign = TextAlign.Center)
                Spacer(modifier = Modifier.height(10.dp))
                Text(
                    text = state.defeatCause.description,
                    style = MaterialTheme.typography.bodyLarge,
                    color = MoonSilver.copy(0.88f),
                    textAlign = TextAlign.Center,
                )
                Spacer(modifier = Modifier.height(18.dp))
                Text(
                    "Kept: ${state.relicsCollected}/5 Echoes · ${state.shardsCollected}/10 Shards · ${state.collectedToolIds.size}/4 Tools · ${state.fishCaught} Fish",
                    style = MaterialTheme.typography.labelMedium,
                    color = LanternAmber,
                    textAlign = TextAlign.Center,
                )
                Spacer(modifier = Modifier.height(22.dp))
                Button(
                    onClick = onRetry,
                    colors = ButtonDefaults.buttonColors(containerColor = CrimsonWhisper, contentColor = NightAbyss),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth().height(52.dp).testTag("retry_caught_button"),
                ) {
                    Text("Escape to Overlook", style = MaterialTheme.typography.labelLarge)
                }
                Spacer(modifier = Modifier.height(10.dp))
                OutlinedButton(
                    onClick = onRestart,
                    border = BorderStroke(1.dp, SlateBorder),
                    shape = RoundedCornerShape(14.dp),
                    modifier = Modifier.fillMaxWidth().height(48.dp),
                ) {
                    Text("Restart Journey", color = MoonSilver, style = MaterialTheme.typography.labelLarge)
                }
            }
        }
    }
}

@Composable
fun PauseOverlay(
    state: GameUiState,
    onResume: () -> Unit,
    onReturnSanctuary: () -> Unit,
    onRestart: () -> Unit,
    onToggleAudio: () -> Unit,
    onSensitivityChange: (Float) -> Unit,
    onQualityChange: (GraphicsQuality) -> Unit,
) {
    Box(
        modifier = Modifier.fillMaxSize().background(NightAbyss.copy(alpha = 0.78f)).padding(24.dp),
        contentAlignment = Alignment.Center,
    ) {
        Surface(
            color = SlateSurface, shape = RoundedCornerShape(24.dp),
            border = BorderStroke(1.dp, SlateBorder),
            modifier = Modifier.widthIn(max = 420.dp).fillMaxWidth(),
        ) {
            Column(modifier = Modifier.padding(22.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                Text("PAUSED", style = MaterialTheme.typography.headlineSmall, color = MoonSilver)
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text(stringResource(R.string.settings_sound), style = MaterialTheme.typography.titleMedium, color = MoonSilver)
                    Switch(checked = state.settings.audioEnabled, onCheckedChange = { onToggleAudio() }, colors = SwitchDefaults.colors(checkedThumbColor = NightAbyss, checkedTrackColor = MistTeal), modifier = Modifier.testTag("pause_audio_switch"))
                }
                Column {
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                        Text(stringResource(R.string.settings_sensitivity), style = MaterialTheme.typography.bodyMedium, color = MistMuted)
                        Text(String.format("%.1fx", state.settings.lookSensitivity), style = MaterialTheme.typography.labelMedium, color = LanternAmber)
                    }
                    Slider(value = state.settings.lookSensitivity, onValueChange = onSensitivityChange, valueRange = 0.4f..2.0f, colors = SliderDefaults.colors(thumbColor = LanternAmber, activeTrackColor = LanternAmber))
                }
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Text(stringResource(R.string.settings_graphics), style = MaterialTheme.typography.bodyMedium, color = MistMuted)
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        GraphicsQuality.entries.forEach { preset ->
                            FilterChip(
                                selected = state.settings.graphicsQuality == preset,
                                onClick = { onQualityChange(preset) },
                                label = { Text(preset.label, style = MaterialTheme.typography.labelMedium) },
                                colors = FilterChipDefaults.filterChipColors(selectedContainerColor = MistTeal.copy(0.25f), selectedLabelColor = MistTeal),
                            )
                        }
                    }
                }
                HorizontalDivider(color = SlateBorder)
                Button(onClick = onResume, colors = ButtonDefaults.buttonColors(containerColor = LanternAmber, contentColor = NightAbyss), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth().height(50.dp).testTag("resume_button")) {
                    Text(stringResource(R.string.action_resume), style = MaterialTheme.typography.labelLarge)
                }
                OutlinedButton(onClick = onReturnSanctuary, border = BorderStroke(1.dp, SlateBorder), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth().height(48.dp).testTag("return_sanctuary_button")) {
                    Icon(Icons.Rounded.Home, null, modifier = Modifier.size(18.dp), tint = MistTeal)
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(stringResource(R.string.action_return_sanctuary), color = MoonSilver, style = MaterialTheme.typography.labelLarge)
                }
                Surface(color = SlateGlass, shape = RoundedCornerShape(12.dp), modifier = Modifier.fillMaxWidth().clickable(onClick = onRestart)) {
                    Row(modifier = Modifier.padding(vertical = 12.dp), horizontalArrangement = Arrangement.Center, verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Rounded.Refresh, null, tint = MistMuted, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("Restart Journey", style = MaterialTheme.typography.labelMedium, color = MistMuted)
                    }
                }
            }
        }
    }
}

@Composable
fun VictoryOverlay(state: GameUiState, onKeepExploring: () -> Unit, onPlayAgain: () -> Unit) {
    val minutes = state.elapsedSeconds / 60; val seconds = state.elapsedSeconds % 60
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Brush.verticalGradient(colorStops = arrayOf(0f to NightAbyss.copy(0.25f), 0.55f to NightAbyss.copy(0.52f), 1f to NightAbyss.copy(0.88f))))
            .padding(24.dp),
        contentAlignment = Alignment.BottomCenter,
    ) {
        Surface(
            color = SlateSurface.copy(alpha = 0.94f), shape = RoundedCornerShape(26.dp),
            border = BorderStroke(1.5.dp, DawnGold.copy(0.72f)),
            modifier = Modifier.widthIn(max = 460.dp).fillMaxWidth(),
        ) {
            Column(modifier = Modifier.padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
                Icon(Icons.Rounded.AutoAwesome, null, tint = DawnGold, modifier = Modifier.size(34.dp))
                Spacer(modifier = Modifier.height(8.dp))
                Text("THE VEIL LIFTS", style = MaterialTheme.typography.displayMedium, color = DawnGold, textAlign = TextAlign.Center)
                Spacer(modifier = Modifier.height(8.dp))
                Text("You outran the Hollow Warden and unsealed the Dawn Gate. Morning breaks across Veilhollow.", style = MaterialTheme.typography.bodyLarge, color = MoonSilver.copy(0.92f), textAlign = TextAlign.Center)
                Spacer(modifier = Modifier.height(16.dp))
                Row(
                    modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(14.dp)).background(SlateSurfaceHigh).padding(vertical = 12.dp),
                    horizontalArrangement = Arrangement.SpaceEvenly,
                ) {
                    StatColumn("COMPLETE", "${state.completionPercent}%", DawnGold)
                    StatColumn("SHARDS", "${state.shardsCollected}/10", Color(0xFF66F4FF))
                    StatColumn("LORE", "${state.loreCollected}/${state.totalLore}", MistTeal)
                    StatColumn("TIME", String.format("%d:%02d", minutes, seconds), MoonSilver)
                }
                Spacer(modifier = Modifier.height(18.dp))
                Button(onClick = onKeepExploring, colors = ButtonDefaults.buttonColors(containerColor = DawnGold, contentColor = NightAbyss), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth().height(50.dp).testTag("keep_exploring_button")) {
                    Icon(Icons.Rounded.Explore, null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(stringResource(R.string.action_keep_exploring), style = MaterialTheme.typography.labelLarge)
                }
                Spacer(modifier = Modifier.height(10.dp))
                OutlinedButton(onClick = onPlayAgain, border = BorderStroke(1.dp, SlateBorder), shape = RoundedCornerShape(14.dp), modifier = Modifier.fillMaxWidth().height(48.dp).testTag("play_again_button")) {
                    Text(stringResource(R.string.action_play_again), color = MoonSilver, style = MaterialTheme.typography.labelLarge)
                }
            }
        }
    }
}

@Composable
private fun StatColumn(label: String, value: String, color: Color) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(value, style = MaterialTheme.typography.titleMedium, color = color)
        Text(label, style = MaterialTheme.typography.labelSmall, color = MistMuted)
    }
}
