package com.example.game

import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.max
import kotlin.math.sin
import kotlin.math.sqrt

data class Vec3(val x: Float, val y: Float, val z: Float)

data class ColliderCircle(val x: Float, val z: Float, val radius: Float)

data class EchoRelic(
    val id: String,
    val title: String,
    val siteName: String,
    val x: Float,
    val z: Float,
    val colorHex: Long,
    val r: Float,
    val g: Float,
    val b: Float,
    val inscription: String,
    val mysteryClue: String,
    val codexHint: String,
)

data class EchoShard(
    val id: String,
    val title: String,
    val areaName: String,
    val x: Float,
    val z: Float,
    val hint: String,
)

data class LoreNote(
    val id: String,
    val title: String,
    val locationName: String,
    val x: Float,
    val z: Float,
    val author: String,
    val entry: String,
    val hiddenUntilSolved: Boolean = false,
)

data class IllusoryWall(
    val id: String,
    val x: Float,
    val z: Float,
    val width: Float,
    val rotY: Float,
    val radius: Float,
)

data class FloorSwitch(
    val id: String,
    val order: Int, // 1, 2, 3
    val x: Float,
    val z: Float,
    val label: String,
)

data class LanternPoint(val x: Float, val z: Float, val height: Float = 2.6f)

enum class AnimalKind {
    STAG,
    RABBIT,
}

data class AnimalSpawn(
    val id: String,
    val kind: AnimalKind,
    val name: String,
    val homeX: Float,
    val homeZ: Float,
    val hungerGain: Float,
    val healthGain: Float,
)

data class WaterSpring(
    val id: String,
    val name: String,
    val x: Float,
    val z: Float,
    val hydrationGain: Float,
    val healthGain: Float,
)

enum class ToolKind { KNIFE, BOW, ROD, SNARE }

data class HuntingTool(
    val id: String,
    val kind: ToolKind,
    val title: String,
    val areaName: String,
    val x: Float,
    val z: Float,
    val perk: String,
    val hint: String,
)

enum class MedicineKind(val title: String, val perk: String, val heal: Float, val food: Float, val water: Float, val wardSeconds: Float) {
    POULTICE("Moonleaf Poultice", "+45 HP healing", 45f, 0f, 0f, 0f),
    TONIC("Amber Ward Tonic", "+30 HP · +35 Water · 15s Piranha Ward", 30f, 0f, 35f, 15f),
    SALVE("Glowspore Salve", "+55 HP · +20 Food · +20 Water", 55f, 20f, 20f, 0f),
}

data class WorldHerb(
    val id: String,
    val medicine: MedicineKind,
    val x: Float,
    val z: Float,
)

data class CampfireSite(val id: String, val name: String, val x: Float, val z: Float)

data class BellSite(val id: String, val name: String, val x: Float, val z: Float)

data class CairnSite(val id: String, val name: String, val x: Float, val z: Float)

data class FishSpecies(
    val id: String,
    val name: String,
    val hungerGain: Float,
    val healthGain: Float,
    val waterGain: Float,
    val rarityWeight: Int,
)

/**
 * Deterministic expanded open-world terrain, biomes, landmarks, 3 new wings,
 * 10 Echo Shards, 8 Lore Inscriptions, dynamic puzzles, survival wildlife, tools, and activities.
 */
object WorldData {
    const val WORLD_HALF_SIZE = 116f
    const val PLAYABLE_RADIUS = 96f
    const val WATER_LEVEL = 0.0f
    const val PLAYER_EYE_HEIGHT = 1.72f
    const val PLAYER_RADIUS = 0.55f

    const val SPAWN_X = 0f
    const val SPAWN_Z = 34f
    const val SPAWN_YAW = 0f // looking north (-Z) toward Sanctuary & distant Spire

    const val SANCTUARY_X = 0f
    const val SANCTUARY_Z = 0f

    // Area 1: The Ashen Ossuary (East Wing)
    const val OSSUARY_X = 69f
    const val OSSUARY_Z = 12f
    const val OSSUARY_RADIUS = 20f
    const val OSSUARY_MONOLITH_REQ = 2

    // Area 2: The Mirror-Pool Sanctum (South Depths)
    const val MIRROR_X = -10f
    const val MIRROR_Z = 75f
    const val MIRROR_RADIUS = 19f

    // Area 3: The Clockwork Spire (North Summit)
    const val SPIRE_X = 4f
    const val SPIRE_Z = -73f
    const val SPIRE_RADIUS = 17f

    // The Hollow Warden (End-Game Horror Entity)
    const val WARDEN_AWAKEN_RELICS = 4
    const val WARDEN_ENRAGE_RELICS = 5

