package com.example.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.example.R
import com.example.game.GameUiState
import com.example.game.WorldData
import com.example.ui.theme.DawnGold
import com.example.ui.theme.LanternAmber
import com.example.ui.theme.MistMuted
import com.example.ui.theme.MistTeal
import com.example.ui.theme.MoonSilver
import com.example.ui.theme.NightAbyss
import com.example.ui.theme.SlateBorder
import com.example.ui.theme.SlateSurface
import kotlin.math.cos
import kotlin.math.sin

@Composable
fun WorldMapOverlay(
    state: GameUiState,
    onClose: () -> Unit,
) {
    val terrainGrid = remember {
        val res = 62
        Array(res) { iz ->
            FloatArray(res) { ix ->
                val wx = -WorldData.PLAYABLE_RADIUS + (ix.toFloat() / (res - 1)) * (WorldData.PLAYABLE_RADIUS * 2f)
                val wz = -WorldData.PLAYABLE_RADIUS + (iz.toFloat() / (res - 1)) * (WorldData.PLAYABLE_RADIUS * 2f)
                WorldData.sampleHeight(wx, wz)
            }
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(NightAbyss.copy(alpha = 0.8f))
            .padding(18.dp),
        contentAlignment = Alignment.Center,
    ) {
        Surface(
            color = SlateSurface,
            shape = RoundedCornerShape(24.dp),
            border = BorderStroke(1.dp, SlateBorder),
            modifier = Modifier.widthIn(max = 540.dp).fillMaxWidth(),
        ) {
            Column(modifier = Modifier.padding(18.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column {
                        Text("VALLEY MAP", style = MaterialTheme.typography.headlineSmall, color = MoonSilver)
                        Text("${state.zoneName} · ${state.completionPercent}% Complete", style = MaterialTheme.typography.labelMedium, color = MistTeal)
                    }
                    IconButton(onClick = onClose, modifier = Modifier.testTag("close_map_button")) {
                        Icon(Icons.Rounded.Close, stringResource(R.string.action_close), tint = MoonSilver)
                    }
                }

                Spacer(modifier = Modifier.height(10.dp))

                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .aspectRatio(1f)
                        .clip(RoundedCornerShape(16.dp))
                        .background(Color(0xFF0A1622)),
                ) {
                    Canvas(modifier = Modifier.fillMaxSize()) {
                        val res = terrainGrid.size
                        val cellW = size.width / res
                        val cellH = size.height / res
                        val span = WorldData.PLAYABLE_RADIUS * 2f
                        fun toScreen(wx: Float, wz: Float) = Offset(
                            ((wx + WorldData.PLAYABLE_RADIUS) / span) * size.width,
                            ((wz + WorldData.PLAYABLE_RADIUS) / span) * size.height,
                        )

                        for (iz in 0 until res) {
                            for (ix in 0 until res) {
                                val h = terrainGrid[iz][ix]
                                val color = when {
                                    h < WorldData.WATER_LEVEL -> Color(0xFF0E3044)
                                    h < 1.2f -> Color(0xFF18363B)
                                    h < 4.5f -> Color(0xFF19302D)
                                    h < 8.5f -> Color(0xFF213638)
                                    h < 13.5f -> Color(0xFF2B3F46)
                                    else -> Color(0xFF42555E)
                                }
                                drawRect(color, Offset(ix * cellW, iz * cellH), Size(cellW + 0.8f, cellH + 0.8f))
                            }
                        }

                        // Highlight the 3 new major area circles subtly
                        drawCircle(Color(0xFFB5BDC4).copy(0.24f), radius = 26.dp.toPx(), center = toScreen(WorldData.OSSUARY_X, WorldData.OSSUARY_Z))
                        drawCircle(Color(0xFF2CE8E0).copy(0.20f), radius = 24.dp.toPx(), center = toScreen(WorldData.MIRROR_X, WorldData.MIRROR_Z))
                        drawCircle(DawnGold.copy(0.20f), radius = 24.dp.toPx(), center = toScreen(WorldData.SPIRE_X, WorldData.SPIRE_Z))

                        // Trails
                        for (seg in WorldData.pathSegments) {
                            drawLine(Color(0xFF8C7E66).copy(0.65f), toScreen(seg.first.first, seg.first.second), toScreen(seg.second.first, seg.second.second), 3.dp.toPx(), cap = StrokeCap.Round)
                        }

                        // Sanctuary
                        drawCircle(if (state.gateUnlocked) DawnGold else MistTeal, 10.dp.toPx(), toScreen(0f, 0f), style = Stroke(2.dp.toPx()))

                        // Lore notes
                        for (note in WorldData.loreNotes) {
                            if (note.hiddenUntilSolved && !state.clockworkSolved) continue
                            drawCircle(if (note.id in state.discoveredLoreIds) MistMuted.copy(0.45f) else MistTeal, 2.8.dp.toPx(), toScreen(note.x, note.z))
                        }

                        // 10 Echo Shards
                        for (shard in WorldData.shards) {
                            if (shard.id in state.discoveredShardIds) continue
                            drawCircle(Color(0xFF66F4FF), 3.0.dp.toPx(), toScreen(shard.x, shard.z))
                        }

                        // Fresh Drinking Spring Basins
                        for (spring in WorldData.waterSprings) {
                            val sp = toScreen(spring.x, spring.z)
                            drawCircle(Color(0xFF42DCFF).copy(0.28f), 7.dp.toPx(), sp)
                            drawCircle(Color(0xFF42DCFF), 3.2.dp.toPx(), sp)
                        }

                        // Live wild hunting animals (Stags & Rabbits)
                        for (animal in state.visibleAnimals) {
                            drawCircle(Color(0xFFFFB273), 2.5.dp.toPx(), toScreen(animal.x, animal.z))
                        }

                        // Forageable medicinal herbs (subtle mint dots)
                        for (herb in WorldData.worldHerbs) {
                            if (herb.id in state.collectedHerbIds) continue
                            drawCircle(Color(0xFF6BEBA0), 2.2.dp.toPx(), toScreen(herb.x, herb.z))
                        }

                        // Crackling campfire stations (warm orange glow)
                        for (fire in WorldData.campfires) {
                            val fp = toScreen(fire.x, fire.z)
                            drawCircle(Color(0xFFFF8F3A).copy(0.32f), 6.5.dp.toPx(), fp)
                            drawCircle(Color(0xFFFFA84D), 3.0.dp.toPx(), fp)
                        }

                        // Brass resonance bells (golden ring)
                        for (bell in WorldData.resonanceBells) {
                            drawCircle(DawnGold.copy(0.85f), 4.0.dp.toPx(), toScreen(bell.x, bell.z), style = Stroke(1.4.dp.toPx()))
                        }

                        // Uncollected hunting & fishing tools (amber squares)
                        for (tool in WorldData.huntingTools) {
                            if (tool.id in state.collectedToolIds) continue
                            val tp = toScreen(tool.x, tool.z)
                            val hs = 3.2.dp.toPx()
                            drawRect(DawnGold, Offset(tp.x - hs, tp.y - hs), Size(hs * 2f, hs * 2f))
                        }

                        // 5 Echo Relics
                        for (relic in WorldData.relics) {
                            val p = toScreen(relic.x, relic.z)
                            val found = relic.id in state.discoveredRelicIds
                            val col = if (found) MistMuted.copy(0.45f) else Color(relic.colorHex)
                            val s = 6.dp.toPx()
                            val d = Path().apply { moveTo(p.x, p.y - s); lineTo(p.x + s, p.y); lineTo(p.x, p.y + s); lineTo(p.x - s, p.y); close() }
                            if (found) drawPath(d, col, style = Stroke(1.5.dp.toPx())) else { drawPath(d, col); drawCircle(col.copy(0.28f), 10.dp.toPx(), p) }
                        }

                        // Hollow Warden crimson threat marker
                        if (state.wardenActive) {
                            val wp = toScreen(state.wardenX, state.wardenZ)
                            drawCircle(Color(0xFFFF3A44).copy(0.32f), 11.dp.toPx(), wp)
                            drawCircle(Color(0xFFFF3A44), 5.dp.toPx(), wp)
                        }

                        // Player marker + look cone
                        val pp = toScreen(state.player.x, state.player.z)
                        val yaw = state.player.yaw
                        val coneLen = 20.dp.toPx()
                        val cone = Path().apply {
                            moveTo(pp.x, pp.y)
                            lineTo(pp.x - sin(yaw + 0.42f) * coneLen, pp.y - cos(yaw + 0.42f) * coneLen)
                            lineTo(pp.x - sin(yaw - 0.42f) * coneLen, pp.y - cos(yaw - 0.42f) * coneLen)
                            close()
                        }
                        drawPath(cone, LanternAmber.copy(0.35f))
                        drawCircle(NightAbyss, 5.5.dp.toPx(), pp)
                        drawCircle(MoonSilver, 3.8.dp.toPx(), pp)
                        drawLine(LanternAmber, pp, Offset(pp.x - sin(yaw) * 10.dp.toPx(), pp.y - cos(yaw) * 10.dp.toPx()), 2.dp.toPx())
                    }
                    // Landmark zone labels overlaid cleanly
                    Text("N · SPIRE", style = MaterialTheme.typography.labelSmall, color = DawnGold, modifier = Modifier.align(Alignment.TopCenter).padding(top = 10.dp))
                    Text("OSSUARY", style = MaterialTheme.typography.labelSmall, color = Color(0xFFDDE4E8), modifier = Modifier.align(Alignment.CenterEnd).padding(end = 8.dp, top = 28.dp))
                    Text("MIRROR-POOL", style = MaterialTheme.typography.labelSmall, color = Color(0xFF66F4FF), modifier = Modifier.align(Alignment.BottomCenter).padding(bottom = 12.dp))
                }

                Spacer(modifier = Modifier.height(10.dp))
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                    LegendDot(LanternAmber, "Echo (${state.relicsCollected}/5)")
                    LegendDot(DawnGold, "Tool/Bell")
                    LegendDot(Color(0xFFFF8F3A), "Camp")
                    LegendDot(Color(0xFF6BEBA0), "Herb")
                    LegendDot(Color(0xFF42DCFF), "Spring")
                    if (state.wardenActive) LegendDot(Color(0xFFFF3A44), "Warden")
                }
            }
        }
    }
}

@Composable
private fun LegendDot(color: Color, label: String) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
        Box(modifier = Modifier.size(8.dp).clip(CircleShape).background(color))
        Text(label, style = MaterialTheme.typography.labelSmall, color = MistMuted)
    }
}
