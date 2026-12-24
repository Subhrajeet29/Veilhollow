package com.example.game

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.example.engine.VeilhollowRenderer
import com.example.engine.WorldEventListener
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

class GameViewModel(application: Application) : AndroidViewModel(application), WorldEventListener {

    private val saveRepo = SaveRepository(application.applicationContext)
    val audioEngine = AmbientAudioEngine()
    val renderer = VeilhollowRenderer(this)

    private val _uiState = MutableStateFlow(GameUiState())
    val uiState: StateFlow<GameUiState> = _uiState.asStateFlow()

    private var savedSnapshot: SaveRepository.SavedGame = saveRepo.loadGame()
    private var lastZone = "Lantern Overlook"
    private var fishingJob: kotlinx.coroutines.Job? = null

    init {
        val settings = saveRepo.loadSettings()
        renderer.setQuality(settings.graphicsQuality)
        renderer.lookSensitivity = settings.lookSensitivity
        audioEngine.setMuted(!settings.audioEnabled)
        _uiState.update {
            it.copy(hasSavedProgress = savedSnapshot.hasProgress, settings = settings)
        }

        viewModelScope.launch {
            var subTicks = 0
            var warnCooldown = 0
            while (true) {
                delay(250L)
                val s = _uiState.value
                val activePlay = s.mode == GameMode.PLAYING &&
                    s.activeRelicOverlay == null &&
                    s.activeLoreOverlay == null &&
                    !s.showCodex && !s.showMap
                if (activePlay) {
                    subTicks++
                    if (warnCooldown > 0) warnCooldown--
                    val dtSec = 0.25f
                    val sprintMult = if (s.isSprinting) 1.55f else 1.0f
                    val nextHunger = (s.hunger - 0.58f * sprintMult * dtSec).coerceIn(0f, 100f)
                    val nextHydration = (s.hydration - 0.74f * sprintMult * dtSec).coerceIn(0f, 100f)
                    var nextHealth = s.health
                    var cause: DefeatCause? = null

                    if (nextHunger > 65f && nextHydration > 65f && nextHealth < 100f && !s.piranhaAlert) {
                        nextHealth = (nextHealth + 1.6f * dtSec).coerceAtMost(100f)
                    } else {
                        if (nextHunger <= 0f) {
                            nextHealth -= 3.2f * dtSec
                            if (nextHealth <= 0f) cause = DefeatCause.STARVATION
                        }
                        if (nextHydration <= 0f) {
                            nextHealth -= 3.6f * dtSec
                            if (nextHealth <= 0f) cause = DefeatCause.DEHYDRATION
                        }
                    }

                    val nextFlash = (s.hurtFlash - 0.22f).coerceAtLeast(0f)
                    val nextWard = (s.piranhaWardSeconds - dtSec).coerceAtLeast(0f)
                    var banner = s.statusBanner
                    if (warnCooldown == 0 && cause == null) {
                        when {
                            nextHydration <= 20f && s.hydration > 20f -> {
                                banner = "Thirsty! Drink from a spring basin or lake edge"
                                warnCooldown = 28
                            }
                            nextHunger <= 20f && s.hunger > 20f -> {
                                banner = "Hungry! Hunt wildlife or fish off the pier"
                                warnCooldown = 28
                            }
                        }
                    }

                    if (cause != null || nextHealth <= 0f) {
                        triggerDefeat(cause ?: DefeatCause.STARVATION)
                    } else {
                        val secAdd = if (subTicks % 4 == 0) 1 else 0
                        _uiState.update {
                            it.copy(
                                elapsedSeconds = it.elapsedSeconds + secAdd,
                                health = nextHealth.coerceIn(0f, 100f),
                                hunger = nextHunger,
                                hydration = nextHydration,
                                piranhaWardSeconds = nextWard,
                                hurtFlash = nextFlash,
                                statusBanner = if (banner != s.statusBanner) banner else it.statusBanner,
                            )
                        }
                        if (banner != s.statusBanner) clearStatusBannerAfterDelay()
                        if (subTicks % 32 == 0) persistState()
                    }
                }
            }
        }
    }