    val relics: List<EchoRelic> = listOf(
        EchoRelic(
            id = "echo_pier",
            title = "Echo of Stillwater",
            siteName = "Lantern Pier",
            x = -2f,
            z = 48f,
            colorHex = 0xFFF4BA57,
            r = 0.96f, g = 0.73f, b = 0.34f,
            inscription = "“We hung our last lantern above the mirror lake so the sky might remember its way home.”",
            mysteryClue = "First spark of the observatory keepers, left behind when the waters froze in silence.",
            codexHint = "Walk south from where you began, onto the wooden pier extending into Mirror Lake.",
        ),
        EchoRelic(
            id = "echo_arch",
            title = "Echo of the Flooded Arch",
            siteName = "Sunken Archway",
            x = -41f,
            z = 11f,
            colorHex = 0xFF56D5C8,
            r = 0.34f, g = 0.84f, b = 0.78f,
            inscription = "“Between twin arches the bell ceased swinging mid-stroke, and the mist forgot how to lift.”",
            mysteryClue = "The western archway once framed the solstice moon before the valley sank beneath the veil.",
            codexHint = "Follow the lantern-lit West Causeway until twin stone arches rise above the wet meadow.",
        ),
        EchoRelic(
            id = "echo_monoliths",
            title = "Echo of Seven Voices",
            siteName = "Whispering Monoliths",
            x = 40f,
            z = 6f,
            colorHex = 0xFF7BE8D2,
            r = 0.48f, g = 0.91f, b = 0.82f,
            inscription = "“Seven stones tuned to starlight—when one hums out of chord, hours spill into years.”",
            mysteryClue = "These tilted obsidian slabs still vibrate faintly beneath your palm as twilight thickens.",
            codexHint = "Head east from the Central Sanctuary into the ring of tilted black monoliths.",
        ),
        EchoRelic(
            id = "echo_watchtower",
            title = "Echo of the High Ember",
            siteName = "North Ridge Watchtower",
            x = 4f,
            z = -46f,
            colorHex = 0xFFFFB266,
            r = 1.0f, g = 0.70f, b = 0.40f,
            inscription = "“From the highest parapet I saw our own shadows arrive from tomorrow, holding unlit lanterns.”",
            mysteryClue = "The watchman sealed the ember inside glass to keep the northern rift from spreading.",
            codexHint = "Climb north past the Sanctuary along the switchback toward the ruined watchtower spire.",
        ),
        EchoRelic(
            id = "echo_grove",
            title = "Echo of the Elder Root",
            siteName = "Elder Grove Shrine",
            x = -33f,
            z = -35f,
            colorHex = 0xFF9DE8A8,
            r = 0.61f, g = 0.91f, b = 0.66f,
            inscription = "“The roots drank the shattered starlight and kept the valley dreaming until a traveler returned.”",
            mysteryClue = "Moss and gold spores shelter the final key beneath the ancient pines.",
            codexHint = "Take the northwest forest trail beneath silver pines into a ring of ancient trunks.",
        ),
    )

    // 10 Secondary Optional Collectibles: Echo Shards across original valley + 3 new wings
    val shards: List<EchoShard> = listOf(
        EchoShard("shard_sanctuary", "Shard of First Dawn", "Astral Sanctuary", -5.4f, 6.4f, "Tucked beside the western brazier on the central dais."),
        EchoShard("shard_causeway", "Shard of Wet Stone", "West Causeway", -28f, 16.5f, "Half-hidden along the marshy edge south of the West Causeway."),
        EchoShard("shard_grove_edge", "Shard of Mosslight", "Elder Grove", -44f, -29f, "Resting under silver pines west of the Elder Shrine."),
        EchoShard("shard_bluff", "Shard of the East Bluff", "Eastern Bluff", 38f, -24f, "Along the high scenic path connecting the Monoliths to the ridge."),
        EchoShard("shard_ossuary_gate", "Ashen Entry Shard", "Ashen Ossuary", 57f, 12f, "Found amidst pale falling ash at the Ossuary colonnade."),
        EchoShard("shard_ossuary_vault", "Ossuary Heart Shard", "Ashen Ossuary", 69f, 12f, "Sealed inside the Locked Monolith — awaken 2 Echo Relics to unseal it."),
        EchoShard("shard_mirror_shore", "Bioluminescent Shard", "Mirror-Pool Sanctum", -2f, 69f, "Beside glowing cyan mushrooms overlooking the Mirror-Pool."),
        EchoShard("shard_mirror_secret", "Sunken Veil Shard", "Mirror-Pool Sanctum", -10f, 83.5f, "Behind the illusory walls — shatter them with your Echo Pulse."),
        EchoShard("shard_spire_step", "Astrolabe Shard", "Clockwork Spire", -7f, -64f, "Near the ascending observatory steps before the rotating gears."),
        EchoShard("shard_spire_crown", "Zenith Gear Shard", "Clockwork Spire", 4f, -73f, "Awakens above the central clockwork gear once all 3 floor switches align."),
    )

