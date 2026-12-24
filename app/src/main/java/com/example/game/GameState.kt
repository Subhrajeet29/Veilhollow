package com.example.game

import android.content.Context
import org.json.JSONArray
import kotlin.math.PI

enum class GameMode {
    TITLE,
    PLAYING,
    PAUSED,
    CAUGHT,
    VICTORY,
}

enum class DefeatCause(val title: String, val description: String) {
    WARDEN(
        "CLAIMED BY THE MIST",
        "The Hollow Warden overtook your lantern light. Use Echo Pulse to stun it and sprint through the Dawn Gate!",
    ),
    PIRANHAS(
        "DEVOURED BY PIRANHAS",
        "A frenzy of lake piranhas dragged you beneath the dark ripples. Stick to piers, step fast in shallows, or pulse to scatter them!",
    ),
    STARVATION(
        "CONSUMED BY HUNGER",
        "Exhaustion overtook you in the cold valley mist. Hunt Lantern Stags and Mist Rabbits across the meadows to stay strong.",
    ),
    DEHYDRATION(
        "FALLEN TO THIRST",
        "Without water, your breath faded beneath the aurora. Drink from lake shorelines or the glowing Sanctuary & Grove springs.",
    ),
}

enum class InteractType {
    RELIC,
    SHARD,
    LORE,
    OSSUARY_MONOLITH,
    SANCTUARY_GATE,
    HUNT_ANIMAL,
    DRINK_WATER,
    COLLECT_TOOL,
    FORAGE_HERB,
    FISH,
    CAMPFIRE,
    RING_BELL,
    STACK_CAIRN,
}

enum class FishingPhase {
    IDLE,
    WAITING_BITE,
    BITE_WINDOW,
    CAUGHT,
    MISSED,
}

data class FishingUiState(
    val phase: FishingPhase = FishingPhase.IDLE,
    val markerPos: Float = 0.5f,      // 0..1 oscillating indicator
    val sweetStart: Float = 0.36f,    // target green/gold window start
    val sweetEnd: Float = 0.64f,      // target window end
    val lastCatch: FishSpecies? = null,
    val usingRod: Boolean = false,
)

data class InteractPrompt(
    val type: InteractType,
    val id: String,
    val label: String,
    val subtitle: String,
    val isReady: Boolean = true,
)

enum class GraphicsQuality(val label: String) {
    STANDARD("Balanced"),
    HIGH("Atmospheric+"),
}

data class SettingsState(
    val audioEnabled: Boolean = true,
    val lookSensitivity: Float = 1.0f,
    val graphicsQuality: GraphicsQuality = GraphicsQuality.HIGH,
)

data class PlayerSnapshot(
    val x: Float = WorldData.SPAWN_X,
    val y: Float = WorldData.sampleWalkableHeight(WorldData.SPAWN_X, WorldData.SPAWN_Z),
    val z: Float = WorldData.SPAWN_Z,
    val yaw: Float = WorldData.SPAWN_YAW,
    val pitch: Float = 0.04f,
)

data class AnimalMapDot(
    val x: Float,
    val z: Float,
    val kind: AnimalKind,
)