    fun startNewGame() {
        saveRepo.clearGame()
        savedSnapshot = SaveRepository.SavedGame(
            emptySet(), emptySet(), emptySet(), emptySet(), emptySet(),
            false, false, WorldData.SPAWN_X, WorldData.SPAWN_Z, WorldData.SPAWN_YAW, 0, false, false,
            100f, 100f, 100f, 0, 0, emptySet(), emptySet(), 1, 0, 0, 0, 0
        )
        renderer.collectedRelics = emptySet()
        renderer.collectedShards = emptySet()
        renderer.collectedLore = emptySet()
        renderer.collectedTools = emptySet()
        renderer.collectedHerbs = emptySet()
        renderer.stackedCairns = emptySet()
        renderer.fadedWalls = emptySet()
        renderer.activeSwitches = emptySet()
        renderer.ossuaryOpened = false
        renderer.clockworkSolved = false
        renderer.gateUnlocked = false
        renderer.wardenActive = false
        renderer.resetWardenAwayFromPlayer()
        renderer.resetWildlife()
        renderer.teleportTo(WorldData.SPAWN_X, WorldData.SPAWN_Z, WorldData.SPAWN_YAW)
        renderer.cinematicTitleMode = false
        renderer.victoryCameraMode = false
        renderer.paused = false
        renderer.inputMoveX = 0f; renderer.inputMoveY = 0f; renderer.inputSprinting = false
        cancelFishing()
        audioEngine.setProgress(0f); audioEngine.setHorrorThreat(0f)

        _uiState.update {
            GameUiState(
                mode = GameMode.PLAYING,
                settings = it.settings,
                health = 100f,
                hunger = 100f,
                hydration = 100f,
                poulticeCount = 1,
                statusBanner = "Find hunting tools, forage herbs, fish on the pier & beware lake piranhas!",
            )
        }
        clearStatusBannerAfterDelay()
    }

    fun continueGame() {
        val save = savedSnapshot
        val unlocked = save.relicIds.size >= WorldData.relics.size
        val wardenOn = save.relicIds.size >= WorldData.WARDEN_AWAKEN_RELICS && !save.completed
        renderer.collectedRelics = save.relicIds
        renderer.collectedShards = save.shardIds
        renderer.collectedLore = save.loreIds
        renderer.collectedTools = save.toolIds
        renderer.stackedCairns = save.cairnIds
        renderer.fadedWalls = save.fadedWallIds
        renderer.activeSwitches = save.switchIds
        renderer.ossuaryOpened = save.ossuaryOpened
        renderer.clockworkSolved = save.clockworkSolved
        renderer.gateUnlocked = unlocked
        renderer.wardenActive = wardenOn
        if (wardenOn) renderer.resetWardenAwayFromPlayer()
        renderer.resetWildlife()
        renderer.teleportTo(save.playerX, save.playerZ, save.playerYaw)
        renderer.cinematicTitleMode = false
        renderer.victoryCameraMode = false
        renderer.paused = false
        audioEngine.setProgress(save.relicIds.size.toFloat() / WorldData.relics.size.toFloat())

        _uiState.update {
            it.copy(
                mode = GameMode.PLAYING,
                discoveredRelicIds = save.relicIds,
                discoveredShardIds = save.shardIds,
                discoveredLoreIds = save.loreIds,
                collectedToolIds = save.toolIds,
                stackedCairnIds = save.cairnIds,
                fadedWallIds = save.fadedWallIds,
                activatedSwitchIds = save.switchIds,
                ossuaryOpened = save.ossuaryOpened,
                clockworkSolved = save.clockworkSolved,
                gateUnlocked = unlocked,
                wardenActive = wardenOn,
                gameCompleted = save.completed,
                elapsedSeconds = save.elapsedSeconds,
                health = save.health,
                hunger = save.hunger,
                hydration = save.hydration,
                animalsHunted = save.animalsHunted,
                fishCaught = save.fishCaught,
                poulticeCount = save.poultices,
                tonicCount = save.tonics,
                salveCount = save.salves,
                rawFoodCount = save.rawFood,
                bellsRungCount = save.bellsRung,
                hurtFlash = 0f,
                activeRelicOverlay = null,
                activeLoreOverlay = null,
                showCodex = false,
                showPack = false,
                showMap = false,
                statusBanner = if (unlocked) "All echoes await at the Dawn Gate — beware the Hollow Warden!" else "Welcome back to Veilhollow",
            )
        }
        clearStatusBannerAfterDelay()
    }

    fun setJoystickInput(x: Float, y: Float) {
        renderer.inputMoveX = x.coerceIn(-1f, 1f)
        renderer.inputMoveY = y.coerceIn(-1f, 1f)
    }

    fun addLookDelta(dx: Float, dy: Float) {
        if (_uiState.value.mode == GameMode.PLAYING && !isOverlayOpen()) {
            renderer.addLookDelta(dx, dy)
        }
    }