    // 7 original Lore Inscriptions + 1 hidden 8th inscription at the Clockwork Spire!
    val loreNotes: List<LoreNote> = listOf(
        LoreNote(
            id = "lore_gate",
            title = "The Broken Sundial",
            locationName = "Central Sanctuary",
            x = 7.2f, z = 11.2f,
            author = "Archivist Maren",
            entry = "We built Veilhollow's Astral Gate to gather the light of passing comets. On the night of the Fifth Alignment, the mirror fractured and trapped the valley in eternal dusk."
        ),
        LoreNote(
            id = "lore_pier",
            title = "Keeper's Log I",
            locationName = "Southern Shore",
            x = 8.5f, z = 36f,
            author = "Lampwright Torin",
            entry = "Every lantern along the paths burns oil distilled from mist-dew. Follow the warm flame between stones—the fog grows kind where amber gathers."
        ),
        LoreNote(
            id = "lore_west_path",
            title = "Submerged Road",
            locationName = "West Causeway",
            x = -23f, z = 8f,
            author = "Surveyor Kael",
            entry = "Half the old flagstones now rest under dark water. Yet at twilight you can still hear footsteps echoing across the western arches long after everyone has gone inside."
        ),
        LoreNote(
            id = "lore_east_field",
            title = "Harmonic Survey",
            locationName = "Monolith Clearing",
            x = 26f, z = 9f,
            author = "Sister Lira",
            entry = "Beyond the obsidian stones lies the Ashen Ossuary, where our elders buried the valley's silent memories. Only two awakened Echoes can part its central seal."
        ),
        LoreNote(
            id = "lore_north_climb",
            title = "Watchman's Warning",
            locationName = "Ridge Switchback",
            x = 12f, z = -26f,
            author = "Warden Orin",
            entry = "The air thins as you climb beyond the watchtower to the Clockwork Spire. Beware: when four Echoes stir, the Hollow Warden rises from the ash to guard the Dawn Gate."
        ),
        LoreNote(
            id = "lore_grove_edge",
            title = "Rootbound Memory",
            locationName = "Northwest Pines",
            x = -19f, z = -22f,
            author = "Botanist Sera",
            entry = "Deep south beneath the cliffs lies the Mirror-Pool Sanctum. Its keepers wove false walls of mist and stone—only an Echo Pulse can part the illusion."
        ),
        LoreNote(
            id = "lore_east_ruin",
            title = "The Last Promise",
            locationName = "Eastern Bluff",
            x = 34f, z = -29f,
            author = "Archivist Maren",
            entry = "If you are reading this, the five echoes still remember the dawn. Awaken them, repel the Warden with your Beacon light, and step through the gate when gold breaks the sky."
        ),
        LoreNote(
            id = "lore_clockwork_secret",
            title = "The Orrery's Last Tick",
            locationName = "Clockwork Spire",
            x = 4f, z = -79.8f,
            author = "Horologist Vael",
            entry = "The three gears turned together only once every century. By stepping upon the Sun, Moon, and Star plates in turn, you have wound the observatory back toward morning.",
            hiddenUntilSolved = true,
        ),
    )

    // 3 Illusory Walls guarding the Mirror-Pool Sanctum inner chamber
    val illusoryWalls: List<IllusoryWall> = listOf(
        IllusoryWall("wall_mirror_center", -10f, 79.2f, 5.6f, 0f, 3.2f),
        IllusoryWall("wall_mirror_left", -14.8f, 77.6f, 4.4f, 0.52f, 2.7f),
        IllusoryWall("wall_mirror_right", -5.2f, 77.6f, 4.4f, -0.52f, 2.7f),
    )

    // 3 Ancient Floor Switches at the Clockwork Spire (North Summit)
    val clockworkSwitches: List<FloorSwitch> = listOf(
        FloorSwitch("switch_sun", 1, SPIRE_X - 6.8f, SPIRE_Z + 2.5f, "I · Sun Plate"),
        FloorSwitch("switch_moon", 2, SPIRE_X + 6.8f, SPIRE_Z + 2.5f, "II · Moon Plate"),
        FloorSwitch("switch_star", 3, SPIRE_X, SPIRE_Z - 7.8f, "III · Star Plate"),
    )

    // Guiding lanterns lining paths from Spawn -> Sanctuary -> every landmark & 3 new areas
    val lanterns: List<LanternPoint> = listOf(
        // Spawn & Pier lead
        LanternPoint(3.4f, 31f, 2.5f),
        LanternPoint(-3.2f, 24f, 2.5f),
        LanternPoint(3.0f, 16f, 2.5f),
        LanternPoint(-4.6f, 43f, 2.4f),
        LanternPoint(0.2f, 46.2f, 2.6f),
        // Mirror-Pool Sanctum South lead
        LanternPoint(-5.5f, 58f, 2.4f),
        LanternPoint(-9.5f, 65f, 2.4f),
        // Sanctuary ring braziers
        LanternPoint(7.2f, 5.2f, 2.3f),
        LanternPoint(-7.2f, 5.2f, 2.3f),
        LanternPoint(7.2f, -5.2f, 2.3f),
        LanternPoint(-7.2f, -5.2f, 2.3f),
        // West trail
        LanternPoint(-15f, 3.5f, 2.5f),
        LanternPoint(-26f, 9.5f, 2.5f),
        LanternPoint(-36f, 12.5f, 2.6f),
        // East trail -> Monoliths -> Ashen Ossuary
        LanternPoint(15f, 2.8f, 2.5f),
        LanternPoint(27f, 5.5f, 2.5f),
        LanternPoint(35f, 4.0f, 2.6f),
        LanternPoint(51f, 9.5f, 2.6f),
        LanternPoint(61f, 10.5f, 2.6f),
        // North trail -> Watchtower -> Clockwork Spire
        LanternPoint(-3.5f, -15f, 2.5f),
        LanternPoint(4.5f, -27f, 2.5f),
        LanternPoint(1.5f, -38f, 2.6f),
        LanternPoint(6.2f, -56f, 2.7f),
        LanternPoint(1.8f, -64f, 2.7f),
        // NW trail to Elder Grove
        LanternPoint(-14f, -14f, 2.5f),
        LanternPoint(-24f, -24f, 2.5f),
        LanternPoint(-30f, -31f, 2.6f),
    )