data class GameUiState(
    val mode: GameMode = GameMode.TITLE,
    val hasSavedProgress: Boolean = false,
    val discoveredRelicIds: Set<String> = emptySet(),
    val discoveredShardIds: Set<String> = emptySet(),
    val discoveredLoreIds: Set<String> = emptySet(),
    val fadedWallIds: Set<String> = emptySet(),
    val activatedSwitchIds: Set<String> = emptySet(),
    val ossuaryOpened: Boolean = false,
    val clockworkSolved: Boolean = false,
    val activeRelicOverlay: EchoRelic? = null,
    val activeLoreOverlay: LoreNote? = null,
    val showCodex: Boolean = false,
    val showPack: Boolean = false,
    val showMap: Boolean = false,
    val interactPrompt: InteractPrompt? = null,
    val player: PlayerSnapshot = PlayerSnapshot(),
    val isSprinting: Boolean = false,
    val beaconCooldownFraction: Float = 0f,
    val elapsedSeconds: Int = 0,
    val gateUnlocked: Boolean = false,
    val gameCompleted: Boolean = false,
    val zoneName: String = "Lantern Overlook",
    val statusBanner: String? = null,
    // Survival vitals (0..100)
    val health: Float = 100f,
    val hunger: Float = 100f,
    val hydration: Float = 100f,
    val inWater: Boolean = false,
    val piranhaAlert: Boolean = false,
    val piranhaThreatLevel: Float = 0f,
    val piranhaWardSeconds: Float = 0f,
    val hurtFlash: Float = 0f,
    val animalsHunted: Int = 0,
    val fishCaught: Int = 0,
    val visibleAnimals: List<AnimalMapDot> = emptyList(),
    val defeatCause: DefeatCause = DefeatCause.WARDEN,
    // Tools, Medicines, Raw Provisions & Interactive Activities
    val collectedToolIds: Set<String> = emptySet(),
    val collectedHerbIds: Set<String> = emptySet(),
    val stackedCairnIds: Set<String> = emptySet(),
    val poulticeCount: Int = 1,
    val tonicCount: Int = 0,
    val salveCount: Int = 0,
    val rawFoodCount: Int = 0,
    val bellsRungCount: Int = 0,
    val fishing: FishingUiState = FishingUiState(),
    // End-game horror guardian state
    val wardenActive: Boolean = false,
    val wardenX: Float = -18f,
    val wardenZ: Float = -18f,
    val wardenDistance: Float = 999f,
    val wardenStunned: Boolean = false,
    val settings: SettingsState = SettingsState(),
) {
    val relicsCollected: Int get() = discoveredRelicIds.size
    val totalRelics: Int get() = WorldData.relics.size
    val shardsCollected: Int get() = discoveredShardIds.size
    val totalShards: Int get() = WorldData.shards.size
    val loreCollected: Int get() = discoveredLoreIds.size
    val totalLore: Int get() = WorldData.loreNotes.size

    val completionPercent: Int
        get() {
            val totalItems = totalRelics + totalShards + totalLore + 2 // +2 for Ossuary seal & Spire puzzle
            var earned = relicsCollected + shardsCollected + loreCollected
            if (ossuaryOpened) earned += 1
            if (clockworkSolved) earned += 1
            return ((earned.toFloat() / totalItems.toFloat()) * 100f).toInt().coerceIn(0, 100)
        }

    val wardenThreatLevel: Float
        get() {
            if (!wardenActive || wardenStunned) return 0f
            return (1f - (wardenDistance / 28f)).coerceIn(0f, 1f)
        }

    val headingDegrees: Int
        get() {
            var deg = (-player.yaw * 180f / PI.toFloat()) % 360f
            if (deg < 0f) deg += 360f
            return deg.toInt()
        }
}

class SaveRepository(context: Context) {
    private val prefs = context.getSharedPreferences("veilhollow_save_v2", Context.MODE_PRIVATE)

    data class SavedGame(
        val relicIds: Set<String>,
        val shardIds: Set<String>,
        val loreIds: Set<String>,
        val fadedWallIds: Set<String>,
        val switchIds: Set<String>,
        val ossuaryOpened: Boolean,
        val clockworkSolved: Boolean,
        val playerX: Float,
        val playerZ: Float,
        val playerYaw: Float,
        val elapsedSeconds: Int,
        val completed: Boolean,
        val hasProgress: Boolean,
        val health: Float = 100f,
        val hunger: Float = 100f,
        val hydration: Float = 100f,
        val animalsHunted: Int = 0,
        val fishCaught: Int = 0,
        val toolIds: Set<String> = emptySet(),
        val cairnIds: Set<String> = emptySet(),
        val poultices: Int = 1,
        val tonics: Int = 0,
        val salves: Int = 0,
        val rawFood: Int = 0,
        val bellsRung: Int = 0,
    )

    fun loadGame(): SavedGame {
        val relics = parseIdSet(prefs.getString("relic_ids", "[]"))
        val shards = parseIdSet(prefs.getString("shard_ids", "[]"))
        val lore = parseIdSet(prefs.getString("lore_ids", "[]"))
        val walls = parseIdSet(prefs.getString("wall_ids", "[]"))
        val switches = parseIdSet(prefs.getString("switch_ids", "[]"))
        val tools = parseIdSet(prefs.getString("tool_ids", "[]"))
        val cairns = parseIdSet(prefs.getString("cairn_ids", "[]"))
        val ossuaryOpened = prefs.getBoolean("ossuary_opened", false)
        val clockworkSolved = prefs.getBoolean("clockwork_solved", false)
        val completed = prefs.getBoolean("completed", false)
        val elapsed = prefs.getInt("elapsed_seconds", 0)
        val x = prefs.getFloat("player_x", WorldData.SPAWN_X)
        val z = prefs.getFloat("player_z", WorldData.SPAWN_Z)
        val yaw = prefs.getFloat("player_yaw", WorldData.SPAWN_YAW)
        val health = prefs.getFloat("health", 100f).coerceIn(20f, 100f)
        val hunger = prefs.getFloat("hunger", 100f).coerceIn(20f, 100f)
        val hydration = prefs.getFloat("hydration", 100f).coerceIn(20f, 100f)
        val hunted = prefs.getInt("animals_hunted", 0)
        val fish = prefs.getInt("fish_caught", 0)
        val poultices = prefs.getInt("poultice_count", 1)
        val tonics = prefs.getInt("tonic_count", 0)
        val salves = prefs.getInt("salve_count", 0)
        val rawFood = prefs.getInt("raw_food_count", 0)
        val bells = prefs.getInt("bells_rung", 0)
        val hasProgress = relics.isNotEmpty() || shards.isNotEmpty() || lore.isNotEmpty() || tools.isNotEmpty() || elapsed > 5 || completed
        return SavedGame(
            relics, shards, lore, walls, switches, ossuaryOpened, clockworkSolved,
            x, z, yaw, elapsed, completed, hasProgress, health, hunger, hydration, hunted,
            fish, tools, cairns, poultices, tonics, salves, rawFood, bells
        )
    }