    fun toggleSprint() {
        val next = !_uiState.value.isSprinting
        renderer.inputSprinting = next
        _uiState.update { it.copy(isSprinting = next) }
    }

    fun triggerJump() = renderer.requestJump()

    fun triggerBeaconPulse() {
        if (_uiState.value.beaconCooldownFraction > 0.01f) return
        renderer.requestBeaconPulse()
        audioEngine.playBeaconPulse()
        val msg = if (_uiState.value.wardenActive && _uiState.value.wardenDistance < 18f) {
            "Echo Pulse flares outward!"
        } else {
            "Golden wisps drift toward the nearest Echo"
        }
        _uiState.update { it.copy(statusBanner = msg) }
        clearStatusBannerAfterDelay()
    }

    fun triggerInteract() {
        val prompt = _uiState.value.interactPrompt ?: return
        when (prompt.type) {
            InteractType.RELIC -> {
                val relic = WorldData.relics.firstOrNull { it.id == prompt.id } ?: return
                val updatedRelics = _uiState.value.discoveredRelicIds + relic.id
                val unlocked = updatedRelics.size >= WorldData.relics.size
                val wardenJustWoke = updatedRelics.size >= WorldData.WARDEN_AWAKEN_RELICS && !_uiState.value.wardenActive
                renderer.collectedRelics = updatedRelics
                renderer.gateUnlocked = unlocked
                if (updatedRelics.size >= WorldData.WARDEN_AWAKEN_RELICS) {
                    renderer.wardenActive = true
                    if (wardenJustWoke) {
                        renderer.resetWardenAwayFromPlayer()
                        audioEngine.playHorrorSting()
                    }
                }
                renderer.triggerDiscoveryFlash()
                renderer.paused = true
                renderer.inputMoveX = 0f; renderer.inputMoveY = 0f
                audioEngine.setProgress(updatedRelics.size.toFloat() / WorldData.relics.size.toFloat())
                audioEngine.playRelicChime()

                _uiState.update {
                    it.copy(
                        discoveredRelicIds = updatedRelics,
                        gateUnlocked = unlocked,
                        wardenActive = updatedRelics.size >= WorldData.WARDEN_AWAKEN_RELICS,
                        activeRelicOverlay = relic,
                        interactPrompt = null,
                        hasSavedProgress = true,
                    )
                }
                persistState()
            }

            InteractType.SHARD -> {
                val shard = WorldData.shards.firstOrNull { it.id == prompt.id } ?: return
                val updated = _uiState.value.discoveredShardIds + shard.id
                renderer.collectedShards = updated
                renderer.triggerDiscoveryFlash()
                audioEngine.playShardChime()
                _uiState.update {
                    it.copy(
                        discoveredShardIds = updated,
                        interactPrompt = null,
                        hasSavedProgress = true,
                        statusBanner = "Echo Shard found (${updated.size}/${WorldData.shards.size}) · ${shard.title}",
                    )
                }
                clearStatusBannerAfterDelay()
                persistState()
            }

            InteractType.OSSUARY_MONOLITH -> {
                if (!prompt.isReady) {
                    _uiState.update { it.copy(statusBanner = "Awaken 2 Echo Relics to unseal the Ashen Monolith") }
                    clearStatusBannerAfterDelay()
                    return
                }
                renderer.ossuaryOpened = true
                renderer.triggerDiscoveryFlash()
                audioEngine.playStoneGrind(2.4)
                _uiState.update {
                    it.copy(
                        ossuaryOpened = true,
                        interactPrompt = null,
                        statusBanner = "The Ashen Monolith grinds open — an Echo Shard lies within!",
                    )
                }
                clearStatusBannerAfterDelay()
                persistState()
            }

            InteractType.LORE -> {
                val note = WorldData.loreNotes.firstOrNull { it.id == prompt.id } ?: return
                val updatedLore = _uiState.value.discoveredLoreIds + note.id
                renderer.collectedLore = updatedLore
                renderer.paused = true
                renderer.inputMoveX = 0f; renderer.inputMoveY = 0f
                audioEngine.playLoreTone()
                _uiState.update {
                    it.copy(discoveredLoreIds = updatedLore, activeLoreOverlay = note, hasSavedProgress = true)
                }
                persistState()
            }

            InteractType.SANCTUARY_GATE -> {
                if (!prompt.isReady) {
                    _uiState.update { it.copy(statusBanner = "The Astral Gate sleeps until all five Echoes awaken") }
                    clearStatusBannerAfterDelay()
                    return
                }
                renderer.victoryCameraMode = true
                renderer.wardenActive = false
                renderer.paused = false
                renderer.inputMoveX = 0f; renderer.inputMoveY = 0f
                renderer.triggerDiscoveryFlash()
                audioEngine.setHorrorThreat(0f)
                audioEngine.playVictorySwell()
                _uiState.update {
                    it.copy(mode = GameMode.VICTORY, gameCompleted = true, wardenActive = false, interactPrompt = null, hasSavedProgress = true)
                }
                persistState()
            }

            InteractType.HUNT_ANIMAL -> {
                val caught = renderer.harvestAnimal(prompt.id) ?: return
                val knifeMult = if ("tool_knife" in _uiState.value.collectedToolIds) 1.25f else 1.0f
                val foodGain = caught.hungerGain * knifeMult
                val hpGain = caught.healthGain * knifeMult
                audioEngine.playHuntStrike()
                _uiState.update {
                    it.copy(
                        hunger = (it.hunger + foodGain).coerceIn(0f, 100f),
                        health = (it.health + hpGain).coerceIn(0f, 100f),
                        rawFoodCount = it.rawFoodCount + 1,
                        animalsHunted = it.animalsHunted + 1,
                        interactPrompt = null,
                        statusBanner = "Hunted ${caught.name}! +${foodGain.toInt()} Food · +1 Raw Meat to cook!",
                    )
                }
                clearStatusBannerAfterDelay()
                persistState()
            }

            InteractType.COLLECT_TOOL -> {
                val tool = WorldData.huntingTools.firstOrNull { it.id == prompt.id } ?: return
                val updated = _uiState.value.collectedToolIds + tool.id
                renderer.collectedTools = updated
                renderer.triggerDiscoveryFlash()
                audioEngine.playToolFound()
                _uiState.update {
                    it.copy(
                        collectedToolIds = updated,
                        interactPrompt = null,
                        statusBanner = "Found ${tool.title}! ${tool.perk}",
                    )
                }
                clearStatusBannerAfterDelay()
                persistState()
            }

            InteractType.FORAGE_HERB -> {
                val herb = WorldData.worldHerbs.firstOrNull { it.id == prompt.id } ?: return
                val updated = _uiState.value.collectedHerbIds + herb.id
                renderer.collectedHerbs = updated
                audioEngine.playShardChime()
                _uiState.update {
                    it.copy(
                        collectedHerbIds = updated,
                        poulticeCount = it.poulticeCount + if (herb.medicine == MedicineKind.POULTICE) 1 else 0,
                        tonicCount = it.tonicCount + if (herb.medicine == MedicineKind.TONIC) 1 else 0,
                        salveCount = it.salveCount + if (herb.medicine == MedicineKind.SALVE) 1 else 0,
                        interactPrompt = null,
                        statusBanner = "Gathered ${herb.medicine.title} — open Pack to use!",
                    )
                }
                clearStatusBannerAfterDelay()
                persistState()
            }

            InteractType.CAMPFIRE -> {
                audioEngine.playCampfireCook()
                _uiState.update {
                    if (it.rawFoodCount > 0) {
                        it.copy(
                            rawFoodCount = it.rawFoodCount - 1,
                            hunger = (it.hunger + 50f).coerceIn(0f, 100f),
                            health = (it.health + 32f).coerceIn(0f, 100f),
                            hydration = (it.hydration + 10f).coerceIn(0f, 100f),
                            statusBanner = "Roasted meal by the fire! +50 Food · +32 HP",
                        )
                    } else {
                        it.copy(
                            health = (it.health + 22f).coerceIn(0f, 100f),
                            statusBanner = "Warmed by the campfire (+22 HP). Bring fish or meat to cook!",
                        )
                    }
                }
                clearStatusBannerAfterDelay()
                persistState()
            }

            InteractType.RING_BELL -> {
                renderer.repelWardenFromBell()
                audioEngine.playBellResonance()
                _uiState.update {
                    it.copy(
                        health = (it.health + 12f).coerceIn(0f, 100f),
                        hydration = (it.hydration + 10f).coerceIn(0f, 100f),
                        bellsRungCount = it.bellsRungCount + 1,
                        statusBanner = "The brass bell echoes — soothing mist heals +12 HP & drives back the Warden!",
                    )
                }
                clearStatusBannerAfterDelay()
                persistState()
            }

            InteractType.STACK_CAIRN -> {
                val cairn = WorldData.cairnSites.firstOrNull { it.id == prompt.id } ?: return
                val updated = _uiState.value.stackedCairnIds + cairn.id
                renderer.stackedCairns = updated
                audioEngine.playStoneGrind(1.1)
                audioEngine.playHealChime()
                _uiState.update {
                    it.copy(
                        stackedCairnIds = updated,
                        poulticeCount = it.poulticeCount + 1,
                        health = (it.health + 15f).coerceIn(0f, 100f),
                        interactPrompt = null,
                        statusBanner = "${cairn.name} built! +1 Moonleaf Poultice · +15 HP",
                    )
                }
                clearStatusBannerAfterDelay()
                persistState()
            }

            InteractType.FISH -> startFishing()

            InteractType.DRINK_WATER -> {
                val spring = WorldData.waterSprings.firstOrNull { it.id == prompt.id }
                val hydroGain = spring?.hydrationGain ?: 36f
                val hpGain = spring?.healthGain ?: 4f
                audioEngine.playDrinkWater()
                _uiState.update {
                    it.copy(
                        hydration = (it.hydration + hydroGain).coerceIn(0f, 100f),
                        health = (it.health + hpGain).coerceIn(0f, 100f),
                        statusBanner = if (spring != null) {
                            "Drank from ${spring.name}! +${hydroGain.toInt()} Water"
                        } else {
                            "Hydrated at the lake edge (+${hydroGain.toInt()} Water) — step back from piranhas!"
                        },
                    )
                }
                clearStatusBannerAfterDelay()
                persistState()
            }
        }
    }

