package com.example.ui

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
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
import androidx.compose.material.icons.rounded.Backpack
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.LocalFireDepartment
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.MedicalServices
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.Phishing
import androidx.compose.material.icons.rounded.Restaurant
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.Spa
import androidx.compose.material.icons.rounded.Terrain
import androidx.compose.material.icons.rounded.WaterDrop
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.game.FishingPhase
import com.example.game.FishingUiState
import com.example.game.GameUiState
import com.example.game.MedicineKind
import com.example.game.WorldData
import com.example.ui.theme.CrimsonWhisper
import com.example.ui.theme.DawnGold
import com.example.ui.theme.LanternAmber
import com.example.ui.theme.MistMuted
import com.example.ui.theme.MistTeal
import com.example.ui.theme.MoonSilver
import com.example.ui.theme.NightAbyss
import com.example.ui.theme.SlateBorder
import com.example.ui.theme.SlateSurface
import com.example.ui.theme.SlateSurfaceHigh

/**
 * Interactive floating fishing mini-game overlay shown over the live lake view.
 */
@Composable
fun FishingOverlay(
    state: FishingUiState,
    onReel: () -> Unit,
    onRetry: () -> Unit,
    onClose: () -> Unit,
) {
    val bobPulse by rememberInfiniteTransition(label = "bobber").animateFloat(
        initialValue = 0.72f,
        targetValue = 1.0f,
        animationSpec = infiniteRepeatable(tween(460), RepeatMode.Reverse),
        label = "bobberScale",
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(NightAbyss.copy(alpha = 0.42f))
            .padding(22.dp),
        contentAlignment = Alignment.BottomCenter,
    ) {
        Surface(
            color = SlateSurface.copy(alpha = 0.94f),
            shape = RoundedCornerShape(24.dp),
            border = BorderStroke(
                1.5.dp,
                when (state.phase) {
                    FishingPhase.BITE_WINDOW -> DawnGold
                    FishingPhase.CAUGHT -> MistTeal
                    FishingPhase.MISSED -> CrimsonWhisper
                    else -> Color(0xFF56D8F4).copy(alpha = 0.7f)
                },
            ),
            modifier = Modifier
                .widthIn(max = 440.dp)
                .fillMaxWidth()
                .padding(bottom = 18.dp),
        ) {
            Column(
                modifier = Modifier.padding(20.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Icon(
                            Icons.Rounded.Phishing,
                            contentDescription = null,
                            tint = Color(0xFF56D8F4),
                            modifier = Modifier.size(22.dp),
                        )
                        Column {
                            Text(
                                text = if (state.usingRod) "IRONWOOD FISHING" else "PIER FISHING",
                                style = MaterialTheme.typography.titleMedium,
                                color = MoonSilver,
                            )
                            Text(
                                text = if (state.usingRod) "2× catch · Higher Aurora Trout odds" else "Find the Ironwood Rod on the pier for 2× yield",
                                style = MaterialTheme.typography.labelSmall,
                                color = MistMuted,
                            )
                        }
                    }
                    IconButton(onClick = onClose, modifier = Modifier.testTag("fishing_close_button")) {
                        Icon(Icons.Rounded.Close, stringResource(R.string.action_close), tint = MoonSilver)
                    }
                }

                when (state.phase) {
                    FishingPhase.WAITING_BITE -> {
                        Surface(
                            color = SlateSurfaceHigh,
                            shape = CircleShape,
                            border = BorderStroke(1.5.dp, Color(0xFF56D8F4).copy(alpha = bobPulse)),
                            modifier = Modifier.size(64.dp),
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(
                                    Icons.Rounded.WaterDrop,
                                    contentDescription = null,
                                    tint = Color(0xFF56D8F4).copy(alpha = bobPulse),
                                    modifier = Modifier.size(30.dp),
                                )
                            }
                        }
                        Text(
                            text = "Watching the lantern ripples...",
                            style = MaterialTheme.typography.bodyLarge,
                            color = MoonSilver,
                            textAlign = TextAlign.Center,
                        )
                        Text(
                            text = "Hold steady — a fish will tug the line soon.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MistMuted,
                            textAlign = TextAlign.Center,
                        )
                        OutlinedButton(
                            onClick = onClose,
                            border = BorderStroke(1.dp, SlateBorder),
                            shape = RoundedCornerShape(14.dp),
                            modifier = Modifier.fillMaxWidth().height(48.dp),
                        ) {
                            Text("Pack Up Line", color = MoonSilver, style = MaterialTheme.typography.labelLarge)
                        }
                    }

                    FishingPhase.BITE_WINDOW -> {
                        Text(
                            text = "A BITE! Reel inside the golden zone!",
                            style = MaterialTheme.typography.titleMedium,
                            color = DawnGold,
                            textAlign = TextAlign.Center,
                        )
                        val inSweet = state.markerPos in state.sweetStart..state.sweetEnd
                        Canvas(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(34.dp)
                                .clip(RoundedCornerShape(12.dp)),
                        ) {
                            val h = size.height
                            val w = size.width
                            // Track
                            drawRoundRect(
                                color = NightAbyss,
                                size = Size(w, h),
                                cornerRadius = CornerRadius(h / 2f, h / 2f),
                            )
                            // Sweet spot zone
                            val sx = state.sweetStart * w
                            val sw = (state.sweetEnd - state.sweetStart) * w
                            drawRoundRect(
                                color = if (inSweet) Color(0xFF5CF2C4).copy(alpha = 0.85f) else DawnGold.copy(alpha = 0.52f),
                                topLeft = Offset(sx, 3.dp.toPx()),
                                size = Size(sw, h - 6.dp.toPx()),
                                cornerRadius = CornerRadius(8.dp.toPx(), 8.dp.toPx()),
                            )
                            // Oscillating marker bar
                            val mx = state.markerPos * w
                            drawRoundRect(
                                color = MoonSilver,
                                topLeft = Offset(mx - 4.dp.toPx(), 0f),
                                size = Size(8.dp.toPx(), h),
                                cornerRadius = CornerRadius(4.dp.toPx(), 4.dp.toPx()),
                            )
                        }
                        Button(
                            onClick = onReel,
                            colors = ButtonDefaults.buttonColors(
                                containerColor = if (inSweet) MistTeal else LanternAmber,
                                contentColor = NightAbyss,
                            ),
                            shape = RoundedCornerShape(16.dp),
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(54.dp)
                                .testTag("fishing_reel_button"),
                        ) {
                            Text(if (inSweet) "REEL NOW!" else "REEL IN!", style = MaterialTheme.typography.titleMedium)
                        }
                    }

                    FishingPhase.CAUGHT -> {
                        val fish = state.lastCatch
                        val qty = if (state.usingRod) 2 else 1
                        Icon(
                            Icons.Rounded.CheckCircle,
                            contentDescription = null,
                            tint = MistTeal,
                            modifier = Modifier.size(44.dp),
                        )
                        Text(
                            text = "Caught ${qty}× ${fish?.name ?: "Lake Fish"}!",
                            style = MaterialTheme.typography.headlineSmall,
                            color = DawnGold,
                            textAlign = TextAlign.Center,
                        )
                        if (fish != null) {
                            Text(
                                text = "Stored in Pack · +${fish.waterGain.toInt()} Water · Cook at a campfire for +50 Food & +32 HP",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MistMuted,
                                textAlign = TextAlign.Center,
                            )
                        }
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            OutlinedButton(
                                onClick = onClose,
                                border = BorderStroke(1.dp, SlateBorder),
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier.weight(1f).height(48.dp),
                            ) {
                                Text("Done", color = MoonSilver, style = MaterialTheme.typography.labelLarge)
                            }
                            Button(
                                onClick = onRetry,
                                colors = ButtonDefaults.buttonColors(containerColor = MistTeal, contentColor = NightAbyss),
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier.weight(1f).height(48.dp).testTag("fishing_again_button"),
                            ) {
                                Text("Cast Again", style = MaterialTheme.typography.labelLarge)
                            }
                        }
                    }

                    FishingPhase.MISSED -> {
                        Text(
                            text = "The fish slipped free!",
                            style = MaterialTheme.typography.headlineSmall,
                            color = CrimsonWhisper,
                            textAlign = TextAlign.Center,
                        )
                        Text(
                            text = "Tap Reel when the white bar glides across the glowing golden zone.",
                            style = MaterialTheme.typography.bodyMedium,
                            color = MistMuted,
                            textAlign = TextAlign.Center,
                        )
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            OutlinedButton(
                                onClick = onClose,
                                border = BorderStroke(1.dp, SlateBorder),
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier.weight(1f).height(48.dp),
                            ) {
                                Text("Done", color = MoonSilver, style = MaterialTheme.typography.labelLarge)
                            }
                            Button(
                                onClick = onRetry,
                                colors = ButtonDefaults.buttonColors(containerColor = LanternAmber, contentColor = NightAbyss),
                                shape = RoundedCornerShape(14.dp),
                                modifier = Modifier.weight(1f).height(48.dp).testTag("fishing_retry_button"),
                            ) {
                                Text("Cast Again", style = MaterialTheme.typography.labelLarge)
                            }
                        }
                    }

                    FishingPhase.IDLE -> Unit
                }
            }
        }
    }
}