    val pathSegments: List<Pair<Pair<Float, Float>, Pair<Float, Float>>> = listOf(
        // Spawn -> Sanctuary & Pier -> Mirror-Pool Sanctum
        Pair(Pair(0f, 52f), Pair(0f, 33f)),
        Pair(Pair(0f, 33f), Pair(0f, 10f)),
        Pair(Pair(-2f, 51f), Pair(-10f, 70f)),
        // Sanctuary -> West Sunken Arch
        Pair(Pair(-9f, 1f), Pair(-23f, 6f)),
        Pair(Pair(-23f, 6f), Pair(-40f, 11f)),
        // Sanctuary -> East Monoliths -> Ashen Ossuary
        Pair(Pair(9f, 1f), Pair(24f, 4f)),
        Pair(Pair(24f, 4f), Pair(40f, 6f)),
        Pair(Pair(40f, 6f), Pair(56f, 10f)),
        Pair(Pair(56f, 10f), Pair(69f, 12f)),
        // Sanctuary -> North Watchtower -> Clockwork Spire
        Pair(Pair(0f, -9f), Pair(2f, -26f)),
        Pair(Pair(2f, -26f), Pair(4f, -45f)),
        Pair(Pair(4f, -45f), Pair(4f, -72f)),
        // Sanctuary -> NW Elder Grove
        Pair(Pair(-7f, -7f), Pair(-20f, -20f)),
        Pair(Pair(-20f, -20f), Pair(-33f, -35f)),
        // Eastern bluff loop
        Pair(Pair(40f, 6f), Pair(34f, -29f)),
        Pair(Pair(34f, -29f), Pair(4f, -45f)),
    )

    private fun hash2D(ix: Int, iz: Int): Float {
        val n = sin(ix * 127.1f + iz * 311.7f) * 43758.5453f
        return n - kotlin.math.floor(n)
    }

    private fun valueNoise(x: Float, z: Float): Float {
        val ix = kotlin.math.floor(x).toInt()
        val iz = kotlin.math.floor(z).toInt()
        val fx = x - ix
        val fz = z - iz
        val ux = fx * fx * (3f - 2f * fx)
        val uz = fz * fz * (3f - 2f * fz)
        val a = hash2D(ix, iz)
        val b = hash2D(ix + 1, iz)
        val c = hash2D(ix, iz + 1)
        val d = hash2D(ix + 1, iz + 1)
        return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz
    }

    private fun fbm(x: Float, z: Float): Float {
        var sum = 0f
        var amp = 0.5f
        var freq = 1f
        for (i in 0 until 3) {
            sum += amp * (valueNoise(x * freq, z * freq) * 2f - 1f)
            freq *= 2.05f
            amp *= 0.48f
        }
        return sum
    }

    private fun smoothstep(edge0: Float, edge1: Float, x: Float): Float {
        val t = ((x - edge0) / (edge1 - edge0)).coerceIn(0f, 1f)
        return t * t * (3f - 2f * t)
    }

    private fun gaussian(dx: Float, dz: Float, radius: Float): Float {
        val d2 = dx * dx + dz * dz
        return exp(-d2 / (radius * radius))
    }

    fun distanceToSegment(px: Float, pz: Float, ax: Float, az: Float, bx: Float, bz: Float): Float {
        val abx = bx - ax
        val abz = bz - az
        val lenSq = abx * abx + abz * abz
        if (lenSq < 0.0001f) return sqrt((px - ax) * (px - ax) + (pz - az) * (pz - az))
        val t = (((px - ax) * abx + (pz - az) * abz) / lenSq).coerceIn(0f, 1f)
        val cx = ax + abx * t
        val cz = az + abz * t
        return sqrt((px - cx) * (px - cx) + (pz - cz) * (pz - cz))
    }

    fun distanceToPath(x: Float, z: Float): Float {
        var minDist = 999f
        for (seg in pathSegments) {
            val d = distanceToSegment(x, z, seg.first.first, seg.first.second, seg.second.first, seg.second.second)
            if (d < minDist) minDist = d
        }
        return minDist
    }