    fun startFishing() {
        val usingRod = "tool_rod" in _uiState.value.collectedToolIds
        fishingJob?.cancel()
        renderer.paused = true
        renderer.inputMoveX = 0f; renderer.inputMoveY = 0f
        audioEngine.playCastLine()
        val sweetHalf = if (usingRod) 0.20f else 0.14f
        val center = 0.30f + kotlin.random.Random.nextFloat() * 0.40f
        _uiState.update {
            it.copy(
                showPack = false, showCodex = false, showMap = false,
                fishing = FishingUiState(
                    phase = FishingPhase.WAITING_BITE,
                    markerPos = 0.1f,
                    sweetStart = (center - sweetHalf).coerceAtLeast(0.08f),
                    sweetEnd = (center + sweetHalf).coerceAtMost(0.92f),
                    usingRod = usingRod,
                ),
            )
        }
        fishingJob = viewModelScope.launch {
            val waitMs = if (usingRod) 1100L + kotlin.random.Random.nextLong(700L) else 1700L + kotlin.random.Random.nextLong(1000L)
            delay(waitMs)
            audioEngine.playFishBite()
            _uiState.update { it.copy(fishing = it.fishing.copy(phase = FishingPhase.BITE_WINDOW, markerPos = 0.05f)) }
            var pos = 0.05f
            var dir = 1f
            val stepSpeed = if (usingRod) 0.022f else 0.032f
            var elapsed = 0L
            while (elapsed < 6000L && _uiState.value.fishing.phase == FishingPhase.BITE_WINDOW) {
                delay(24L)
                elapsed += 24L
                pos += dir * stepSpeed
                if (pos >= 0.98f) { pos = 0.98f; dir = -1f }
                if (pos <= 0.02f) { pos = 0.02f; dir = 1f }
                _uiState.update { it.copy(fishing = it.fishing.copy(markerPos = pos)) }
            }
            if (_uiState.value.fishing.phase == FishingPhase.BITE_WINDOW) {
                audioEngine.playWaterSplash()
                _uiState.update { it.copy(fishing = it.fishing.copy(phase = FishingPhase.MISSED)) }
            }
        }
    }