/**
 * Field Pack overlay: Medicines, Raw Provisions, Hunting & Fishing Tools, and Open-World Activity Stats.
 */
@Composable
fun PackOverlay(
    state: GameUiState,
    onUseMedicine: (MedicineKind) -> Unit,
    onEatRaw: () -> Unit,
    onClose: () -> Unit,
) {
    var activeTab by remember { mutableIntStateOf(0) }
    val tabs = listOf(
        "Supplies (${state.poulticeCount + state.tonicCount + state.salveCount + state.rawFoodCount})",
        "Tools (${state.collectedToolIds.size}/${WorldData.huntingTools.size})",
        "Activities",
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(NightAbyss.copy(alpha = 0.80f))
            .padding(16.dp),
        contentAlignment = Alignment.Center,
    ) {
        Surface(
            color = SlateSurface,
            shape = RoundedCornerShape(24.dp),
            border = BorderStroke(1.dp, SlateBorder),
            modifier = Modifier
                .widthIn(max = 540.dp)
                .heightIn(max = 680.dp)
                .fillMaxWidth(),
        ) {
            Column(modifier = Modifier.fillMaxWidth().padding(18.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Surface(
                            color = MistTeal.copy(alpha = 0.18f),
                            shape = CircleShape,
                            border = BorderStroke(1.dp, MistTeal.copy(alpha = 0.55f)),
                            modifier = Modifier.size(42.dp),
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(Icons.Rounded.Backpack, contentDescription = null, tint = MistTeal, modifier = Modifier.size(22.dp))
                            }
                        }
                        Column {
                            Text("FIELD PACK", style = MaterialTheme.typography.headlineSmall, color = MoonSilver)
                            Text(
                                text = "HP ${state.health.toInt()} · Food ${state.hunger.toInt()} · Water ${state.hydration.toInt()}",
                                style = MaterialTheme.typography.labelMedium,
                                color = LanternAmber,
                            )
                        }
                    }
                    IconButton(onClick = onClose, modifier = Modifier.testTag("close_pack_button")) {
                        Icon(Icons.Rounded.Close, stringResource(R.string.action_close), tint = MoonSilver)
                    }
                }

                Spacer(modifier = Modifier.height(10.dp))

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    tabs.forEachIndexed { idx, label ->
                        FilterChip(
                            selected = activeTab == idx,
                            onClick = { activeTab = idx },
                            label = { Text(label, style = MaterialTheme.typography.labelSmall) },
                            colors = FilterChipDefaults.filterChipColors(
                                selectedContainerColor = LanternAmber.copy(alpha = 0.24f),
                                selectedLabelColor = DawnGold,
                            ),
                            modifier = Modifier.weight(1f),
                        )
                    }
                }

                Spacer(modifier = Modifier.height(10.dp))

                LazyColumn(
                    modifier = Modifier.fillMaxWidth().weight(1f, fill = false),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    when (activeTab) {
                        0 -> {
                            if (state.piranhaWardSeconds > 0f) {
                                item {
                                    Surface(
                                        color = Color(0xFF14353C),
                                        shape = RoundedCornerShape(14.dp),
                                        border = BorderStroke(1.dp, Color(0xFF4FE3FF).copy(alpha = 0.65f)),
                                    ) {
                                        Row(
                                            modifier = Modifier.fillMaxWidth().padding(12.dp),
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                                        ) {
                                            Icon(Icons.Rounded.Shield, null, tint = Color(0xFF4FE3FF), modifier = Modifier.size(20.dp))
                                            Text(
                                                "Piranha Ward active · ${state.piranhaWardSeconds.toInt()}s remaining (halves bite damage)",
                                                style = MaterialTheme.typography.labelMedium,
                                                color = Color(0xFFBAFAFF),
                                            )
                                        }
                                    }
                                }
                            }

                            item {
                                MedicineCard(
                                    icon = Icons.Rounded.Spa,
                                    accent = Color(0xFF6BEBA0),
                                    medicine = MedicineKind.POULTICE,
                                    count = state.poulticeCount,
                                    tag = "use_poultice_button",
                                    onUse = { onUseMedicine(MedicineKind.POULTICE) },
                                )
                            }
                            item {
                                MedicineCard(
                                    icon = Icons.Rounded.Shield,
                                    accent = Color(0xFF56D8F4),
                                    medicine = MedicineKind.TONIC,
                                    count = state.tonicCount,
                                    tag = "use_tonic_button",
                                    onUse = { onUseMedicine(MedicineKind.TONIC) },
                                )
                            }
                            item {
                                MedicineCard(
                                    icon = Icons.Rounded.MedicalServices,
                                    accent = DawnGold,
                                    medicine = MedicineKind.SALVE,
                                    count = state.salveCount,
                                    tag = "use_salve_button",
                                    onUse = { onUseMedicine(MedicineKind.SALVE) },
                                )
                            }

                            item { HorizontalDivider(color = SlateBorder, modifier = Modifier.padding(vertical = 4.dp)) }

                            item {
                                Surface(
                                    color = SlateSurfaceHigh.copy(alpha = if (state.rawFoodCount > 0) 0.92f else 0.45f),
                                    shape = RoundedCornerShape(14.dp),
                                    border = BorderStroke(1.dp, if (state.rawFoodCount > 0) Color(0xFFFFA864).copy(0.6f) else SlateBorder),
                                ) {
                                    Row(
                                        modifier = Modifier.fillMaxWidth().padding(12.dp),
                                        verticalAlignment = Alignment.CenterVertically,
                                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                                    ) {
                                        Icon(Icons.Rounded.Restaurant, null, tint = Color(0xFFFFA864), modifier = Modifier.size(26.dp))
                                        Column(modifier = Modifier.weight(1f)) {
                                            Text(
                                                "Raw Fish & Game  ×${state.rawFoodCount}",
                                                style = MaterialTheme.typography.titleMedium,
                                                color = MoonSilver,
                                            )
                                            Text(
                                                "Eat raw (+26 Food · +12 HP) or cook at any Campfire (+50 Food · +32 HP · +10 Water).",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = MistMuted,
                                            )
                                        }
                                        Button(
                                            onClick = onEatRaw,
                                            enabled = state.rawFoodCount > 0,
                                            colors = ButtonDefaults.buttonColors(
                                                containerColor = Color(0xFFFFA864),
                                                contentColor = NightAbyss,
                                            ),
                                            shape = RoundedCornerShape(12.dp),
                                            modifier = Modifier.height(48.dp).testTag("eat_raw_button"),
                                        ) {
                                            Text("Eat", style = MaterialTheme.typography.labelLarge)
                                        }
                                    }
                                }
                            }
                        }

                        1 -> items(WorldData.huntingTools, key = { it.id }) { tool ->
                            val found = tool.id in state.collectedToolIds
                            Surface(
                                color = SlateSurfaceHigh.copy(alpha = if (found) 0.92f else 0.45f),
                                shape = RoundedCornerShape(14.dp),
                                border = BorderStroke(1.dp, if (found) LanternAmber.copy(0.65f) else SlateBorder),
                            ) {
                                Row(
                                    modifier = Modifier.fillMaxWidth().padding(12.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                                ) {
                                    Icon(
                                        imageVector = if (found) Icons.Rounded.CheckCircle else Icons.Rounded.Lock,
                                        contentDescription = null,
                                        tint = if (found) LanternAmber else MistMuted.copy(0.6f),
                                        modifier = Modifier.size(24.dp),
                                    )
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(
                                            text = tool.title,
                                            style = MaterialTheme.typography.titleMedium,
                                            color = if (found) DawnGold else MoonSilver,
                                        )
                                        Text(
                                            text = if (found) "Equipped · ${tool.perk}" else "Perk: ${tool.perk}",
                                            style = MaterialTheme.typography.labelMedium,
                                            color = if (found) MistTeal else MistMuted,
                                        )
                                        if (!found) {
                                            Text(
                                                text = "Hint (${tool.areaName}): ${tool.hint}",
                                                style = MaterialTheme.typography.bodySmall,
                                                color = MistMuted.copy(0.8f),
                                                modifier = Modifier.padding(top = 2.dp),
                                            )
                                        }
                                    }
                                }
                            }
                        }

                        else -> {
                            item {
                                ActivityRow(
                                    icon = Icons.Rounded.Phishing,
                                    accent = Color(0xFF56D8F4),
                                    title = "Pier Fishing",
                                    value = "${state.fishCaught} caught",
                                    desc = "Walk onto Lantern Pier and cast into Mirror Lake for perch, piranha fillets, or Aurora Trout.",
                                )
                            }
                            item {
                                ActivityRow(
                                    icon = Icons.Rounded.Restaurant,
                                    accent = Color(0xFFFFA864),
                                    title = "Wildlife Hunting",
                                    value = "${state.animalsHunted} hunted",
                                    desc = "Track Lantern Stags & Mist Rabbits. Knife adds bonus meat; Bow lets you hunt from 11.5m.",
                                )
                            }
                            item {
                                ActivityRow(
                                    icon = Icons.Rounded.LocalFireDepartment,
                                    accent = LanternAmber,
                                    title = "Campfire Cooking",
                                    value = "${WorldData.campfires.size} sites",
                                    desc = "Warm up at any valley campfire to heal, or roast raw fish and game for double nourishment.",
                                )
                            }
                            item {
                                ActivityRow(
                                    icon = Icons.Rounded.NotificationsActive,
                                    accent = DawnGold,
                                    title = "Brass Resonance Bells",
                                    value = "${state.bellsRungCount} rung",
                                    desc = "Ring sanctuary, arch, or watchtower bells to restore calm (+HP/+Water) and repel the Hollow Warden.",
                                )
                            }
                            item {
                                ActivityRow(
                                    icon = Icons.Rounded.Terrain,
                                    accent = Color(0xFF6BEBA0),
                                    title = "Stone Cairn Stacking",
                                    value = "${state.stackedCairnIds.size}/${WorldData.cairnSites.size}",
                                    desc = "Balance marker stones at scenic ridge spots to earn a free Moonleaf Poultice and restore health.",
                                )
                            }
                        }
                    }
                }

                Spacer(modifier = Modifier.height(10.dp))
                Text(
                    text = "Tip: Press I or B on a keyboard anytime to open your Field Pack",
                    style = MaterialTheme.typography.labelSmall,
                    color = MistMuted.copy(0.75f),
                    textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        }
    }
}