    /**
     * Master heightfield defining the expanded 232m x 232m open world + all 3 new zones.
     */
    fun sampleHeight(x: Float, z: Float): Float {
        val r = sqrt(x * x + z * z)

        // Organic rolling valley base
        var h = 2.0f + fbm(x * 0.030f + 1.7f, z * 0.030f - 2.3f) * 3.6f
        h += valueNoise(x * 0.08f - 4.1f, z * 0.08f + 3.2f) * 1.1f

        // Surrounding mountain amphitheater pushed out to fit all 3 new wings cleanly
        val rim = smoothstep(76f, 114f, r)
        val ridgeNoise = 0.65f + 0.55f * valueNoise(x * 0.052f + 9f, z * 0.052f - 7f)
        h += rim * rim * 30f * ridgeNoise

        // Southern Mirror Lake basin
        val southLake = gaussian(x + 2f, z - 55f, 18.5f)
        val eastCove = gaussian(x - 24f, z - 36f, 15f)
        val westCove = gaussian(x + 31f, z - 28f, 13f)
        h -= (southLake * 5.0f + eastCove * 3.6f + westCove * 3.0f)

        // Small raised stone causeway near player spawn (0, 34)
        val spawnRise = gaussian(x - SPAWN_X, z - SPAWN_Z, 12f)
        h = h * (1f - spawnRise * 0.72f) + 2.6f * (spawnRise * 0.72f)

        // Central Sanctuary plateau (0, 0)
        val sanctuaryBlend = 1f - smoothstep(8.2f, 18.5f, r)
        h = h * (1f - sanctuaryBlend) + 3.1f * sanctuaryBlend

        // North Ridge Watchtower (4, -46)
        val northRidge = gaussian(x - 4f, z + 46f, 19f)
        h += northRidge * 8.2f
        val towerFlat = 1f - smoothstep(6f, 11.5f, sqrt((x - 4f) * (x - 4f) + (z + 46f) * (z + 46f)))
        h = h * (1f - towerFlat) + 10.2f * towerFlat

        // NEW AREA 3: Clockwork Spire North Summit plateau (4, -73)
        val spireDist = sqrt((x - SPIRE_X) * (x - SPIRE_X) + (z - SPIRE_Z) * (z - SPIRE_Z))
        val spireLift = gaussian(x - SPIRE_X, z - SPIRE_Z, 22f)
        h += spireLift * 10.8f
        val spireFlat = 1f - smoothstep(10.5f, 16.5f, spireDist)
        h = h * (1f - spireFlat) + 14.2f * spireFlat

        // West Sunken Archway (-41, 11)
        val archDist = sqrt((x + 41f) * (x + 41f) + (z - 11f) * (z - 11f))
        val archFlat = 1f - smoothstep(7f, 13f, archDist)
        h = h * (1f - archFlat) + 2.35f * archFlat

        // East Whispering Monoliths terrace (40, 6)
        val monoDist = sqrt((x - 40f) * (x - 40f) + (z - 6f) * (z - 6f))
        val monoFlat = 1f - smoothstep(8.5f, 15f, monoDist)
        h = h * (1f - monoFlat) + 4.4f * monoFlat

        // NEW AREA 1: Ashen Ossuary flat dusty bone-yard (69, 12)
        val ossDist = sqrt((x - OSSUARY_X) * (x - OSSUARY_X) + (z - OSSUARY_Z) * (z - OSSUARY_Z))
        val ossFlat = 1f - smoothstep(12.5f, 20f, ossDist)
        h = h * (1f - ossFlat) + 3.85f * ossFlat

        // NEW AREA 2: Mirror-Pool Sanctum sunken reflective cavern floor (-10, 75)
        val mirDist = sqrt((x - MIRROR_X) * (x - MIRROR_X) + (z - MIRROR_Z) * (z - MIRROR_Z))
        val mirFlat = 1f - smoothstep(11.5f, 18.5f, mirDist)
        h = h * (1f - mirFlat) + 0.35f * mirFlat
        // Outer cavern rock cliff embrace behind Mirror-Pool South side
        if (z > 84f && abs(x - MIRROR_X) < 22f) {
            val backWall = smoothstep(84f, 98f, z) * (1f - smoothstep(12f, 22f, abs(x - MIRROR_X)))
            h += backWall * 11.5f
        }

        // Northwest Elder Grove mossy bowl (-33, -35)
        val groveDist = sqrt((x + 33f) * (x + 33f) + (z + 35f) * (z + 35f))
        val groveFlat = 1f - smoothstep(7.5f, 14f, groveDist)
        h = h * (1f - groveFlat) + 4.9f * groveFlat

        // Pier lead causeway staying cleanly above water
        if (abs(x) < 6f && z in 33f..46f) {
            val pierApproach = 1f - smoothstep(2.5f, 6f, abs(x))
            val ramp = smoothstep(46f, 35f, z)
            val targetH = 0.9f + ramp * 1.7f
            h = max(h, h * (1f - pierApproach * 0.6f) + targetH * (pierApproach * 0.6f))
        }

        // Gentle stone bridge ramp leading from Pier South toward Mirror-Pool Sanctum
        val bridgeD = distanceToSegment(x, z, -2f, 51f, -10f, 67f)
        if (bridgeD < 3.6f) {
            val bBlend = 1f - smoothstep(1.8f, 3.6f, bridgeD)
            h = max(h, h * (1f - bBlend) + 0.68f * bBlend)
        }

        return h
    }

    /**
     * Exact walkable ground surface height including Pier deck, Sanctuary dais, and Spire floor.
     */
    fun sampleWalkableHeight(x: Float, z: Float): Float {
        // Wooden lantern pier deck
        if (abs(x) <= 2.7f && z in 41.5f..52.5f) {
            return max(sampleHeight(x, z), 1.08f)
        }
        // Central sanctuary stone dais steps
        val r = sqrt(x * x + z * z)
        if (r <= 8.4f) {
            return if (r <= 6.2f) 3.45f else 3.28f
        }
        // Mirror-Pool reflective stone tiles floor slightly above water
        val mirDist = sqrt((x - MIRROR_X) * (x - MIRROR_X) + (z - MIRROR_Z) * (z - MIRROR_Z))
        if (mirDist < 12.2f) {
            return max(sampleHeight(x, z), 0.35f)
        }
        // Clockwork Spire flat circular floor
        val spireDist = sqrt((x - SPIRE_X) * (x - SPIRE_X) + (z - SPIRE_Z) * (z - SPIRE_Z))
        if (spireDist < 11.2f) {
            return 14.35f
        }
        return sampleHeight(x, z)
    }

    fun bearingAngle(ax: Float, az: Float, bx: Float, bz: Float): Float {
        return atan2(-(bx - ax), -(bz - az))
    }