    fun reelFishing() {
        val f = _uiState.value.fishing
        if (f.phase != FishingPhase.BITE_WINDOW) return
        fishingJob?.cancel()
        val hit = f.markerPos in f.sweetStart..f.sweetEnd
        if (hit) {
            val caught = pickRandomFish(f.usingRod)
            val bonusCount = if (f.usingRod) 2 else 1
            audioEngine.playCatchFish()
            _uiState.update {
                it.copy(
                    fishCaught = it.fishCaught + bonusCount,
                    rawFoodCount = it.rawFoodCount + bonusCount,
                    hunger = (it.hunger + caught.hungerGain * 0.45f).coerceIn(0f, 100f),
                    hydration = (it.hydration + caught.waterGain).coerceIn(0f, 100f),
                    fishing = f.copy(phase = FishingPhase.CAUGHT, lastCatch = caught),
                    statusBanner = "Caught ${bonusCount}× ${caught.name}! Cook at a campfire or eat from Pack.",
                )
            }
            clearStatusBannerAfterDelay()
            persistState()
        } else {
            audioEngine.playWaterSplash()
            _uiState.update { it.copy(fishing = f.copy(phase = FishingPhase.MISSED)) }
        }
    }

    fun cancelFishing() {
        fishingJob?.cancel()
        fishingJob = null
        renderer.paused = false
        _uiState.update { it.copy(fishing = FishingUiState()) }
    }