@Composable
private fun MedicineCard(
    icon: ImageVector,
    accent: Color,
    medicine: MedicineKind,
    count: Int,
    tag: String,
    onUse: () -> Unit,
) {
    Surface(
        color = SlateSurfaceHigh.copy(alpha = if (count > 0) 0.92f else 0.42f),
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(1.dp, if (count > 0) accent.copy(0.55f) else SlateBorder),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Surface(
                color = accent.copy(alpha = 0.16f),
                shape = CircleShape,
                modifier = Modifier.size(40.dp),
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Icon(icon, contentDescription = null, tint = accent, modifier = Modifier.size(20.dp))
                }
            }
            Column(modifier = Modifier.weight(1f)) {
                Text("${medicine.title}  ×$count", style = MaterialTheme.typography.titleMedium, color = MoonSilver)
                Text(medicine.perk, style = MaterialTheme.typography.bodySmall, color = MistMuted)
            }
            Button(
                onClick = onUse,
                enabled = count > 0,
                colors = ButtonDefaults.buttonColors(containerColor = accent, contentColor = NightAbyss),
                shape = RoundedCornerShape(12.dp),
                modifier = Modifier.height(48.dp).testTag(tag),
            ) {
                Text("Use", style = MaterialTheme.typography.labelLarge)
            }
        }
    }
}

@Composable
private fun ActivityRow(
    icon: ImageVector,
    accent: Color,
    title: String,
    value: String,
    desc: String,
) {
    Surface(
        color = SlateSurfaceHigh.copy(alpha = 0.72f),
        shape = RoundedCornerShape(14.dp),
        border = BorderStroke(1.dp, SlateBorder),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Icon(icon, contentDescription = null, tint = accent, modifier = Modifier.size(24.dp))
            Column(modifier = Modifier.weight(1f)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(title, style = MaterialTheme.typography.titleMedium, color = MoonSilver)
                    Text(value, style = MaterialTheme.typography.labelMedium, color = accent)
                }
                Text(desc, style = MaterialTheme.typography.bodySmall, color = MistMuted, modifier = Modifier.padding(top = 2.dp))
            }
        }
    }
}