    fun saveGame(state: GameUiState, playerX: Float, playerZ: Float, playerYaw: Float) {
        prefs.edit()
            .putString("relic_ids", JSONArray(state.discoveredRelicIds.toList()).toString())
            .putString("shard_ids", JSONArray(state.discoveredShardIds.toList()).toString())
            .putString("lore_ids", JSONArray(state.discoveredLoreIds.toList()).toString())
            .putString("wall_ids", JSONArray(state.fadedWallIds.toList()).toString())
            .putString("switch_ids", JSONArray(state.activatedSwitchIds.toList()).toString())
            .putString("tool_ids", JSONArray(state.collectedToolIds.toList()).toString())
            .putString("cairn_ids", JSONArray(state.stackedCairnIds.toList()).toString())
            .putBoolean("ossuary_opened", state.ossuaryOpened)
            .putBoolean("clockwork_solved", state.clockworkSolved)
            .putFloat("player_x", playerX)
            .putFloat("player_z", playerZ)
            .putFloat("player_yaw", playerYaw)
            .putInt("elapsed_seconds", state.elapsedSeconds)
            .putBoolean("completed", state.gameCompleted)
            .putFloat("health", state.health)
            .putFloat("hunger", state.hunger)
            .putFloat("hydration", state.hydration)
            .putInt("animals_hunted", state.animalsHunted)
            .putInt("fish_caught", state.fishCaught)
            .putInt("poultice_count", state.poulticeCount)
            .putInt("tonic_count", state.tonicCount)
            .putInt("salve_count", state.salveCount)
            .putInt("raw_food_count", state.rawFoodCount)
            .putInt("bells_rung", state.bellsRungCount)
            .apply()
    }

    fun clearGame() {
        prefs.edit()
            .remove("relic_ids")
            .remove("shard_ids")
            .remove("lore_ids")
            .remove("wall_ids")
            .remove("switch_ids")
            .remove("tool_ids")
            .remove("cairn_ids")
            .remove("ossuary_opened")
            .remove("clockwork_solved")
            .remove("player_x")
            .remove("player_z")
            .remove("player_yaw")
            .remove("elapsed_seconds")
            .remove("completed")
            .remove("health")
            .remove("hunger")
            .remove("hydration")
            .remove("animals_hunted")
            .remove("fish_caught")
            .remove("poultice_count")
            .remove("tonic_count")
            .remove("salve_count")
            .remove("raw_food_count")
            .remove("bells_rung")
            .apply()
    }

    fun loadSettings(): SettingsState {
        val qualityStr = prefs.getString("graphics_quality", GraphicsQuality.HIGH.name)
        val quality = GraphicsQuality.entries.firstOrNull { it.name == qualityStr } ?: GraphicsQuality.HIGH
        return SettingsState(
            audioEnabled = prefs.getBoolean("audio_enabled", true),
            lookSensitivity = prefs.getFloat("look_sensitivity", 1.0f).coerceIn(0.4f, 2.0f),
            graphicsQuality = quality,
        )
    }

    fun saveSettings(settings: SettingsState) {
        prefs.edit()
            .putBoolean("audio_enabled", settings.audioEnabled)
            .putFloat("look_sensitivity", settings.lookSensitivity)
            .putString("graphics_quality", settings.graphicsQuality.name)
            .apply()
    }

    private fun parseIdSet(raw: String?): Set<String> {
        if (raw.isNullOrBlank()) return emptySet()
        return runCatching {
            val arr = JSONArray(raw)
            buildSet {
                for (i in 0 until arr.length()) add(arr.getString(i))
            }
        }.getOrDefault(emptySet())
    }
}