    private fun pickRandomFish(usingRod: Boolean): FishSpecies {
        val roll = kotlin.random.Random.nextInt(100)
        return when {
            usingRod && roll < 32 -> WorldData.fishTable[2] // rare Golden Aurora Trout!
            roll < 16 -> WorldData.fishTable[2]
            roll < 52 -> WorldData.fishTable[1] // Crimson Piranha Fillet!
            else -> WorldData.fishTable[0]      // Silver Lake Perch
        }
    }

    fun useMedicine(kind: MedicineKind) {
        val s = _uiState.value
        val available = when (kind) {
            MedicineKind.POULTICE -> s.poulticeCount
            MedicineKind.TONIC -> s.tonicCount
            MedicineKind.SALVE -> s.salveCount
        }
        if (available <= 0) return
        audioEngine.playHealChime()
        _uiState.update {
            it.copy(
                poulticeCount = if (kind == MedicineKind.POULTICE) it.poulticeCount - 1 else it.poulticeCount,
                tonicCount = if (kind == MedicineKind.TONIC) it.tonicCount - 1 else it.tonicCount,
                salveCount = if (kind == MedicineKind.SALVE) it.salveCount - 1 else it.salveCount,
                health = (it.health + kind.heal).coerceIn(0f, 100f),
                hunger = (it.hunger + kind.food).coerceIn(0f, 100f),
                hydration = (it.hydration + kind.water).coerceIn(0f, 100f),
                piranhaWardSeconds = maxOf(it.piranhaWardSeconds, kind.wardSeconds),
                statusBanner = "Used ${kind.title}! ${kind.perk}",
            )
        }
        clearStatusBannerAfterDelay()
        persistState()
    }

    fun eatRawProvision() {
        if (_uiState.value.rawFoodCount <= 0) return
        audioEngine.playHuntStrike()
        _uiState.update {
            it.copy(
                rawFoodCount = it.rawFoodCount - 1,
                hunger = (it.hunger + 26f).coerceIn(0f, 100f),
                health = (it.health + 12f).coerceIn(0f, 100f),
                statusBanner = "Ate trail ration (+26 Food · +12 HP). Tip: cook at campfires for 2× bonus!",
            )
        }
        clearStatusBannerAfterDelay()
        persistState()
    }

    fun dismissRelicOverlay() {
        val s = _uiState.value
        renderer.paused = false
        val msg = when {
            s.gateUnlocked -> "The Dawn Gate is open — flee the Hollow Warden to the Sanctuary!"
            s.wardenActive -> "A chilling howl echoes... The Hollow Warden awakens!"
            else -> null
        }
        _uiState.update { it.copy(activeRelicOverlay = null, statusBanner = msg) }
        if (msg != null) clearStatusBannerAfterDelay()
    }

    fun dismissLoreOverlay() {
        renderer.paused = false
        _uiState.update { it.copy(activeLoreOverlay = null) }
    }

    fun toggleCodex() {
        val next = !_uiState.value.showCodex
        renderer.paused = next
        renderer.inputMoveX = 0f; renderer.inputMoveY = 0f
        _uiState.update { it.copy(showCodex = next, showPack = false, showMap = false) }
    }

    fun togglePack() {
        val next = !_uiState.value.showPack
        renderer.paused = next
        renderer.inputMoveX = 0f; renderer.inputMoveY = 0f
        _uiState.update { it.copy(showPack = next, showCodex = false, showMap = false) }
    }

    fun toggleMap() {
        val next = !_uiState.value.showMap
        renderer.paused = next
        renderer.inputMoveX = 0f; renderer.inputMoveY = 0f
        _uiState.update { it.copy(showMap = next, showCodex = false, showPack = false) }
    }

    fun openPause() {
        renderer.paused = true
        renderer.inputMoveX = 0f; renderer.inputMoveY = 0f
        _uiState.update { it.copy(mode = GameMode.PAUSED, showCodex = false, showPack = false, showMap = false) }
        persistState()
    }

    fun resumeGame() {
        renderer.paused = false
        renderer.victoryCameraMode = false
        _uiState.update { it.copy(mode = GameMode.PLAYING) }
    }

