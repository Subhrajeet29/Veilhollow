package com.example.engine

import android.opengl.GLES20
import android.opengl.GLSurfaceView
import android.opengl.Matrix
import com.example.game.AnimalKind
import com.example.game.AnimalMapDot
import com.example.game.AnimalSpawn
import com.example.game.GraphicsQuality
import com.example.game.InteractPrompt
import com.example.game.InteractType
import com.example.game.PlayerSnapshot
import com.example.game.WorldData
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.concurrent.atomic.AtomicBoolean
import javax.microedition.khronos.egl.EGLConfig
import javax.microedition.khronos.opengles.GL10
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt
import kotlin.random.Random

interface WorldEventListener {
    fun onHudSnapshot(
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
    )
    fun onFootstep()
    fun onWaterSplash()
    fun onWallFaded(wallId: String)
    fun onSwitchActivated(switchId: String, order: Int, allSolved: Boolean)
    fun onWardenStunned()
    fun onPiranhaBite(damage: Float)
    fun onPiranhaScattered()
    fun onPlayerCaught()
}

class VeilhollowRenderer(
    private val listener: WorldEventListener,
) : GLSurfaceView.Renderer {

    private lateinit var skyProgram: ShaderProgram
    private lateinit var terrainProgram: ShaderProgram
    private lateinit var solidProgram: ShaderProgram
    private lateinit var waterProgram: ShaderProgram
    private lateinit var particleProgram: ShaderProgram
    private lateinit var beamProgram: ShaderProgram

    private lateinit var skyMesh: GpuMesh
    private lateinit var terrainMesh: GpuMesh
    private lateinit var waterMesh: GpuMesh
    private lateinit var staticWorldMesh: GpuMesh
    private lateinit var relicCrystalMesh: GpuMesh
    private lateinit var shardMesh: GpuMesh
    private lateinit var loreSigilMesh: GpuMesh
    private lateinit var gateOuterRing: GpuMesh
    private lateinit var gateInnerRing: GpuMesh
    private lateinit var gateCoreDisc: GpuMesh
    private lateinit var gearLargeMesh: GpuMesh
    private lateinit var gearMedMesh: GpuMesh
    private lateinit var gearSmallMesh: GpuMesh
    private lateinit var switchPlateMesh: GpuMesh
    private lateinit var lockedMonolithMesh: GpuMesh
    private lateinit var illusoryWallMesh: GpuMesh
    private lateinit var wardenMesh: GpuMesh
    private lateinit var piranhaMesh: GpuMesh
    private lateinit var stagMesh: GpuMesh
    private lateinit var rabbitMesh: GpuMesh
    private lateinit var flameMesh: GpuMesh
    private lateinit var herbMesh: GpuMesh
    private lateinit var cairnStackMesh: GpuMesh
    private lateinit var knifeMesh: GpuMesh
    private lateinit var bowMesh: GpuMesh
    private lateinit var rodMesh: GpuMesh
    private lateinit var snareMesh: GpuMesh
    private lateinit var beamMesh: GpuMesh
    private lateinit var particleMesh: GpuMesh

    private val wispCount = 42
    private var wispVbo = 0
    private val wispData = FloatArray(wispCount * GpuMesh.FLOATS_PER_VERTEX)
    private val wispBuffer = ByteBuffer.allocateDirect(wispData.size * 4)
        .order(ByteOrder.nativeOrder())
        .asFloatBuffer()
    @Volatile private var wispTimer = 0f
    private var wispOriginX = 0f; private var wispOriginY = 0f; private var wispOriginZ = 0f
    private var wispTargetX = 0f; private var wispTargetY = 0f; private var wispTargetZ = 0f

    private val projMatrix = FloatArray(16)
    private val viewMatrix = FloatArray(16)
    private val viewProjMatrix = FloatArray(16)
    private val modelMatrix = FloatArray(16)
    private val skyViewProj = FloatArray(16)
    private val skyModel = FloatArray(16)
    private val identityMatrix = FloatArray(16).also { Matrix.setIdentityM(it, 0) }

    @Volatile var inputMoveX = 0f
    @Volatile var inputMoveY = 0f
    @Volatile var inputSprinting = false
    @Volatile var lookSensitivity = 1.0f
    @Volatile var highQuality = true
    @Volatile var cinematicTitleMode = true
    @Volatile var victoryCameraMode = false
    @Volatile var paused = false

    private val lookLock = Any()
    private var pendingYawDelta = 0f
    private var pendingPitchDelta = 0f
    private val jumpRequested = AtomicBoolean(false)
    private val beaconRequested = AtomicBoolean(false)

    // Progression mirrors
    @Volatile var collectedRelics: Set<String> = emptySet()
    @Volatile var collectedShards: Set<String> = emptySet()
    @Volatile var collectedLore: Set<String> = emptySet()
    @Volatile var collectedTools: Set<String> = emptySet()
    @Volatile var collectedHerbs: Set<String> = emptySet()
    @Volatile var stackedCairns: Set<String> = emptySet()
    @Volatile var fadedWalls: Set<String> = emptySet()
    @Volatile var activeSwitches: Set<String> = emptySet()
    @Volatile var ossuaryOpened = false
    @Volatile var clockworkSolved = false
    @Volatile var gateUnlocked = false

    // Player physical state
    @Volatile var playerX = WorldData.SPAWN_X
    @Volatile var playerY = WorldData.sampleWalkableHeight(WorldData.SPAWN_X, WorldData.SPAWN_Z)
    @Volatile var playerZ = WorldData.SPAWN_Z
    @Volatile var playerYaw = WorldData.SPAWN_YAW
    @Volatile var playerPitch = 0.04f

    // Hollow Warden end-game horror stalker state
    @Volatile var wardenActive = false
    private var wardenX = -22f
    private var wardenZ = -22f
    private var wardenStunTimer = 0f
    private var caughtCooldown = 0f

    // Piranha swarm state (water hunts the player!)
    private class PiranhaEntity(
        var x: Float,
        var z: Float,
        val homeX: Float,
        val homeZ: Float,
        var yaw: Float,
        val phase: Float,
        var scatterTimer: Float = 0f,
        var leapPhase: Float = 0f,
    )
    private val piranhas = WorldData.piranhaSpawns.mapIndexed { idx, (px, pz) ->
        PiranhaEntity(px, pz, px, pz, idx * 0.7f, idx * 1.37f)
    }
    private var piranhaBiteCooldown = 0f
    private var piranhaThreat = 0f
    private var piranhaAlert = false
    private var playerInWater = false

    // Wild hunting animals state (Stags & Rabbits)
    private class AnimalEntity(
        val spawn: AnimalSpawn,
        var x: Float,
        var z: Float,
        var yaw: Float,
        var dirX: Float,
        var dirZ: Float,
        var wanderTimer: Float,
        var hopPhase: Float,
        var respawnTimer: Float = 0f,
    )
    private val animals = WorldData.animalSpawns.mapIndexed { idx, sp ->
        val a = idx * 1.13f
        AnimalEntity(sp, sp.homeX, sp.homeZ, a, sin(a), cos(a), 2f + (idx % 4), idx * 0.8f)
    }
    private val animalLock = Any()

    // Smooth visual animations
    private var monolithSinkProgress = 0f
    private var currentDesaturate = 0f
    private var verticalVel = 0f
    private var isGrounded = true
    private var smoothedYaw = WorldData.SPAWN_YAW
    private var smoothedPitch = 0.04f
    private var headBobPhase = 0f
    private var stepAccum = 0f
    private var smoothedProgress = 0f
    private var beaconCooldown = 0f
    private var flashIntensity = 0f

    private var simTime = 0f
    private var lastFrameNanos = 0L
    private var hudReportAccum = 0f
    private var initStage = 0

    fun addLookDelta(dxPixels: Float, dyPixels: Float) {
        val sens = 0.0038f * lookSensitivity
        synchronized(lookLock) {
            pendingYawDelta -= dxPixels * sens
            pendingPitchDelta -= dyPixels * sens
        }
    }

    fun requestJump() = jumpRequested.set(true)
    fun requestBeaconPulse() = beaconRequested.set(true)
    fun triggerDiscoveryFlash() { flashIntensity = 1.0f }
    fun setQuality(quality: GraphicsQuality) { highQuality = quality == GraphicsQuality.HIGH }

    fun teleportTo(x: Float, z: Float, yaw: Float) {
        playerX = x; playerZ = z
        playerY = WorldData.sampleWalkableHeight(x, z)
        playerYaw = yaw; smoothedYaw = yaw
        playerPitch = 0.04f; smoothedPitch = 0.04f
        verticalVel = 0f; isGrounded = true
    }

    fun resetWardenAwayFromPlayer() {
        // Place Warden across the valley away from Sanctuary so player gets breathing room on retry
        wardenX = 28f
        wardenZ = -30f
        wardenStunTimer = 2.0f
        caughtCooldown = 2.5f
    }

    fun resetWildlife() {
        synchronized(animalLock) {
            animals.forEach { a ->
                a.x = a.spawn.homeX
                a.z = a.spawn.homeZ
                a.respawnTimer = 0f
            }
        }
        piranhas.forEach { p ->
            p.x = p.homeX
            p.z = p.homeZ
            p.scatterTimer = 1.5f
        }
        piranhaBiteCooldown = 1.0f
        piranhaThreat = 0f
        piranhaAlert = false
    }

    /**
     * Marks an animal hunted and schedules its meadow respawn. Returns its AnimalSpawn if successful.
     */
    fun harvestAnimal(animalId: String): AnimalSpawn? {
        synchronized(animalLock) {
            val target = animals.firstOrNull { it.spawn.id == animalId && it.respawnTimer <= 0f } ?: return null
            target.respawnTimer = 38f
            // Spawn slightly displaced near its home meadow when it returns later
            target.x = target.spawn.homeX
            target.z = target.spawn.homeZ
            flashIntensity = max(flashIntensity, 0.45f)
            return target.spawn
        }
    }

    fun repelWardenFromBell() {
        flashIntensity = max(flashIntensity, 0.65f)
        if (!wardenActive) return
        val dx = wardenX - playerX; val dz = wardenZ - playerZ
        val d = sqrt(dx * dx + dz * dz).coerceAtLeast(0.1f)
        wardenX += (dx / d) * 16f
        wardenZ += (dz / d) * 16f
        wardenStunTimer = max(wardenStunTimer, 6.0f)
    }

    override fun onSurfaceCreated(gl: GL10?, config: EGLConfig?) {
        GLES20.glClearColor(0.03f, 0.06f, 0.10f, 1.0f)
        GLES20.glEnable(GLES20.GL_DEPTH_TEST)
        GLES20.glDepthFunc(GLES20.GL_LEQUAL)
        GLES20.glDisable(GLES20.GL_CULL_FACE)
        initStage = 0
        lastFrameNanos = System.nanoTime()
    }

    override fun onSurfaceChanged(gl: GL10?, width: Int, height: Int) {
        val w = max(width, 1); val h = max(height, 1)
        GLES20.glViewport(0, 0, w, h)
        val aspect = w.toFloat() / h.toFloat()
        val fov = if (aspect < 0.85f) 66f else 58f
        Matrix.perspectiveM(projMatrix, 0, fov, aspect, 0.25f, 260f)
    }

    override fun onDrawFrame(gl: GL10?) {
        // Fast staged initialization ensures Frame 1 swaps in <20ms for SurfaceSyncGroup
        when (initStage) {
            0 -> {
                GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT or GLES20.GL_DEPTH_BUFFER_BIT)
                initStage = 1; lastFrameNanos = System.nanoTime(); return
            }
            1 -> {
                skyProgram = ShaderProgram(Shaders.SKY_VERT, Shaders.SKY_FRAG, "Sky")
                terrainProgram = ShaderProgram(Shaders.TERRAIN_VERT, Shaders.TERRAIN_FRAG, "Terrain")
                skyMesh = MeshBuilder.buildSkyDome(radius = 185f)
                terrainMesh = MeshBuilder.buildTerrain(gridSize = 68)
                GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT or GLES20.GL_DEPTH_BUFFER_BIT)
                initStage = 2; lastFrameNanos = System.nanoTime(); return
            }
            2 -> {
                solidProgram = ShaderProgram(Shaders.SOLID_VERT, Shaders.SOLID_FRAG, "Solid")
                waterProgram = ShaderProgram(Shaders.WATER_VERT, Shaders.WATER_FRAG, "Water")
                particleProgram = ShaderProgram(Shaders.PARTICLE_VERT, Shaders.PARTICLE_FRAG, "Particle")
                beamProgram = ShaderProgram(Shaders.BEAM_VERT, Shaders.BEAM_FRAG, "Beam")
                waterMesh = MeshBuilder.buildWaterPlane(gridSize = 28)
                GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT or GLES20.GL_DEPTH_BUFFER_BIT)
                initStage = 3; lastFrameNanos = System.nanoTime(); return
            }
            3 -> {
                staticWorldMesh = MeshBuilder.buildStaticWorld()
                relicCrystalMesh = MeshBuilder.buildRelicCrystal()
                shardMesh = MeshBuilder.buildShardMesh()
                loreSigilMesh = MeshBuilder.buildLoreSigil()
                gateOuterRing = MeshBuilder.buildGateRing(2.15f, 0.12f, 0.36f, 0.90f, 0.85f)
                gateInnerRing = MeshBuilder.buildGateRing(1.52f, 0.09f, 1.0f, 0.78f, 0.40f)
                gateCoreDisc = MeshBuilder.buildRelicCrystal()
                gearLargeMesh = MeshBuilder.buildGearMesh(4.2f, 2.7f, 14, 0.28f, 0.38f, 0.36f, 0.31f)
                gearMedMesh = MeshBuilder.buildGearMesh(2.55f, 1.5f, 10, 0.30f, 0.56f, 0.46f, 0.28f)
                gearSmallMesh = MeshBuilder.buildGearMesh(1.65f, 0.9f, 8, 0.32f, 0.68f, 0.56f, 0.32f)
                switchPlateMesh = MeshBuilder.buildSwitchPlate()
                lockedMonolithMesh = MeshBuilder.buildLockedMonolith()
                illusoryWallMesh = MeshBuilder.buildIllusoryWall()
                wardenMesh = MeshBuilder.buildHollowWardenMesh()
                piranhaMesh = MeshBuilder.buildPiranhaMesh()
                stagMesh = MeshBuilder.buildStagMesh()
                rabbitMesh = MeshBuilder.buildRabbitMesh()
                flameMesh = MeshBuilder.buildFlameMesh()
                herbMesh = MeshBuilder.buildHerbMesh()
                cairnStackMesh = MeshBuilder.buildCairnStackMesh()
                knifeMesh = MeshBuilder.buildToolMesh(com.example.game.ToolKind.KNIFE)
                bowMesh = MeshBuilder.buildToolMesh(com.example.game.ToolKind.BOW)
                rodMesh = MeshBuilder.buildToolMesh(com.example.game.ToolKind.ROD)
                snareMesh = MeshBuilder.buildToolMesh(com.example.game.ToolKind.SNARE)
                beamMesh = MeshBuilder.buildBeaconBeam(radius = 0.6f, height = 42f)
                particleMesh = MeshBuilder.buildParticles()
                wispVbo = MeshBuilder.createDynamicPointVbo(wispCount)
                initStage = 4; lastFrameNanos = System.nanoTime()
            }
        }

        val now = System.nanoTime()
        val dt = ((now - lastFrameNanos) / 1_000_000_000f).coerceIn(0.001f, 0.05f)
        lastFrameNanos = now

        if (!paused) {
            simTime += dt
            flashIntensity = max(0f, flashIntensity - dt * 1.3f)
            beaconCooldown = max(0f, beaconCooldown - dt)
            caughtCooldown = max(0f, caughtCooldown - dt)
            piranhaBiteCooldown = max(0f, piranhaBiteCooldown - dt)
            if (wispTimer > 0f) wispTimer = max(0f, wispTimer - dt)
            if (wardenStunTimer > 0f) wardenStunTimer = max(0f, wardenStunTimer - dt)
        }

        // Smoothly sink Ashen Ossuary Monolith once unsealed
        val monolithTarget = if (ossuaryOpened) 1f else 0f
        monolithSinkProgress += (monolithTarget - monolithSinkProgress) * min(dt * 1.4f, 1f)

        val targetProgress = (collectedRelics.size.toFloat() / WorldData.relics.size.toFloat()).coerceIn(0f, 1f)
        smoothedProgress += (targetProgress - smoothedProgress) * min(dt * 1.2f, 1f)

        // Handle Echo Pulse (Beacon flare): launches guide wisps, fades nearby illusory walls & stuns Warden!
        if (beaconRequested.getAndSet(false) && beaconCooldown <= 0f) {
            handleEchoPulseEffects()
            beaconCooldown = 3.0f
            flashIntensity = max(flashIntensity, 0.55f)
        }

        val camX: Float; val camY: Float; val camZ: Float
        val lookX: Float; val lookY: Float; val lookZ: Float

        if (cinematicTitleMode) {
            val a = simTime * 0.11f + 0.55f
            val r = 28f + sin(simTime * 0.18f) * 3.5f
            camX = cos(a) * r; camZ = sin(a) * r
            camY = max(WorldData.sampleHeight(camX, camZ) + 8.0f, 13.0f)
            lookX = 0f; lookY = 5.4f; lookZ = -1.5f
        } else if (victoryCameraMode) {
            val a = simTime * 0.16f
            camX = cos(a) * 19f; camZ = sin(a) * 19f
            camY = 10.5f + sin(simTime * 0.3f) * 1.6f
            lookX = 0f; lookY = 6.0f; lookZ = 0f
        } else {
            if (!paused) {
                stepPlayerPhysics(dt)
                checkClockworkSwitches()
                stepHollowWardenAI(dt)
                stepPiranhasAI(dt)
                stepAnimalsAI(dt)
            }
            val bobY = if (isGrounded && (abs(inputMoveX) > 0.1f || abs(inputMoveY) > 0.1f)) {
                sin(headBobPhase) * (if (inputSprinting) 0.068f else 0.042f)
            } else sin(simTime * 1.3f) * 0.012f
            camX = playerX; camY = playerY + WorldData.PLAYER_EYE_HEIGHT + bobY; camZ = playerZ
            val forwardX = -sin(smoothedYaw) * cos(smoothedPitch)
            val forwardY = sin(smoothedPitch)
            val forwardZ = -cos(smoothedYaw) * cos(smoothedPitch)
            lookX = camX + forwardX * 10f; lookY = camY + forwardY * 10f; lookZ = camZ + forwardZ * 10f
        }

        Matrix.setLookAtM(viewMatrix, 0, camX, camY, camZ, lookX, lookY, lookZ, 0f, 1f, 0f)
        Matrix.multiplyMM(viewProjMatrix, 0, projMatrix, 0, viewMatrix, 0)

        // Zone-reactive atmosphere grading: monochromatic cold ash inside Ossuary!
        val distOssuary = sqrt(distSq(camX, camZ, WorldData.OSSUARY_X, WorldData.OSSUARY_Z))
        val targetDesat = if (distOssuary < 24f) ((1f - distOssuary / 24f) * 0.85f).coerceIn(0f, 0.82f) else 0f
        currentDesaturate += (targetDesat - currentDesaturate) * min(dt * 2.2f, 1f)

        val p = smoothedProgress
        val fogR = lerp(lerp(0.055f, 0.22f, p), 0.19f, currentDesaturate)
        val fogG = lerp(lerp(0.115f, 0.24f, p), 0.20f, currentDesaturate)
        val fogB = lerp(lerp(0.165f, 0.26f, p), 0.21f, currentDesaturate)
        val baseFog = if (highQuality) lerp(0.0145f, 0.0102f, p) else lerp(0.0165f, 0.0118f, p)
        val fogDensity = baseFog + currentDesaturate * 0.0085f

        val zenithR = lerp(0.025f, 0.09f, p); val zenithG = lerp(0.055f, 0.14f, p); val zenithB = lerp(0.125f, 0.24f, p)
        val midR = lerp(0.06f, 0.21f, p); val midG = lerp(0.13f, 0.25f, p); val midB = lerp(0.21f, 0.30f, p)
        val moonDirX = lerp(-0.38f, -0.58f, p); val moonDirY = lerp(0.42f, 0.28f, p); val moonDirZ = lerp(-0.82f, -0.76f, p)
        val moonR = lerp(0.56f, 1.0f, p); val moonG = lerp(0.72f, 0.84f, p); val moonB = lerp(0.92f, 0.62f, p)

        val flicker = 0.92f + 0.08f * sin(simTime * 11f) + 0.04f * cos(simTime * 19f)
        val lanternIntensity = (1.18f + flashIntensity * 3.0f) * flicker
        val lX = camX + (-sin(smoothedYaw)) * 1.1f; val lY = camY - 0.15f; val lZ = camZ + (-cos(smoothedYaw)) * 1.1f

        // Nearest active dynamic beacon light
        var bX = 0f; var bY = 5.5f; var bZ = 0f
        var bR = 0.36f; var bG = 0.92f; var bB = 0.85f
        var bInt = if (gateUnlocked) 2.2f else 1.25f
        var bestDist = distSq(camX, camZ, 0f, 0f)
        for (relic in WorldData.relics) {
            if (relic.id in collectedRelics) continue
            val d = distSq(camX, camZ, relic.x, relic.z)
            if (d < bestDist) {
                bestDist = d; bX = relic.x; bZ = relic.z
                bY = WorldData.sampleWalkableHeight(relic.x, relic.z) + 2.5f
                bR = relic.r; bG = relic.g; bB = relic.b; bInt = 2.1f
            }
        }
        if (wardenActive && distSq(camX, camZ, wardenX, wardenZ) < bestDist) {
            bX = wardenX; bZ = wardenZ
            bY = WorldData.sampleWalkableHeight(wardenX, wardenZ) + 2.8f
            bR = 1.0f; bG = 0.16f; bB = 0.14f; bInt = 2.3f
        }

        GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT or GLES20.GL_DEPTH_BUFFER_BIT)

        // 1. SKY DOME
        GLES20.glDepthMask(false)
        skyProgram.use()
        Matrix.setIdentityM(skyModel, 0)
        Matrix.translateM(skyModel, 0, camX, camY - 4f, camZ)
        Matrix.multiplyMM(skyViewProj, 0, viewProjMatrix, 0, skyModel, 0)
        GLES20.glUniformMatrix4fv(skyProgram.uniform("uViewProj"), 1, false, skyViewProj, 0)
        GLES20.glUniform1f(skyProgram.uniform("uTime"), simTime)
        GLES20.glUniform1f(skyProgram.uniform("uProgress"), p)
        GLES20.glUniform3f(skyProgram.uniform("uMoonDir"), moonDirX, moonDirY, moonDirZ)
        GLES20.glUniform3f(skyProgram.uniform("uFogColor"), fogR, fogG, fogB)
        GLES20.glUniform3f(skyProgram.uniform("uSkyZenith"), zenithR, zenithG, zenithB)
        GLES20.glUniform3f(skyProgram.uniform("uSkyMid"), midR, midG, midB)
        skyMesh.bindAndDraw(skyProgram.attr("aPos"), -1, -1, -1)
        GLES20.glDepthMask(true)

        // 2. TERRAIN
        terrainProgram.use()
        GLES20.glUniformMatrix4fv(terrainProgram.uniform("uViewProj"), 1, false, viewProjMatrix, 0)
        GLES20.glUniform3f(terrainProgram.uniform("uCamPos"), camX, camY, camZ)
        GLES20.glUniform3f(terrainProgram.uniform("uLanternPos"), lX, lY, lZ)
        GLES20.glUniform1f(terrainProgram.uniform("uLanternIntensity"), lanternIntensity)
        GLES20.glUniform3f(terrainProgram.uniform("uBeaconPos"), bX, bY, bZ)
        GLES20.glUniform3f(terrainProgram.uniform("uBeaconColor"), bR, bG, bB)
        GLES20.glUniform1f(terrainProgram.uniform("uBeaconIntensity"), bInt)
        GLES20.glUniform3f(terrainProgram.uniform("uMoonDir"), moonDirX, moonDirY, moonDirZ)
        GLES20.glUniform3f(terrainProgram.uniform("uMoonColor"), moonR, moonG, moonB)
        GLES20.glUniform3f(terrainProgram.uniform("uFogColor"), fogR, fogG, fogB)
        GLES20.glUniform1f(terrainProgram.uniform("uFogDensity"), fogDensity)
        GLES20.glUniform1f(terrainProgram.uniform("uProgress"), p)
        GLES20.glUniform1f(terrainProgram.uniform("uTime"), simTime)
        GLES20.glUniform1f(terrainProgram.uniform("uHighQuality"), if (highQuality) 1f else 0f)
        GLES20.glUniform1f(terrainProgram.uniform("uDesaturate"), currentDesaturate)
        terrainMesh.bindAndDraw(terrainProgram.attr("aPos"), terrainProgram.attr("aNormal"), terrainProgram.attr("aColor"), terrainProgram.attr("aExtra"))

        // 3. STATIC WORLD
        solidProgram.use()
        val sPos = solidProgram.attr("aPos"); val sNorm = solidProgram.attr("aNormal")
        val sCol = solidProgram.attr("aColor"); val sExt = solidProgram.attr("aExtra")
        val sModelLoc = solidProgram.uniform("uModel")
        val sTintLoc = solidProgram.uniform("uColorTint")
        val sEmissiveLoc = solidProgram.uniform("uTintEmissive")

        GLES20.glUniformMatrix4fv(solidProgram.uniform("uViewProj"), 1, false, viewProjMatrix, 0)
        GLES20.glUniformMatrix4fv(sModelLoc, 1, false, identityMatrix, 0)
        GLES20.glUniform1f(solidProgram.uniform("uTime"), simTime)
        GLES20.glUniform3f(solidProgram.uniform("uCamPos"), camX, camY, camZ)
        GLES20.glUniform3f(solidProgram.uniform("uLanternPos"), lX, lY, lZ)
        GLES20.glUniform1f(solidProgram.uniform("uLanternIntensity"), lanternIntensity)
        GLES20.glUniform3f(solidProgram.uniform("uBeaconPos"), bX, bY, bZ)
        GLES20.glUniform3f(solidProgram.uniform("uBeaconColor"), bR, bG, bB)
        GLES20.glUniform1f(solidProgram.uniform("uBeaconIntensity"), bInt)
        GLES20.glUniform3f(solidProgram.uniform("uMoonDir"), moonDirX, moonDirY, moonDirZ)
        GLES20.glUniform3f(solidProgram.uniform("uMoonColor"), moonR, moonG, moonB)
        GLES20.glUniform3f(solidProgram.uniform("uFogColor"), fogR, fogG, fogB)
        GLES20.glUniform1f(solidProgram.uniform("uFogDensity"), fogDensity)
        GLES20.glUniform1f(solidProgram.uniform("uProgress"), p)
        GLES20.glUniform1f(solidProgram.uniform("uDesaturate"), currentDesaturate)
        GLES20.glUniform1f(sEmissiveLoc, 0.25f * sin(simTime * 2.5f))
        GLES20.glUniform3f(sTintLoc, 1f, 1f, 1f)
        staticWorldMesh.bindAndDraw(sPos, sNorm, sCol, sExt)

        // 4. CLOCKWORK SPIRE ROTATING INTERLOCKING STONE GEARS
        val spireFloorY = 14.35f
        val gearSpeed = if (clockworkSolved) 26f else 9f
        Matrix.setIdentityM(modelMatrix, 0)
        Matrix.translateM(modelMatrix, 0, WorldData.SPIRE_X, spireFloorY + 0.02f, WorldData.SPIRE_Z)
        Matrix.rotateM(modelMatrix, 0, simTime * gearSpeed, 0f, 1f, 0f)
        GLES20.glUniformMatrix4fv(sModelLoc, 1, false, modelMatrix, 0)
        gearLargeMesh.bindAndDraw(sPos, sNorm, sCol, sExt)

        Matrix.setIdentityM(modelMatrix, 0)
        Matrix.translateM(modelMatrix, 0, WorldData.SPIRE_X - 4.8f, spireFloorY + 0.04f, WorldData.SPIRE_Z + 4.4f)
        Matrix.rotateM(modelMatrix, 0, -simTime * gearSpeed * 1.45f, 0f, 1f, 0f)
        GLES20.glUniformMatrix4fv(sModelLoc, 1, false, modelMatrix, 0)
        gearMedMesh.bindAndDraw(sPos, sNorm, sCol, sExt)

        Matrix.setIdentityM(modelMatrix, 0)
        Matrix.translateM(modelMatrix, 0, WorldData.SPIRE_X + 4.9f, spireFloorY + 0.06f, WorldData.SPIRE_Z - 3.6f)
        Matrix.rotateM(modelMatrix, 0, simTime * gearSpeed * 2.0f, 0f, 1f, 0f)
        GLES20.glUniformMatrix4fv(sModelLoc, 1, false, modelMatrix, 0)
        gearSmallMesh.bindAndDraw(sPos, sNorm, sCol, sExt)

        // 3 Ancient Floor Switches at Clockwork Spire
        for (sw in WorldData.clockworkSwitches) {
            val active = sw.id in activeSwitches
            Matrix.setIdentityM(modelMatrix, 0)
            Matrix.translateM(modelMatrix, 0, sw.x, spireFloorY - if (active) 0.08f else 0.0f, sw.z)
            GLES20.glUniformMatrix4fv(sModelLoc, 1, false, modelMatrix, 0)
            if (active) {
                GLES20.glUniform3f(sTintLoc, 1.0f, 0.84f, 0.34f)
                GLES20.glUniform1f(sEmissiveLoc, 1.4f)
            } else {
                GLES20.glUniform3f(sTintLoc, 0.38f, 0.72f, 0.78f)
                GLES20.glUniform1f(sEmissiveLoc, 0.35f + 0.25f * sin(simTime * 3.0f + sw.order))
            }
            switchPlateMesh.bindAndDraw(sPos, sNorm, sCol, sExt)
        }

        // 5. ASHEN OSSUARY CENTRAL LOCKED MONOLITH (sinks into ground when opened!)
        if (monolithSinkProgress < 0.99f) {
            val oBaseY = WorldData.sampleHeight(WorldData.OSSUARY_X, WorldData.OSSUARY_Z)
            val sinkY = oBaseY - monolithSinkProgress * 7.8f
            Matrix.setIdentityM(modelMatrix, 0)
            Matrix.translateM(modelMatrix, 0, WorldData.OSSUARY_X, sinkY, WorldData.OSSUARY_Z)
            GLES20.glUniformMatrix4fv(sModelLoc, 1, false, modelMatrix, 0)
            val canUnlock = collectedRelics.size >= WorldData.OSSUARY_MONOLITH_REQ
            if (canUnlock) {
                GLES20.glUniform3f(sTintLoc, 0.85f, 0.98f, 1.0f)
                GLES20.glUniform1f(sEmissiveLoc, 1.1f)
            } else {
                GLES20.glUniform3f(sTintLoc, 0.76f, 0.78f, 0.82f)
                GLES20.glUniform1f(sEmissiveLoc, 0.2f)
            }
            lockedMonolithMesh.bindAndDraw(sPos, sNorm, sCol, sExt)
        }

        // 6. MIRROR-POOL ILLUSORY WALLS (shimmer & vanish when player uses Echo Pulse nearby)
        for (wall in WorldData.illusoryWalls) {
            if (wall.id in fadedWalls) continue
            Matrix.setIdentityM(modelMatrix, 0)
            Matrix.translateM(modelMatrix, 0, wall.x, WorldData.WATER_LEVEL + 0.1f, wall.z)
            Matrix.rotateM(modelMatrix, 0, wall.rotY * 180f / PI.toFloat(), 0f, 1f, 0f)
            GLES20.glUniformMatrix4fv(sModelLoc, 1, false, modelMatrix, 0)
            GLES20.glUniform3f(sTintLoc, 0.34f, 0.90f, 0.96f)
            GLES20.glUniform1f(sEmissiveLoc, 0.85f + 0.45f * sin(simTime * 3.8f))
            illusoryWallMesh.bindAndDraw(sPos, sNorm, sCol, sExt)
        }

        // 7. CENTRAL ASTRAL GATE RINGS
        val gateY = 3.1f + 4.35f
        val spinSpeed = if (gateUnlocked) 58f else (14f + p * 26f)
        Matrix.setIdentityM(modelMatrix, 0)
        Matrix.translateM(modelMatrix, 0, 0f, gateY, 0f)
        Matrix.rotateM(modelMatrix, 0, simTime * spinSpeed, 0f, 1f, 0f)
        GLES20.glUniformMatrix4fv(sModelLoc, 1, false, modelMatrix, 0)
        GLES20.glUniform1f(sEmissiveLoc, if (gateUnlocked) 1.8f else 0.45f)
        GLES20.glUniform3f(sTintLoc, 1f, 1f, 1f)
        gateOuterRing.bindAndDraw(sPos, sNorm, sCol, sExt)

        Matrix.setIdentityM(modelMatrix, 0)
        Matrix.translateM(modelMatrix, 0, 0f, gateY, 0f)
        Matrix.rotateM(modelMatrix, 0, -simTime * spinSpeed * 1.35f, 0.35f, 1f, 0.2f)
        GLES20.glUniformMatrix4fv(sModelLoc, 1, false, modelMatrix, 0)
        gateInnerRing.bindAndDraw(sPos, sNorm, sCol, sExt)

        if (gateUnlocked) {
            Matrix.setIdentityM(modelMatrix, 0)
            Matrix.translateM(modelMatrix, 0, 0f, gateY, 0f)
            Matrix.scaleM(modelMatrix, 0, 1.4f, 1.4f, 1.4f)
            Matrix.rotateM(modelMatrix, 0, simTime * 75f, 0f, 1f, 0f)
            GLES20.glUniformMatrix4fv(sModelLoc, 1, false, modelMatrix, 0)
            GLES20.glUniform3f(sTintLoc, 1.0f, 0.86f, 0.48f)
            gateCoreDisc.bindAndDraw(sPos, sNorm, sCol, sExt)
        }

        // 8. FLOATING ECHO RELICS
        for ((idx, relic) in WorldData.relics.withIndex()) {
            if (relic.id in collectedRelics) continue
            val ry = WorldData.sampleWalkableHeight(relic.x, relic.z) + 2.35f + sin(simTime * 2.2f + idx * 1.4f) * 0.28f
            Matrix.setIdentityM(modelMatrix, 0)
            Matrix.translateM(modelMatrix, 0, relic.x, ry, relic.z)
            Matrix.rotateM(modelMatrix, 0, simTime * 42f + idx * 60f, 0f, 1f, 0f)
            GLES20.glUniformMatrix4fv(sModelLoc, 1, false, modelMatrix, 0)
            GLES20.glUniform3f(sTintLoc, relic.r, relic.g, relic.b)
            GLES20.glUniform1f(sEmissiveLoc, 0.9f + 0.45f * sin(simTime * 3.5f + idx))
            relicCrystalMesh.bindAndDraw(sPos, sNorm, sCol, sExt)
        }

        // 9. 10 OPTIONAL ECHO SHARDS
        for ((idx, shard) in WorldData.shards.withIndex()) {
            if (shard.id in collectedShards) continue
            // Hide secret shards behind locked monolith / Clockwork puzzle until revealed!
            if (shard.id == "shard_ossuary_vault" && !ossuaryOpened) continue
            if (shard.id == "shard_spire_crown" && !clockworkSolved) continue
            val sy = WorldData.sampleWalkableHeight(shard.x, shard.z) + 1.55f + sin(simTime * 3.0f + idx * 0.9f) * 0.22f
            Matrix.setIdentityM(modelMatrix, 0)
            Matrix.translateM(modelMatrix, 0, shard.x, sy, shard.z)
            Matrix.rotateM(modelMatrix, 0, simTime * 72f + idx * 36f, 0f, 1f, 0f)
            GLES20.glUniformMatrix4fv(sModelLoc, 1, false, modelMatrix, 0)
            GLES20.glUniform3f(sTintLoc, 0.42f, 0.96f, 1.0f)
            GLES20.glUniform1f(sEmissiveLoc, 1.1f + 0.45f * sin(simTime * 4.5f + idx))
            shardMesh.bindAndDraw(sPos, sNorm, sCol, sExt)
        }

        // 10. LORE OBELISK RUNES
        for ((idx, note) in WorldData.loreNotes.withIndex()) {
            if (note.hiddenUntilSolved && !clockworkSolved) continue
            val read = note.id in collectedLore
            val ny = WorldData.sampleWalkableHeight(note.x, note.z) + 2.9f + sin(simTime * 2.0f + idx) * 0.14f
            Matrix.setIdentityM(modelMatrix, 0)
            Matrix.translateM(modelMatrix, 0, note.x, ny, note.z)
            Matrix.rotateM(modelMatrix, 0, simTime * 55f + idx * 45f, 0f, 1f, 0f)
            val sc = if (read) 0.52f else 1.0f
            Matrix.scaleM(modelMatrix, 0, sc, sc, sc)
            GLES20.glUniformMatrix4fv(sModelLoc, 1, false, modelMatrix, 0)
            if (read) {
                GLES20.glUniform3f(sTintLoc, 0.42f, 0.52f, 0.58f)
                GLES20.glUniform1f(sEmissiveLoc, 0.05f)
            } else {
                GLES20.glUniform3f(sTintLoc, 0.44f, 0.96f, 0.92f)
                GLES20.glUniform1f(sEmissiveLoc, 0.85f)
            }
            loreSigilMesh.bindAndDraw(sPos, sNorm, sCol, sExt)
        }

        // 11. THE HOLLOW WARDEN (End-Game Horror Stalker)
        if (wardenActive && !victoryCameraMode) {
            val wy = WorldData.sampleWalkableHeight(wardenX, wardenZ) + 0.2f + sin(simTime * 3.1f) * 0.24f
            val faceYaw = atan2(playerX - wardenX, playerZ - wardenZ) * 180f / PI.toFloat()
            Matrix.setIdentityM(modelMatrix, 0)
            Matrix.translateM(modelMatrix, 0, wardenX, wy, wardenZ)
            Matrix.rotateM(modelMatrix, 0, faceYaw + (if (wardenStunTimer > 0f) sin(simTime * 28f) * 16f else 0f), 0f, 1f, 0f)
            GLES20.glUniformMatrix4fv(sModelLoc, 1, false, modelMatrix, 0)
            if (wardenStunTimer > 0f) {
                GLES20.glUniform3f(sTintLoc, 1.0f, 0.86f, 0.45f)
                GLES20.glUniform1f(sEmissiveLoc, 1.6f)
            } else {
                GLES20.glUniform3f(sTintLoc, 1f, 1f, 1f)
                GLES20.glUniform1f(sEmissiveLoc, 1.25f)
            }
            wardenMesh.bindAndDraw(sPos, sNorm, sCol, sExt)
        }

        // 11B. WATER PIRANHAS (metallic crimson predators slicing the water surface)
        for (fish in piranhas) {
            val hunting = piranhaAlert && fish.scatterTimer <= 0f
            val wiggle = sin(simTime * (if (hunting) 22f else 9f) + fish.phase) * (if (hunting) 14f else 6f)
            val leapY = if (fish.leapPhase > 0f) sin(fish.leapPhase * PI.toFloat()) * 0.72f else 0f
            val bob = sin(simTime * 3.8f + fish.phase) * 0.06f
            val fy = WorldData.WATER_LEVEL - 0.08f + bob + leapY
            Matrix.setIdentityM(modelMatrix, 0)
            Matrix.translateM(modelMatrix, 0, fish.x, fy, fish.z)
            Matrix.rotateM(modelMatrix, 0, fish.yaw * 180f / PI.toFloat() + wiggle, 0f, 1f, 0f)
            Matrix.scaleM(modelMatrix, 0, 1.15f, 1.15f, 1.15f)
            GLES20.glUniformMatrix4fv(sModelLoc, 1, false, modelMatrix, 0)
            if (fish.scatterTimer > 0f) {
                GLES20.glUniform3f(sTintLoc, 0.6f, 0.85f, 1.0f)
                GLES20.glUniform1f(sEmissiveLoc, 0.5f)
            } else if (hunting) {
                GLES20.glUniform3f(sTintLoc, 1.0f, 0.72f, 0.66f)
                GLES20.glUniform1f(sEmissiveLoc, 0.95f)
            } else {
                GLES20.glUniform3f(sTintLoc, 1f, 1f, 1f)
                GLES20.glUniform1f(sEmissiveLoc, 0.45f)
            }
            piranhaMesh.bindAndDraw(sPos, sNorm, sCol, sExt)
        }

        // 11C. WILD ANIMALS (Lantern Stags & Mist Rabbits roaming dry meadows)
        synchronized(animalLock) {
            for (a in animals) {
                if (a.respawnTimer > 0f) continue
                val ay = WorldData.sampleHeight(a.x, a.z) +
                    if (a.spawn.kind == AnimalKind.RABBIT) abs(sin(a.hopPhase)) * 0.24f
                    else abs(sin(a.hopPhase)) * 0.08f
                Matrix.setIdentityM(modelMatrix, 0)
                Matrix.translateM(modelMatrix, 0, a.x, ay, a.z)
                Matrix.rotateM(modelMatrix, 0, a.yaw * 180f / PI.toFloat(), 0f, 1f, 0f)
                GLES20.glUniformMatrix4fv(sModelLoc, 1, false, modelMatrix, 0)
                GLES20.glUniform3f(sTintLoc, 1f, 1f, 1f)
                GLES20.glUniform1f(sEmissiveLoc, if (a.spawn.kind == AnimalKind.RABBIT) 0.28f else 0.20f)
                if (a.spawn.kind == AnimalKind.STAG) {
                    stagMesh.bindAndDraw(sPos, sNorm, sCol, sExt)
                } else {
                    rabbitMesh.bindAndDraw(sPos, sNorm, sCol, sExt)
                }
            }
        }

        // 11D. ANIMATED CAMPFIRE FLAMES
        for ((idx, fire) in WorldData.campfires.withIndex()) {
            val fy = WorldData.sampleWalkableHeight(fire.x, fire.z) + 0.14f
            val flick = 0.92f + 0.22f * sin(simTime * 11.5f + idx * 2.1f)
            Matrix.setIdentityM(modelMatrix, 0)
            Matrix.translateM(modelMatrix, 0, fire.x, fy, fire.z)
            Matrix.rotateM(modelMatrix, 0, simTime * 28f + idx * 90f, 0f, 1f, 0f)
            Matrix.scaleM(modelMatrix, 0, 1.0f, flick, 1.0f)
            GLES20.glUniformMatrix4fv(sModelLoc, 1, false, modelMatrix, 0)
            GLES20.glUniform3f(sTintLoc, 1.0f, 0.88f, 0.68f)
            GLES20.glUniform1f(sEmissiveLoc, 1.85f + 0.35f * sin(simTime * 14f + idx))
            flameMesh.bindAndDraw(sPos, sNorm, sCol, sExt)
        }

        // 11E. FORAGEABLE MEDICINAL HERBS
        for ((idx, herb) in WorldData.worldHerbs.withIndex()) {
            if (herb.id in collectedHerbs) continue
            val hy = WorldData.sampleWalkableHeight(herb.x, herb.z)
            Matrix.setIdentityM(modelMatrix, 0)
            Matrix.translateM(modelMatrix, 0, herb.x, hy, herb.z)
            Matrix.rotateM(modelMatrix, 0, simTime * 32f + idx * 40f, 0f, 1f, 0f)
            GLES20.glUniformMatrix4fv(sModelLoc, 1, false, modelMatrix, 0)
            when (herb.medicine) {
                com.example.game.MedicineKind.POULTICE -> GLES20.glUniform3f(sTintLoc, 0.56f, 1.0f, 0.74f)
                com.example.game.MedicineKind.TONIC -> GLES20.glUniform3f(sTintLoc, 1.0f, 0.80f, 0.38f)
                com.example.game.MedicineKind.SALVE -> GLES20.glUniform3f(sTintLoc, 0.44f, 0.94f, 1.0f)
            }
            GLES20.glUniform1f(sEmissiveLoc, 1.05f + 0.35f * sin(simTime * 3.4f + idx))
            herbMesh.bindAndDraw(sPos, sNorm, sCol, sExt)
        }

        // 11F. COLLECTIBLE HUNTING & FISHING TOOLS floating above supply stumps
        for ((idx, tool) in WorldData.huntingTools.withIndex()) {
            if (tool.id in collectedTools) continue
            val ty = WorldData.sampleWalkableHeight(tool.x, tool.z) + 1.38f + sin(simTime * 2.8f + idx) * 0.16f
            Matrix.setIdentityM(modelMatrix, 0)
            Matrix.translateM(modelMatrix, 0, tool.x, ty, tool.z)
            Matrix.rotateM(modelMatrix, 0, simTime * 55f + idx * 45f, 0f, 1f, 0f)
            GLES20.glUniformMatrix4fv(sModelLoc, 1, false, modelMatrix, 0)
            GLES20.glUniform3f(sTintLoc, 1.0f, 0.96f, 0.86f)
            GLES20.glUniform1f(sEmissiveLoc, 1.15f + 0.3f * sin(simTime * 4f + idx))
            when (tool.kind) {
                com.example.game.ToolKind.KNIFE -> knifeMesh.bindAndDraw(sPos, sNorm, sCol, sExt)
                com.example.game.ToolKind.BOW -> bowMesh.bindAndDraw(sPos, sNorm, sCol, sExt)
                com.example.game.ToolKind.ROD -> rodMesh.bindAndDraw(sPos, sNorm, sCol, sExt)
                com.example.game.ToolKind.SNARE -> snareMesh.bindAndDraw(sPos, sNorm, sCol, sExt)
            }
        }

        // 11G. COMPLETED STACKED STONE CAIRNS
        for (cairn in WorldData.cairnSites) {
            if (cairn.id !in stackedCairns) continue
            val cy = WorldData.sampleWalkableHeight(cairn.x, cairn.z)
            Matrix.setIdentityM(modelMatrix, 0)
            Matrix.translateM(modelMatrix, 0, cairn.x, cy, cairn.z)
            GLES20.glUniformMatrix4fv(sModelLoc, 1, false, modelMatrix, 0)
            GLES20.glUniform3f(sTintLoc, 1f, 1f, 1f)
            GLES20.glUniform1f(sEmissiveLoc, 0.85f)
            cairnStackMesh.bindAndDraw(sPos, sNorm, sCol, sExt)
        }

        // 12. WATER
        GLES20.glEnable(GLES20.GL_BLEND)
        GLES20.glBlendFunc(GLES20.GL_SRC_ALPHA, GLES20.GL_ONE_MINUS_SRC_ALPHA)
        waterProgram.use()
        GLES20.glUniformMatrix4fv(waterProgram.uniform("uViewProj"), 1, false, viewProjMatrix, 0)
        GLES20.glUniform1f(waterProgram.uniform("uTime"), simTime)
        GLES20.glUniform3f(waterProgram.uniform("uCamPos"), camX, camY, camZ)
        GLES20.glUniform3f(waterProgram.uniform("uMoonDir"), moonDirX, moonDirY, moonDirZ)
        GLES20.glUniform3f(waterProgram.uniform("uMoonColor"), moonR, moonG, moonB)
        GLES20.glUniform3f(waterProgram.uniform("uFogColor"), fogR, fogG, fogB)
        GLES20.glUniform1f(waterProgram.uniform("uFogDensity"), fogDensity)
        GLES20.glUniform1f(waterProgram.uniform("uProgress"), p)
        GLES20.glUniform3f(waterProgram.uniform("uLanternPos"), lX, lY, lZ)
        GLES20.glUniform1f(waterProgram.uniform("uLanternIntensity"), lanternIntensity)
        waterMesh.bindAndDraw(waterProgram.attr("aPos"), -1, -1, -1)

        // 13. ADDITIVE SKY BEACONS
        GLES20.glBlendFunc(GLES20.GL_SRC_ALPHA, GLES20.GL_ONE)
        GLES20.glDepthMask(false)
        beamProgram.use()
        val bPosLoc = beamProgram.attr("aPos"); val bColLoc = beamProgram.attr("aColor"); val bExtLoc = beamProgram.attr("aExtra")
        val bModelLoc = beamProgram.uniform("uModel"); val bTintLoc = beamProgram.uniform("uColorTint"); val bAlphaLoc = beamProgram.uniform("uAlpha")
        GLES20.glUniformMatrix4fv(beamProgram.uniform("uViewProj"), 1, false, viewProjMatrix, 0)
        GLES20.glUniform1f(beamProgram.uniform("uTime"), simTime)
        for (relic in WorldData.relics) {
            if (relic.id in collectedRelics) continue
            Matrix.setIdentityM(modelMatrix, 0)
            Matrix.translateM(modelMatrix, 0, relic.x, WorldData.sampleWalkableHeight(relic.x, relic.z) + 1.0f, relic.z)
            GLES20.glUniformMatrix4fv(bModelLoc, 1, false, modelMatrix, 0)
            GLES20.glUniform3f(bTintLoc, relic.r, relic.g, relic.b)
            GLES20.glUniform1f(bAlphaLoc, 0.16f)
            beamMesh.bindAndDraw(bPosLoc, -1, bColLoc, bExtLoc)
        }
        Matrix.setIdentityM(modelMatrix, 0)
        Matrix.translateM(modelMatrix, 0, 0f, 3.4f, 0f)
        if (gateUnlocked) Matrix.scaleM(modelMatrix, 0, 2.2f, 1.55f, 2.2f)
        GLES20.glUniformMatrix4fv(bModelLoc, 1, false, modelMatrix, 0)
        GLES20.glUniform3f(bTintLoc, if (gateUnlocked) 1f else 0.34f, if (gateUnlocked) 0.85f else 0.86f, if (gateUnlocked) 0.45f else 0.82f)
        GLES20.glUniform1f(bAlphaLoc, if (gateUnlocked) 0.34f else 0.08f + p * 0.10f)
        beamMesh.bindAndDraw(bPosLoc, -1, bColLoc, bExtLoc)

        // 14. PARTICLES (fireflies, Ossuary ash, Spire golden dust, Mirror-Pool cyan spores)
        particleProgram.use()
        val pPos = particleProgram.attr("aPos"); val pCol = particleProgram.attr("aColor"); val pExt = particleProgram.attr("aExtra")
        GLES20.glUniformMatrix4fv(particleProgram.uniform("uViewProj"), 1, false, viewProjMatrix, 0)
        GLES20.glUniform1f(particleProgram.uniform("uTime"), simTime)
        val pointScale = if (highQuality) 260f else 195f
        GLES20.glUniform1f(particleProgram.uniform("uPointScale"), pointScale)
        particleMesh.bindAndDraw(pPos, -1, pCol, pExt)

        if (wispTimer > 0f) updateAndDrawGuideWisps(pPos, pCol, pExt, pointScale * 1.65f)

        GLES20.glDepthMask(true)
        GLES20.glDisable(GLES20.GL_BLEND)
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, 0)

        hudReportAccum += dt
        if (hudReportAccum >= 0.05f && !cinematicTitleMode) {
            hudReportAccum = 0f
            val wDist = if (wardenActive) sqrt(distSq(playerX, playerZ, wardenX, wardenZ)) else 999f
            val dots = synchronized(animalLock) {
                animals.filter { it.respawnTimer <= 0f }.map { AnimalMapDot(it.x, it.z, it.spawn.kind) }
            }
            listener.onHudSnapshot(
                player = PlayerSnapshot(playerX, playerY, playerZ, smoothedYaw, smoothedPitch),
                prompt = findNearestInteractable(),
                zoneName = resolveZoneName(playerX, playerZ),
                beaconCooldownFrac = (beaconCooldown / 3.0f).coerceIn(0f, 1f),
                wardenX = wardenX,
                wardenZ = wardenZ,
                wardenDistance = wDist,
                wardenStunned = wardenStunTimer > 0f,
                inWater = playerInWater,
                piranhaAlert = piranhaAlert,
                piranhaThreat = piranhaThreat,
                visibleAnimals = dots,
            )
        }
    }

    private fun handleEchoPulseEffects() {
        launchGuideWisps()
        // Shatter nearby illusory walls in Mirror-Pool Sanctum!
        for (wall in WorldData.illusoryWalls) {
            if (wall.id in fadedWalls) continue
            if (distSq(playerX, playerZ, wall.x, wall.z) < 13.5f * 13.5f) {
                listener.onWallFaded(wall.id)
            }
        }
        // Repel & stun The Hollow Warden if stalking close!
        if (wardenActive && distSq(playerX, playerZ, wardenX, wardenZ) < 16.5f * 16.5f) {
            wardenStunTimer = 4.6f
            val dx = wardenX - playerX; val dz = wardenZ - playerZ
            val d = sqrt(dx * dx + dz * dz).coerceAtLeast(0.1f)
            wardenX += (dx / d) * 10.5f
            wardenZ += (dz / d) * 10.5f
            listener.onWardenStunned()
        }
        // Scatter nearby piranhas so Echo Pulse also protects the player in water!
        var scatteredAny = false
        for (fish in piranhas) {
            if (distSq(playerX, playerZ, fish.x, fish.z) < 14f * 14f) {
                fish.scatterTimer = 4.5f
                scatteredAny = true
            }
        }
        if (scatteredAny) listener.onPiranhaScattered()
    }

    private fun checkClockworkSwitches() {
        if (clockworkSolved) return
        val expectedOrder = activeSwitches.size + 1
        for (sw in WorldData.clockworkSwitches) {
            if (sw.id in activeSwitches) continue
            if (sw.order == expectedOrder && distSq(playerX, playerZ, sw.x, sw.z) < 1.9f * 1.9f && abs(playerY - 14.35f) < 1.8f) {
                val solved = activeSwitches.size + 1 >= WorldData.clockworkSwitches.size
                listener.onSwitchActivated(sw.id, sw.order, solved)
                break
            }
        }
    }

    private fun stepHollowWardenAI(dt: Float) {
        if (!wardenActive || victoryCameraMode || wardenStunTimer > 0f) return
        val dx = playerX - wardenX
        val dz = playerZ - wardenZ
        val d = sqrt(dx * dx + dz * dz).coerceAtLeast(0.01f)
        val enraged = collectedRelics.size >= WorldData.WARDEN_ENRAGE_RELICS
        val speed = when {
            enraged && d < 30f -> 5.45f
            enraged -> 4.35f
            else -> 3.05f
        }
        wardenX += (dx / d) * speed * dt
        wardenZ += (dz / d) * speed * dt
        if (d < 2.25f && caughtCooldown <= 0f) {
            caughtCooldown = 3.0f
            listener.onPlayerCaught()
        }
    }

    private fun stepPiranhasAI(dt: Float) {
        val playerGround = WorldData.sampleHeight(playerX, playerZ)
        val onPier = abs(playerX) <= 2.7f && playerZ in 41.5f..52.5f && playerY >= 0.9f
        val playerExposedInWater = !onPier && playerGround < WorldData.WATER_LEVEL + 0.12f
        val playerNearShore = !onPier && playerGround < WorldData.WATER_LEVEL + 0.65f &&
            WorldData.isNearWaterEdge(playerX, playerZ, 2.8f)

        playerInWater = !onPier && playerY < WorldData.WATER_LEVEL + 0.05f && playerGround < WorldData.WATER_LEVEL - 0.02f

        var closestThreatDist = 999f
        var anyChasing = false

        for (fish in piranhas) {
            if (fish.leapPhase > 0f) {
                fish.leapPhase = max(0f, fish.leapPhase - dt * 2.2f)
            }
            if (fish.scatterTimer > 0f) {
                fish.scatterTimer = max(0f, fish.scatterTimer - dt)
                val sx = fish.x - playerX; val sz = fish.z - playerZ
                val sd = sqrt(sx * sx + sz * sz).coerceAtLeast(0.1f)
                val nx = fish.x + (sx / sd) * 7.2f * dt
                val nz = fish.z + (sz / sd) * 7.2f * dt
                if (WorldData.sampleHeight(nx, nz) < WorldData.WATER_LEVEL - 0.15f) {
                    fish.x = nx; fish.z = nz
                    fish.yaw = atan2(sx, sz)
                }
                continue
            }

            val dx = playerX - fish.x
            val dz = playerZ - fish.z
            val d = sqrt(dx * dx + dz * dz).coerceAtLeast(0.01f)

            val shouldHunt = (playerExposedInWater && d < 32f) || (playerNearShore && d < 18f)
            if (shouldHunt) {
                anyChasing = true
                if (d < closestThreatDist) closestThreatDist = d
                val speed = if (playerExposedInWater) 6.3f else 4.9f
                val nx = fish.x + (dx / d) * speed * dt
                val nz = fish.z + (dz / d) * speed * dt
                // Keep piranhas surging inside water or barely lunging onto wet shallows
                if (WorldData.sampleHeight(nx, nz) < WorldData.WATER_LEVEL + 0.22f) {
                    fish.x = nx; fish.z = nz
                } else if (WorldData.sampleHeight(fish.x + (dx / d) * speed * dt, fish.z) < WorldData.WATER_LEVEL + 0.15f) {
                    fish.x += (dx / d) * speed * dt
                } else if (WorldData.sampleHeight(fish.x, fish.z + (dz / d) * speed * dt) < WorldData.WATER_LEVEL + 0.15f) {
                    fish.z += (dz / d) * speed * dt
                }
                fish.yaw = atan2(dx, dz)

                // Bite & leap when close to player in water or standing right in the splash edge!
                if (d < 2.25f && (playerInWater || playerGround < WorldData.WATER_LEVEL + 0.22f) && !onPier) {
                    if (fish.leapPhase <= 0f) fish.leapPhase = 1.0f
                    if (piranhaBiteCooldown <= 0f) {
                        piranhaBiteCooldown = 0.68f
                        listener.onPiranhaBite(if (playerInWater) 14f else 9f)
                    }
                }
            } else {
                // Smooth school patrol around home water coordinate
                val orbitR = 3.2f
                val targetX = fish.homeX + cos(simTime * 0.55f + fish.phase) * orbitR
                val targetZ = fish.homeZ + sin(simTime * 0.55f + fish.phase) * orbitR
                val ox = targetX - fish.x; val oz = targetZ - fish.z
                val od = sqrt(ox * ox + oz * oz).coerceAtLeast(0.01f)
                val nx = fish.x + (ox / od) * 1.9f * dt
                val nz = fish.z + (oz / od) * 1.9f * dt
                if (WorldData.sampleHeight(nx, nz) < WorldData.WATER_LEVEL - 0.15f) {
                    fish.x = nx; fish.z = nz
                    fish.yaw = atan2(ox, oz)
                }
            }
        }

        piranhaAlert = anyChasing
        piranhaThreat = if (anyChasing) (1f - (closestThreatDist / 16f)).coerceIn(0f, 1f) else 0f
    }

    private fun stepAnimalsAI(dt: Float) {
        synchronized(animalLock) {
            for (a in animals) {
                if (a.respawnTimer > 0f) {
                    a.respawnTimer = max(0f, a.respawnTimer - dt)
                    continue
                }

                val dxP = a.x - playerX
                val dzP = a.z - playerZ
                val dP = sqrt(dxP * dxP + dzP * dzP).coerceAtLeast(0.01f)
                val fleeDist = if (inputSprinting) 13.5f else 9.5f

                val speed: Float
                if (dP < fleeDist) {
                    // Spooked! Bolt away from player across dry meadow
                    val fdx = dxP / dP
                    val fdz = dzP / dP
                    val zig = if (a.spawn.kind == AnimalKind.RABBIT) sin(simTime * 6f + a.spawn.homeX) * 0.35f else 0f
                    a.dirX = fdx - fdz * zig
                    a.dirZ = fdz + fdx * zig
                    val dl = sqrt(a.dirX * a.dirX + a.dirZ * a.dirZ).coerceAtLeast(0.01f)
                    a.dirX /= dl; a.dirZ /= dl
                    val snareFactor = if ("tool_snare" in collectedTools) 0.65f else 1.0f
                    speed = (if (a.spawn.kind == AnimalKind.STAG) 6.0f else 5.2f) * snareFactor
                } else {
                    // Calm wandering inside home meadow territory
                    a.wanderTimer -= dt
                    if (a.wanderTimer <= 0f) {
                        a.wanderTimer = 2.0f + Random.nextFloat() * 3.0f
                        val toHomeX = a.spawn.homeX - a.x
                        val toHomeZ = a.spawn.homeZ - a.z
                        val distHome = sqrt(toHomeX * toHomeX + toHomeZ * toHomeZ)
                        val angle = if (distHome > 11f) {
                            atan2(toHomeX, toHomeZ) + (Random.nextFloat() - 0.5f) * 0.8f
                        } else {
                            Random.nextFloat() * (2f * PI.toFloat())
                        }
                        a.dirX = sin(angle); a.dirZ = cos(angle)
                    }
                    speed = if (a.spawn.kind == AnimalKind.STAG) 1.55f else 1.25f
                }

                var nx = a.x + a.dirX * speed * dt
                var nz = a.z + a.dirZ * speed * dt

                // Keep animals safely on dry walkable land inside the valley
                val rCenter = sqrt(nx * nx + nz * nz)
                val validLand = rCenter < WorldData.PLAYABLE_RADIUS - 4f &&
                    WorldData.sampleHeight(nx, nz) > WorldData.WATER_LEVEL + 0.45f
                if (validLand) {
                    a.x = nx; a.z = nz
                    a.yaw = atan2(a.dirX, a.dirZ)
                    a.hopPhase += dt * (if (dP < fleeDist) 15f else 6f)
                } else {
                    // Gently turn back toward home
                    val hx = a.spawn.homeX - a.x; val hz = a.spawn.homeZ - a.z
                    val hd = sqrt(hx * hx + hz * hz).coerceAtLeast(0.01f)
                    a.dirX = hx / hd; a.dirZ = hz / hd
                    a.wanderTimer = 1.2f
                }
            }
        }
    }

    private fun stepPlayerPhysics(dt: Float) {
        val dyaw: Float; val dpitch: Float
        synchronized(lookLock) {
            dyaw = pendingYawDelta; dpitch = pendingPitchDelta
            pendingYawDelta = 0f; pendingPitchDelta = 0f
        }
        playerYaw += dyaw
        playerPitch = (playerPitch + dpitch).coerceIn(-1.12f, 1.15f)
        val lookSmooth = min(dt * 18f, 1f)
        smoothedYaw += (playerYaw - smoothedYaw) * lookSmooth
        smoothedPitch += (playerPitch - smoothedPitch) * lookSmooth

        val sinY = sin(smoothedYaw); val cosY = cos(smoothedYaw)
        var moveX = (-sinY) * inputMoveY + cosY * inputMoveX
        var moveZ = (-cosY) * inputMoveY + (-sinY) * inputMoveX
        val mag = sqrt(moveX * moveX + moveZ * moveZ)
        if (mag > 1f) { moveX /= mag; moveZ /= mag }

        val curGround = WorldData.sampleHeight(playerX, playerZ)
        val onPierNow = abs(playerX) <= 2.7f && playerZ in 41.5f..52.5f
        val wadingSlow = if (!onPierNow && curGround < WorldData.WATER_LEVEL - 0.1f) 0.68f else 1.0f
        val speed = (if (inputSprinting) 10.2f else 6.4f) * wadingSlow
        var nextX = playerX + moveX * speed * dt
        var nextZ = playerZ + moveZ * speed * dt

        // Expanded world boundary clamp
        val rFromCenter = sqrt(nextX * nextX + nextZ * nextZ)
        if (rFromCenter > WorldData.PLAYABLE_RADIUS) {
            val scale = WorldData.PLAYABLE_RADIUS / rFromCenter
            nextX *= scale; nextZ *= scale
        }

        // Allow wading into the piranha-filled lake down to chest depth, clamp only the deepest abyss
        val candidateGround = WorldData.sampleWalkableHeight(nextX, nextZ)
        if (candidateGround < WorldData.WATER_LEVEL - 1.55f) {
            val keepX = WorldData.sampleWalkableHeight(playerX, nextZ)
            val keepZ = WorldData.sampleWalkableHeight(nextX, playerZ)
            if (keepX >= WorldData.WATER_LEVEL - 1.55f) nextX = playerX
            else if (keepZ >= WorldData.WATER_LEVEL - 1.55f) nextZ = playerZ
            else { nextX = playerX; nextZ = playerZ }
        }

        // Static colliders
        val pr = WorldData.PLAYER_RADIUS
        for (c in WorldData.colliders) {
            val dx = nextX - c.x; val dz = nextZ - c.z
            val minDist = pr + c.radius; val d2 = dx * dx + dz * dz
            if (d2 < minDist * minDist && d2 > 0.00001f) {
                val d = sqrt(d2); val push = minDist - d
                nextX += (dx / d) * push; nextZ += (dz / d) * push
            }
        }

        // Dynamic barrier: Ashen Ossuary Locked Monolith
        if (!ossuaryOpened) {
            val dx = nextX - WorldData.OSSUARY_X; val dz = nextZ - WorldData.OSSUARY_Z
            val minDist = pr + 2.25f; val d2 = dx * dx + dz * dz
            if (d2 < minDist * minDist && d2 > 0.0001f) {
                val d = sqrt(d2); val push = minDist - d
                nextX += (dx / d) * push; nextZ += (dz / d) * push
            }
        }

        // Dynamic barriers: Mirror-Pool Illusory Walls
        for (wall in WorldData.illusoryWalls) {
            if (wall.id in fadedWalls) continue
            val dx = nextX - wall.x; val dz = nextZ - wall.z
            val minDist = pr + wall.radius * 0.78f; val d2 = dx * dx + dz * dz
            if (d2 < minDist * minDist && d2 > 0.0001f) {
                val d = sqrt(d2); val push = minDist - d
                nextX += (dx / d) * push; nextZ += (dz / d) * push
            }
        }

        val movedDist = sqrt((nextX - playerX) * (nextX - playerX) + (nextZ - playerZ) * (nextZ - playerZ))
        playerX = nextX; playerZ = nextZ

        val groundY = WorldData.sampleWalkableHeight(playerX, playerZ)
        if (jumpRequested.getAndSet(false) && isGrounded) { verticalVel = 5.9f; isGrounded = false }
        verticalVel -= 14.5f * dt
        playerY += verticalVel * dt
        if (playerY <= groundY) { playerY = groundY; verticalVel = 0f; isGrounded = true } else isGrounded = false

        if (isGrounded && movedDist > 0.005f) {
            headBobPhase += dt * (if (inputSprinting) 13.5f else 9.2f)
            stepAccum += movedDist
            if (stepAccum >= if (inputSprinting) 2.55f else 2.05f) {
                stepAccum = 0f
                if (playerInWater) listener.onWaterSplash() else listener.onFootstep()
            }
        }
    }

    private fun launchGuideWisps() {
        wispOriginX = playerX; wispOriginY = playerY + 1.4f; wispOriginZ = playerZ
        var bestDist = Float.MAX_VALUE
        var tx = 0f; var tz = 0f
        for (relic in WorldData.relics) {
            if (relic.id in collectedRelics) continue
            val d = distSq(playerX, playerZ, relic.x, relic.z)
            if (d < bestDist) { bestDist = d; tx = relic.x; tz = relic.z }
        }
        wispTargetX = tx; wispTargetZ = tz
        wispTargetY = WorldData.sampleWalkableHeight(tx, tz) + 2.8f
        wispTimer = 3.1f
    }

    private fun updateAndDrawGuideWisps(aPos: Int, aCol: Int, aExt: Int, scale: Float) {
        val elapsed = 3.1f - wispTimer
        val dx = wispTargetX - wispOriginX; val dz = wispTargetZ - wispOriginZ
        val len = sqrt(dx * dx + dz * dz).coerceAtLeast(1f)
        val dirX = dx / len; val dirZ = dz / len
        val maxReach = min(len, 24f)

        for (i in 0 until wispCount) {
            val u = ((elapsed - i * 0.045f) * 0.72f).coerceIn(0f, 1f)
            val swirl = sin(elapsed * 5f + i * 0.55f) * (0.45f + u * 0.4f)
            val px = wispOriginX + dirX * (u * maxReach) - dirZ * swirl
            val pz = wispOriginZ + dirZ * (u * maxReach) + dirX * swirl
            val py = lerp(wispOriginY, max(WorldData.sampleHeight(px, pz) + 1.8f, wispTargetY), u) + sin(u * PI.toFloat()) * 2.4f
            val off = i * 10
            wispData[off] = px; wispData[off + 1] = py; wispData[off + 2] = pz
            wispData[off + 3] = 0f; wispData[off + 4] = 1f; wispData[off + 5] = 0f
            wispData[off + 6] = 1.0f; wispData[off + 7] = 0.85f; wispData[off + 8] = 0.42f
            wispData[off + 9] = i * 1.1f
        }
        wispBuffer.position(0); wispBuffer.put(wispData, 0, wispData.size); wispBuffer.position(0)
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, wispVbo)
        GLES20.glBufferSubData(GLES20.GL_ARRAY_BUFFER, 0, wispData.size * 4, wispBuffer)
        GLES20.glUniform1f(particleProgram.uniform("uPointScale"), scale)
        if (aPos >= 0) { GLES20.glEnableVertexAttribArray(aPos); GLES20.glVertexAttribPointer(aPos, 3, GLES20.GL_FLOAT, false, GpuMesh.STRIDE_BYTES, 0) }
        if (aCol >= 0) { GLES20.glEnableVertexAttribArray(aCol); GLES20.glVertexAttribPointer(aCol, 3, GLES20.GL_FLOAT, false, GpuMesh.STRIDE_BYTES, 24) }
        if (aExt >= 0) { GLES20.glEnableVertexAttribArray(aExt); GLES20.glVertexAttribPointer(aExt, 1, GLES20.GL_FLOAT, false, GpuMesh.STRIDE_BYTES, 36) }
        GLES20.glDrawArrays(GLES20.GL_POINTS, 0, wispCount)
    }

    private fun findNearestInteractable(): InteractPrompt? {
        for (relic in WorldData.relics) {
            if (relic.id in collectedRelics) continue
            if (distSq(playerX, playerZ, relic.x, relic.z) < 4.5f * 4.5f) {
                return InteractPrompt(InteractType.RELIC, relic.id, "Awaken Echo", relic.siteName)
            }
        }
        for (shard in WorldData.shards) {
            if (shard.id in collectedShards) continue
            if (shard.id == "shard_ossuary_vault" && !ossuaryOpened) continue
            if (shard.id == "shard_spire_crown" && !clockworkSolved) continue
            if (distSq(playerX, playerZ, shard.x, shard.z) < 3.6f * 3.6f) {
                return InteractPrompt(InteractType.SHARD, shard.id, "Collect Echo Shard", shard.title)
            }
        }
        if (!ossuaryOpened && distSq(playerX, playerZ, WorldData.OSSUARY_X, WorldData.OSSUARY_Z) < 5.8f * 5.8f) {
            val ready = collectedRelics.size >= WorldData.OSSUARY_MONOLITH_REQ
            return InteractPrompt(
                InteractType.OSSUARY_MONOLITH,
                "ossuary_monolith",
                if (ready) "Unseal Monolith" else "Locked (${collectedRelics.size}/2 Echoes)",
                "Ashen Ossuary Vault",
                isReady = ready,
            )
        }
        if (distSq(playerX, playerZ, 0f, 0f) < 4.4f * 4.4f) {
            return if (gateUnlocked) {
                InteractPrompt(InteractType.SANCTUARY_GATE, "astral_gate", "Enter the Dawn Gate", "All Five Echoes Awakened", true)
            } else {
                InteractPrompt(InteractType.SANCTUARY_GATE, "astral_gate", "Gate Sealed (${collectedRelics.size}/5)", "Awaken the five valley echoes", false)
            }
        }
        for (note in WorldData.loreNotes) {
            if (note.hiddenUntilSolved && !clockworkSolved) continue
            if (distSq(playerX, playerZ, note.x, note.z) < 3.6f * 3.6f) {
                val read = note.id in collectedLore
                return InteractPrompt(InteractType.LORE, note.id, if (read) "Re-read Inscription" else "Read Inscription", note.title)
            }
        }
        // Collectible Hunting & Fishing Tools
        for (tool in WorldData.huntingTools) {
            if (tool.id in collectedTools) continue
            if (distSq(playerX, playerZ, tool.x, tool.z) < 3.6f * 3.6f) {
                return InteractPrompt(InteractType.COLLECT_TOOL, tool.id, "Take ${tool.title}", tool.perk)
            }
        }
        // Forageable Medicinal Herbs
        for (herb in WorldData.worldHerbs) {
            if (herb.id in collectedHerbs) continue
            if (distSq(playerX, playerZ, herb.x, herb.z) < 3.3f * 3.3f) {
                return InteractPrompt(InteractType.FORAGE_HERB, herb.id, "Gather ${herb.medicine.title}", herb.medicine.perk)
            }
        }
        // Campfire Cooking / Rest Stations
        for (fire in WorldData.campfires) {
            if (distSq(playerX, playerZ, fire.x, fire.z) < 3.6f * 3.6f) {
                return InteractPrompt(InteractType.CAMPFIRE, fire.id, "Cook & Rest", fire.name)
            }
        }
        // Interactive Brass Resonance Bells
        for (bell in WorldData.resonanceBells) {
            if (distSq(playerX, playerZ, bell.x, bell.z) < 3.6f * 3.6f) {
                return InteractPrompt(InteractType.RING_BELL, bell.id, "Ring Resonance Bell", "Calms mist & repels Warden")
            }
        }
        // Stone Cairn Stacking spots
        for (cairn in WorldData.cairnSites) {
            if (cairn.id in stackedCairns) continue
            if (distSq(playerX, playerZ, cairn.x, cairn.z) < 3.4f * 3.4f) {
                return InteractPrompt(InteractType.STACK_CAIRN, cairn.id, "Stack Stone Cairn", "+1 Moonleaf Poultice · +15 HP")
            }
        }
        // Hunting nearby wild animals (Bow unlocks long-range 11.5m hunting; Knife boosts close reach!)
        synchronized(animalLock) {
            var nearestAnimal: AnimalEntity? = null
            var bestD2 = Float.MAX_VALUE
            val hasBow = "tool_bow" in collectedTools
            val hasKnife = "tool_knife" in collectedTools
            for (a in animals) {
                if (a.respawnTimer > 0f) continue
                val reach = when {
                    hasBow -> 11.5f
                    hasKnife -> if (a.spawn.kind == AnimalKind.STAG) 5.9f else 5.5f
                    else -> if (a.spawn.kind == AnimalKind.STAG) 4.4f else 4.0f
                }
                val d2 = distSq(playerX, playerZ, a.x, a.z)
                if (d2 < reach * reach && d2 < bestD2) {
                    bestD2 = d2; nearestAnimal = a
                }
            }
            if (nearestAnimal != null) {
                val sp = nearestAnimal.spawn
                val labelPrefix = if (hasBow) "Bow Hunt" else "Hunt"
                val sub = if (hasKnife) "+${(sp.hungerGain * 1.25f).toInt()} Food · Raw meat bonus" else "+${sp.hungerGain.toInt()} Food · +1 Raw Meat"
                return InteractPrompt(InteractType.HUNT_ANIMAL, sp.id, "$labelPrefix ${sp.name}", sub)
            }
        }
        // Safe Fishing on Lantern Pier!
        val onPier = abs(playerX) <= 2.7f && playerZ in 41.5f..52.5f && playerY >= 0.9f
        if (onPier && playerZ > 45.2f) {
            val rodBonus = if ("tool_rod" in collectedTools) "Ironwood Rod · 2× yield" else "Handline · Catch dinner"
            return InteractPrompt(InteractType.FISH, "pier_fish", "Cast Fishing Line", rodBonus)
        }
        // Drinking from glowing fresh water spring basins
        for (spring in WorldData.waterSprings) {
            if (distSq(playerX, playerZ, spring.x, spring.z) < 3.5f * 3.5f) {
                return InteractPrompt(
                    InteractType.DRINK_WATER,
                    spring.id,
                    "Drink Spring Water",
                    "${spring.name} · +${spring.hydrationGain.toInt()} Water",
                )
            }
        }
        // Drinking directly from any lake or cove shoreline (watch for piranhas!)
        if (!onPier && WorldData.isNearWaterEdge(playerX, playerZ, 2.4f)) {
            return InteractPrompt(
                InteractType.DRINK_WATER,
                "lake_water",
                "Drink Lake Water",
                if (piranhaAlert) "⚠ Piranhas near!" else "+36 Water",
            )
        }
        return null
    }

    private fun resolveZoneName(x: Float, z: Float): String {
        if (distSq(x, z, WorldData.OSSUARY_X, WorldData.OSSUARY_Z) < 21f * 21f) return "Ashen Ossuary"
        if (distSq(x, z, WorldData.MIRROR_X, WorldData.MIRROR_Z) < 18f * 18f) return "Mirror-Pool Sanctum"
        if (distSq(x, z, WorldData.SPIRE_X, WorldData.SPIRE_Z) < 18f * 18f) return "Clockwork Spire"
        if (sqrt(x * x + z * z) < 13f) return "Astral Sanctuary"
        for (relic in WorldData.relics) {
            if (distSq(x, z, relic.x, relic.z) < 16f * 16f) return relic.siteName
        }
        if (z > 30f && abs(x) < 18f) return "Lantern Overlook"
        if (z > 35f) return "Mirror Lake Shore"
        if (z < -26f && x > 14f) return "Eastern Bluff"
        if (x < -18f && z < -12f) return "Silver Pine Woods"
        return "Veilhollow Valley"
    }

    private fun distSq(ax: Float, az: Float, bx: Float, bz: Float) = (ax - bx) * (ax - bx) + (az - bz) * (az - bz)
    private fun lerp(a: Float, b: Float, t: Float) = a + (b - a) * t
}