    fun isClearForTree(x: Float, z: Float): Boolean {
        val r = sqrt(x * x + z * z)
        if (r < 17f || r > 89f) return false
        if (sampleHeight(x, z) < WATER_LEVEL + 1.0f) return false
        if (distanceToPath(x, z) < 4.5f) return false
        if (abs(x) < 9.5f && z in 12f..50f) return false
        // Keep 3 new major wings open so their custom silhouettes shine!
        if (sqrt((x - OSSUARY_X) * (x - OSSUARY_X) + (z - OSSUARY_Z) * (z - OSSUARY_Z)) < 21f) return false
        if (sqrt((x - MIRROR_X) * (x - MIRROR_X) + (z - MIRROR_Z) * (z - MIRROR_Z)) < 19f) return false
        if (sqrt((x - SPIRE_X) * (x - SPIRE_X) + (z - SPIRE_Z) * (z - SPIRE_Z)) < 18f) return false

        for (relic in relics) {
            val dx = x - relic.x; val dz = z - relic.z
            val clearRadius = if (relic.id == "echo_monoliths") 14f else 11.5f
            if (dx * dx + dz * dz < clearRadius * clearRadius) return false
        }
        for (note in loreNotes) {
            val dx = x - note.x; val dz = z - note.z
            if (dx * dx + dz * dz < 4.2f * 4.2f) return false
        }
        return true
    }

    val treePositions: List<Triple<Float, Float, Float>> by lazy {
        val list = mutableListOf<Triple<Float, Float, Float>>()
        var seed = 42197L
        fun nextFloat(): Float {
            seed = (seed * 6364136223846793005L + 1442695040888963407L)
            return ((seed ushr 16) and 0xFFFFL).toFloat() / 65535f
        }
        var attempts = 0
        while (list.size < 130 && attempts < 1700) {
            attempts++
            val angle = nextFloat() * (2f * PI.toFloat())
            val dist = 17f + sqrt(nextFloat()) * 72f
            val x = cos(angle) * dist
            val z = sin(angle) * dist
            if (!isClearForTree(x, z)) continue
            var overlaps = false
            for (existing in list) {
                val dx = x - existing.first; val dz = z - existing.second
                if (dx * dx + dz * dz < 4.5f * 4.5f) { overlaps = true; break }
            }
            if (!overlaps) list.add(Triple(x, z, 0.85f + nextFloat() * 0.65f))
        }
        list
    }

    val rockPositions: List<Triple<Float, Float, Float>> by lazy {
        val list = mutableListOf<Triple<Float, Float, Float>>()
        var seed = 91823L
        fun nextFloat(): Float {
            seed = (seed * 6364136223846793005L + 1442695040888963407L)
            return ((seed ushr 16) and 0xFFFFL).toFloat() / 65535f
        }
        var attempts = 0
        while (list.size < 68 && attempts < 1100) {
            attempts++
            val angle = nextFloat() * (2f * PI.toFloat())
            val dist = 15f + sqrt(nextFloat()) * 73f
            val x = cos(angle) * dist
            val z = sin(angle) * dist
            if (distanceToPath(x, z) < 3.8f) continue
            if (abs(x) < 7.5f && z in 15f..50f) continue
            if (sampleHeight(x, z) < WATER_LEVEL - 0.35f) continue
            if (sqrt((x - OSSUARY_X) * (x - OSSUARY_X) + (z - OSSUARY_Z) * (z - OSSUARY_Z)) < 17f) continue
            if (sqrt((x - MIRROR_X) * (x - MIRROR_X) + (z - MIRROR_Z) * (z - MIRROR_Z)) < 16f) continue
            if (sqrt((x - SPIRE_X) * (x - SPIRE_X) + (z - SPIRE_Z) * (z - SPIRE_Z)) < 15f) continue
            var clear = true
            for (relic in relics) {
                val dx = x - relic.x; val dz = z - relic.z
                if (dx * dx + dz * dz < 8.5f * 8.5f) { clear = false; break }
            }
            if (!clear) continue
            list.add(Triple(x, z, 0.65f + nextFloat() * 1.15f))
        }
        list
    }

    /**
     * Static architectural, tree, and rock colliders across original world + 3 new wings.
     * Dynamic barriers (Ossuary Monolith & Mirror-Pool Illusory Walls) are checked in the renderer.
     */
    val colliders: List<ColliderCircle> by lazy {
        val list = mutableListOf<ColliderCircle>()
        // Sanctuary 8 fluted pillars + Astral Gate side pylons
        for (i in 0 until 8) {
            val a = i * (2f * PI.toFloat() / 8f) + (PI.toFloat() / 8f)
            list.add(ColliderCircle(cos(a) * 7.8f, sin(a) * 7.8f, 0.72f))
        }
        list.add(ColliderCircle(-2.85f, 0f, 0.85f))
        list.add(ColliderCircle(2.85f, 0f, 0.85f))

        // Sunken Archway pillars
        list.add(ColliderCircle(-41f - 3.6f, 11f, 0.85f))
        list.add(ColliderCircle(-41f + 3.6f, 11f, 0.85f))
        list.add(ColliderCircle(-41f - 3.6f, 16.5f, 0.75f))
        list.add(ColliderCircle(-41f + 3.6f, 16.5f, 0.75f))

        // Whispering Monoliths ring
        for (i in 0 until 7) {
            val a = i * (2f * PI.toFloat() / 7f)
            list.add(ColliderCircle(40f + cos(a) * 6.8f, 6f + sin(a) * 6.8f, 0.9f))
        }

        // North Watchtower piers
        list.add(ColliderCircle(4f - 3.2f, -46f + 3.0f, 0.95f))
        list.add(ColliderCircle(4f + 3.2f, -46f + 3.0f, 0.95f))
        list.add(ColliderCircle(4f - 3.2f, -46f - 3.0f, 1.15f))
        list.add(ColliderCircle(4f + 3.2f, -46f - 3.0f, 1.15f))
        list.add(ColliderCircle(4f, -46f - 3.8f, 1.25f))

        // NEW: Ashen Ossuary colonnade pillars (East Wing)
        for (i in 0 until 10) {
            val a = i * (2f * PI.toFloat() / 10f)
            // Leave west entry gap wide open
            if (cos(a) < -0.78f && abs(sin(a)) < 0.45f) continue
            list.add(ColliderCircle(OSSUARY_X + cos(a) * 12.2f, OSSUARY_Z + sin(a) * 12.2f, 0.95f))
        }

        // NEW: Mirror-Pool Sanctum cavern perimeter columns
        for (i in 0 until 8) {
            val a = i * (2f * PI.toFloat() / 8f)
            if (sin(a) < -0.65f) continue // open north entrance from bridge
            list.add(ColliderCircle(MIRROR_X + cos(a) * 11.4f, MIRROR_Z + sin(a) * 11.4f, 1.05f))
        }

        // NEW: Clockwork Spire ruined astronomical piers
        for (i in 0 until 6) {
            val a = i * (2f * PI.toFloat() / 6f) + (PI.toFloat() / 6f)
            if (sin(a) > 0.72f) continue // south entry stairs open
            list.add(ColliderCircle(SPIRE_X + cos(a) * 10.6f, SPIRE_Z + sin(a) * 10.6f, 0.9f))
        }

        // Trees & large boulders
        for (t in treePositions) {
            list.add(ColliderCircle(t.first, t.second, 0.55f * t.third.coerceAtLeast(0.8f)))
        }
        for (r in rockPositions) {
            if (r.third > 0.9f) {
                list.add(ColliderCircle(r.first, r.second, 0.95f * r.third))
            }
        }
        list
    }