    fun retryAfterCaught() {
        cancelFishing()
        renderer.teleportTo(WorldData.SPAWN_X, WorldData.SPAWN_Z, WorldData.SPAWN_YAW)
        renderer.resetWardenAwayFromPlayer()
        renderer.resetWildlife()
        renderer.paused = false
        audioEngine.setHorrorThreat(0f)
        _uiState.update {
            it.copy(
                mode = GameMode.PLAYING,
                health = 100f,
                hunger = it.hunger.coerceAtLeast(65f),
                hydration = it.hydration.coerceAtLeast(65f),
                hurtFlash = 0f,
                piranhaAlert = false,
                piranhaThreatLevel = 0f,
                piranhaWardSeconds = 0f,
                statusBanner = "You recover at the lantern overlook. Stay hydrated & watch the water!",
            )
        }
        clearStatusBannerAfterDelay()
    }

    fun keepExploringAfterVictory() {
        renderer.victoryCameraMode = false
        renderer.wardenActive = false
        renderer.paused = false
        renderer.teleportTo(0f, 6.2f, 0f)
        audioEngine.setHorrorThreat(0f)
        _uiState.update {
            it.copy(mode = GameMode.PLAYING, wardenActive = false, statusBanner = "Dawn rests over Veilhollow. Find all 10 Echo Shards!")
        }
        clearStatusBannerAfterDelay()
    }

    fun returnToSanctuary() {
        renderer.teleportTo(WorldData.SANCTUARY_X, 11.5f, 0f)
        renderer.paused = false
        _uiState.update { it.copy(mode = GameMode.PLAYING, statusBanner = "Returned to Astral Sanctuary") }
        clearStatusBannerAfterDelay()
    }

    fun toggleAudio() {
        val updated = _uiState.value.settings.copy(audioEnabled = !_uiState.value.settings.audioEnabled)
        audioEngine.setMuted(!updated.audioEnabled)
        saveRepo.saveSettings(updated)
        _uiState.update { it.copy(settings = updated) }
    }

    fun updateSensitivity(value: Float) {
        val updated = _uiState.value.settings.copy(lookSensitivity = value.coerceIn(0.4f, 2.0f))
        renderer.lookSensitivity = updated.lookSensitivity
        saveRepo.saveSettings(updated)
        _uiState.update { it.copy(settings = updated) }
    }

    fun updateQuality(quality: GraphicsQuality) {
        val updated = _uiState.value.settings.copy(graphicsQuality = quality)
        renderer.setQuality(quality)
        saveRepo.saveSettings(updated)
        _uiState.update { it.copy(settings = updated) }
    }

    fun handleBackPressed(): Boolean {
        val s = _uiState.value
        return when {
            s.activeRelicOverlay != null -> { dismissRelicOverlay(); true }
            s.activeLoreOverlay != null -> { dismissLoreOverlay(); true }
            s.fishing.phase != FishingPhase.IDLE -> { cancelFishing(); true }
            s.showPack -> { togglePack(); true }
            s.showCodex -> { toggleCodex(); true }
            s.showMap -> { toggleMap(); true }
            s.mode == GameMode.PAUSED -> { resumeGame(); true }
            s.mode == GameMode.PLAYING -> { openPause(); true }
            else -> false
        }
    }

    fun onAppPause() {
        audioEngine.stop()
        if (_uiState.value.mode == GameMode.PLAYING) persistState()
    }

    fun onAppResume() = audioEngine.start()

    private fun isOverlayOpen(): Boolean {
        val s = _uiState.value
        return s.showCodex || s.showPack || s.showMap || s.fishing.phase != FishingPhase.IDLE ||
            s.activeRelicOverlay != null || s.activeLoreOverlay != null
    }

    private fun persistState() {
        saveRepo.saveGame(_uiState.value, renderer.playerX, renderer.playerZ, renderer.playerYaw)
        savedSnapshot = saveRepo.loadGame()
    }

    private fun clearStatusBannerAfterDelay() {
        viewModelScope.launch {
            delay(3800L)
            _uiState.update { it.copy(statusBanner = null) }
        }
    }

    override fun onHudSnapshot(
        player: PlayerSnapshot,
        prompt: InteractPrompt?,
        zoneName: String,
        beaconCooldownFrac: Float,
        wardenX: Float,
        wardenZ: Float,
        wardenDistance: Float,
        wardenStunned: Boolean,
        inWater: Boolean,
        piranhaAlert: Boolean,
        piranhaThreat: Float,
        visibleAnimals: List<AnimalMapDot>,
    ) {
        val zoneChangedBanner = if (zoneName != lastZone && _uiState.value.mode == GameMode.PLAYING) {
            lastZone = zoneName; zoneName
        } else null
        val wardenThreat = if (_uiState.value.wardenActive && !wardenStunned) (1f - (wardenDistance / 28f)).coerceIn(0f, 1f) else 0f
        audioEngine.setHorrorThreat(maxOf(wardenThreat, piranhaThreat * 0.72f))
        _uiState.update {
            it.copy(
                player = player,
                interactPrompt = prompt,
                zoneName = zoneName,
                beaconCooldownFraction = beaconCooldownFrac,
                wardenX = wardenX,
                wardenZ = wardenZ,
                wardenDistance = wardenDistance,
                wardenStunned = wardenStunned,
                inWater = inWater,
                piranhaAlert = piranhaAlert,
                piranhaThreatLevel = piranhaThreat,
                visibleAnimals = visibleAnimals,
                statusBanner = it.statusBanner ?: zoneChangedBanner,
            )
        }
        if (zoneChangedBanner != null) clearStatusBannerAfterDelay()
    }

    override fun onFootstep() = audioEngine.playFootstep()

    override fun onWaterSplash() = audioEngine.playWaterSplash()

    override fun onWallFaded(wallId: String) {
        val updated = _uiState.value.fadedWallIds + wallId
        renderer.fadedWalls = updated
        audioEngine.playStoneGrind(1.6)
        _uiState.update { it.copy(fadedWallIds = updated, statusBanner = "An illusory wall shatters into cyan mist!") }
        clearStatusBannerAfterDelay()
        persistState()
    }

    override fun onSwitchActivated(switchId: String, order: Int, allSolved: Boolean) {
        val updated = _uiState.value.activatedSwitchIds + switchId
        renderer.activeSwitches = updated
        if (allSolved) {
            renderer.clockworkSolved = true
            audioEngine.playStoneGrind(2.5)
            audioEngine.playRelicChime()
        } else {
            audioEngine.playSwitchTone(order)
        }
        _uiState.update {
            it.copy(
                activatedSwitchIds = updated,
                clockworkSolved = allSolved || it.clockworkSolved,
                statusBanner = if (allSolved) "The Clockwork Spire aligns! A hidden Inscription & Shard awaken!" else "Plate $order/3 activated!",
            )
        }
        clearStatusBannerAfterDelay()
        persistState()
    }

    override fun onWardenStunned() {
        audioEngine.playBeaconPulse()
        _uiState.update { it.copy(statusBanner = "The Hollow Warden recoils from your Echo Pulse!") }
        clearStatusBannerAfterDelay()
    }

    override fun onPiranhaBite(damage: Float) {
        if (_uiState.value.mode != GameMode.PLAYING) return
        val warded = _uiState.value.piranhaWardSeconds > 0f
        val actualDamage = if (warded) damage * 0.5f else damage
        audioEngine.playPiranhaBite()
        val nextHp = (_uiState.value.health - actualDamage).coerceAtLeast(0f)
        if (nextHp <= 0f) {
            triggerDefeat(DefeatCause.PIRANHAS)
        } else {
            _uiState.update {
                it.copy(
                    health = nextHp,
                    hurtFlash = if (warded) 0.55f else 1.0f,
                    statusBanner = if (warded) {
                        "Ward Tonic halved the piranha bite! Leave the water."
                    } else {
                        "Piranha bite! Get out of the water or trigger Echo Pulse!"
                    },
                )
            }
            clearStatusBannerAfterDelay()
        }
    }

    override fun onPiranhaScattered() {
        _uiState.update { it.copy(statusBanner = "Your Echo Pulse scatters the piranha swarm!") }
        clearStatusBannerAfterDelay()
    }

    override fun onPlayerCaught() = triggerDefeat(DefeatCause.WARDEN)

    private fun triggerDefeat(cause: DefeatCause) {
        if (_uiState.value.mode == GameMode.CAUGHT) return
        renderer.paused = true
        renderer.inputMoveX = 0f; renderer.inputMoveY = 0f
        audioEngine.playHorrorSting()
        _uiState.update {
            it.copy(
                mode = GameMode.CAUGHT,
                health = 0f,
                defeatCause = cause,
                piranhaAlert = false,
                piranhaThreatLevel = 0f,
            )
        }
    }

    override fun onCleared() {
        super.onCleared()
        audioEngine.stop()
    }
}