    // Fresh spring water basins on dry land (safe alternatives to piranha-filled lake shores)
    val waterSprings: List<WaterSpring> = listOf(
        WaterSpring("spring_sanctuary", "Sanctuary Dew Basin", 5.6f, 6.2f, hydrationGain = 48f, healthGain = 10f),
        WaterSpring("spring_grove", "Elder Grove Spring", -29.2f, -31.2f, hydrationGain = 55f, healthGain = 14f),
        WaterSpring("spring_mirror", "Mirror-Pool Pure Spring", MIRROR_X, MIRROR_Z + 1.8f, hydrationGain = 60f, healthGain = 16f),
    )

    /**
     * Checks if the player is close enough to any lake or cove water edge to scoop water.
     */
    fun isNearWaterEdge(x: Float, z: Float, probeRadius: Float = 2.6f): Boolean {
        if (sampleHeight(x, z) <= WATER_LEVEL + 0.38f) return true
        for (i in 0 until 8) {
            val a = i * (2f * PI.toFloat() / 8f)
            if (sampleHeight(x + cos(a) * probeRadius, z + sin(a) * probeRadius) < WATER_LEVEL - 0.04f) {
                return true
            }
        }
        return false
    }

    /**
     * Deterministic piranha home coordinates guaranteed inside actual water basins.
     */
    val piranhaSpawns: List<Pair<Float, Float>> by lazy {
        val list = mutableListOf<Pair<Float, Float>>()
        val basins = listOf(
            Triple(-2f, 54f, 18f),   // South Mirror Lake (heavily infested)
            Triple(23f, 36f, 15f),   // East Cove
            Triple(-30f, 28f, 14f),  // West Cove
        )
        var seed = 55109L
        fun rnd(): Float {
            seed = (seed * 6364136223846793005L + 1442695040888963407L)
            return ((seed ushr 16) and 0xFFFFL).toFloat() / 65535f
        }
        var attempts = 0
        while (list.size < 18 && attempts < 1400) {
            attempts++
            val basin = basins[attempts % basins.size]
            val a = rnd() * (2f * PI.toFloat())
            val d = 2.0f + sqrt(rnd()) * basin.third
            val px = basin.first + cos(a) * d
            val pz = basin.second + sin(a) * d
            // Require genuine submerged water so piranhas never beach on dry hills
            if (sampleHeight(px, pz) < WATER_LEVEL - 0.35f) {
                list.add(Pair(px, pz))
            }
        }
        list
    }

    /**
     * Deterministic wild animal spawns across dry valley meadows for hunting & eating.
     */
    val animalSpawns: List<AnimalSpawn> by lazy {
        val seeds = listOf(
            Triple(-14f, 24f, AnimalKind.RABBIT),
            Triple(14f, 22f, AnimalKind.STAG),
            Triple(-19f, 14f, AnimalKind.STAG),
            Triple(18f, -14f, AnimalKind.STAG),
            Triple(-12f, -18f, AnimalKind.RABBIT),
            Triple(-27f, -22f, AnimalKind.STAG),
            Triple(29f, -18f, AnimalKind.RABBIT),
            Triple(10f, -34f, AnimalKind.RABBIT),
            Triple(-38f, 2f, AnimalKind.RABBIT),
            Triple(49f, 16f, AnimalKind.STAG),
            Triple(-16f, 36f, AnimalKind.RABBIT),
            Triple(24f, -34f, AnimalKind.STAG),
        )
        seeds.mapIndexedNotNull { idx, (ax, az, kind) ->
            var px = ax; var pz = az
            if (sampleHeight(px, pz) < WATER_LEVEL + 0.5f) {
                // Nudge gently toward valley center onto dry grass
                val len = sqrt(px * px + pz * pz).coerceAtLeast(1f)
                px -= (px / len) * 6f
                pz -= (pz / len) * 6f
            }
            if (sampleHeight(px, pz) < WATER_LEVEL + 0.3f) return@mapIndexedNotNull null
            if (kind == AnimalKind.STAG) {
                AnimalSpawn("animal_stag_$idx", AnimalKind.STAG, "Lantern Stag", px, pz, hungerGain = 36f, healthGain = 18f)
            } else {
                AnimalSpawn("animal_rabbit_$idx", AnimalKind.RABBIT, "Mist Rabbit", px, pz, hungerGain = 22f, healthGain = 10f)
            }
        }
    }

    // 4 Collectible Hunting & Fishing Tools hidden across the valley
    val huntingTools: List<HuntingTool> = listOf(
        HuntingTool(
            id = "tool_knife",
            kind = ToolKind.KNIFE,
            title = "Flint Hunting Knife",
            areaName = "Lantern Overlook",
            x = -5.6f, z = 29.2f,
            perk = "+1.5m hunt reach · +25% meat bonus",
            hint = "Left of the lantern trail just north of where you awakened.",
        ),
        HuntingTool(
            id = "tool_rod",
            kind = ToolKind.ROD,
            title = "Ironwood Fishing Rod",
            areaName = "Lantern Pier",
            x = 1.6f, z = 44.6f,
            perk = "Faster bites · Rare Aurora Trout · 2× yield",
            hint = "Resting beside the wooden pilings on the southern Lantern Pier.",
        ),
        HuntingTool(
            id = "tool_bow",
            kind = ToolKind.BOW,
            title = "Birch Hunting Bow",
            areaName = "Silver Pine Woods",
            x = -24.5f, z = -15.5f,
            perk = "Long-range hunting (11.5m reach!)",
            hint = "Along the northwest forest path toward the Elder Grove.",
        ),
        HuntingTool(
            id = "tool_snare",
            kind = ToolKind.SNARE,
            title = "Hunter's Snare Kit",
            areaName = "Monolith Clearing",
            x = 32.0f, z = 2.0f,
            perk = "Slows fleeing wildlife by 35%",
            hint = "Beside the eastern stones overlooking the Whispering Monoliths.",
        ),
    )

    // 10 Forageable Medicinal Herbs across meadows, woods & Mirror-Pool Sanctum
    val worldHerbs: List<WorldHerb> = listOf(
        WorldHerb("herb_spawn_poultice", MedicineKind.POULTICE, 4.6f, 30.8f),
        WorldHerb("herb_sanctuary_tonic", MedicineKind.TONIC, -6.2f, 10.6f),
        WorldHerb("herb_west_poultice", MedicineKind.POULTICE, -18.5f, 11.2f),
        WorldHerb("herb_arch_tonic", MedicineKind.TONIC, -35.5f, 9.0f),
        WorldHerb("herb_east_poultice", MedicineKind.POULTICE, 21.0f, 1.5f),
        WorldHerb("herb_ossuary_salve", MedicineKind.SALVE, 58.0f, 15.5f),
        WorldHerb("herb_north_poultice", MedicineKind.POULTICE, 7.5f, -22.0f),
        WorldHerb("herb_grove_salve", MedicineKind.SALVE, -36.5f, -31.0f),
        WorldHerb("herb_mirror_salve", MedicineKind.SALVE, -13.2f, 71.5f),
        WorldHerb("herb_bluff_tonic", MedicineKind.TONIC, 28.0f, -21.0f),
    )

    // 3 Crackling Campfire Stations (Cook raw fish/meat for +50% bonus or rest to heal)
    val campfires: List<CampfireSite> = listOf(
        CampfireSite("fire_overlook", "Overlook Campfire", -3.8f, 36.2f),
        CampfireSite("fire_grove", "Elder Grove Camp", -25.8f, -31.8f),
        CampfireSite("fire_bluff", "Eastern Bluff Camp", 30.8f, -23.5f),
    )

    // 3 Interactive Brass Resonance Bells (musical calm wave + repels Hollow Warden)
    val resonanceBells: List<BellSite> = listOf(
        BellSite("bell_sanctuary", "Sanctuary Wind Bell", -6.5f, -6.5f),
        BellSite("bell_arch", "Sunken Arch Bell", -38.0f, 15.2f),
        BellSite("bell_tower", "Watchtower Signal Bell", 7.8f, -43.5f),
    )

    // 3 Scenic Stone Cairn Stacking Spots (rewards bonus Moonleaf Poultice & HP)
    val cairnSites: List<CairnSite> = listOf(
        CairnSite("cairn_west", "West Ridge Cairn", -29.0f, -3.5f),
        CairnSite("cairn_east", "Ossuary Approach Cairn", 51.5f, 4.5f),
        CairnSite("cairn_north", "Observatory Cairn", -5.2f, -61.5f),
    )

    // Fish catch table for the Lantern Pier & Shoreline Fishing mini-game
    val fishTable: List<FishSpecies> = listOf(
        FishSpecies("fish_perch", "Silver Lake Perch", hungerGain = 28f, healthGain = 14f, waterGain = 8f, rarityWeight = 50),
        FishSpecies("fish_piranha", "Crimson Piranha Fillet", hungerGain = 34f, healthGain = 18f, waterGain = 6f, rarityWeight = 32),
        FishSpecies("fish_trout", "Golden Aurora Trout", hungerGain = 48f, healthGain = 30f, waterGain = 22f, rarityWeight = 18),
    )
}
