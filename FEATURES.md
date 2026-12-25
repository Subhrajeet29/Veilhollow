# Veilhollow — Master Features & Expansion Blueprint

> **Codebase**: React + TypeScript + Vite + Three.js (`src/engine/*`, `src/game/*`, `src/components/*`).
> All original Android/Kotlin/Room/OpenGL ES 2.0 concepts from the design doc are mapped cleanly to web equivalents:
> - **Room + Moshi** → Structured versioned `IndexedDB` (with `localStorage` fallback) for profiles, runs, loop history, causality flags, and ending hashes.
> - **OpenGL ES 2.0 (`ShaderPrograms.kt`)** → Three.js custom GLSL `ShaderMaterial`s with multi-point lights, climate grading, distortion, shadow-cones, and smooth mist transitions.
> - **AudioTrack Stereo + Haptics** → Web Audio API (`StereoPannerNode` / `PannerNode` 3D spatial panning) + `navigator.vibrate()` (when supported).
> - **Data Catalogs (`assets/*.json`)** → Typed JSON/TS data modules in `src/game/catalogs/` (`rituals.json`, `books.json`, `prisoners.json`, `levels.ts`, `items.ts`, `endings.ts`).

---

## 0. Current Baseline (Already Implemented)

- [x] **3D Engine (`src/engine/veilhollowEngine.ts`, `shaders.ts`, `worldBuilder.ts`)**: Procedural heightfield, twilight-to-dawn sky gradient, undulating aurora, twinkling stars, animated water with Fresnel reflections, stone paths, lanterns, particles, sky beams, Ossuary ash desaturation, and software-WebGL pacing guard.
- [x] **Level 1 Core World (`src/game/worldData.ts`)**: Central Sanctuary, Astral Gate, Lantern Pier, Sunken Archway, Whispering Monoliths, North Ridge Watchtower, Elder Grove Shrine, Ashen Ossuary (Locked Monolith), Mirror-Pool Sanctum (Illusory Walls), Clockwork Spire (3 floor switches + spinning gears).
- [x] **Collectibles & Progression**: 5 Echo Relics, 10 Echo Shards, 8 Lore Steles, 4 Hunting Tools (Knife, Bow, Rod, Snare), 10 Herbs (Poultice, Tonic, Salve), 3 Campfires, 3 Resonance Bells, 3 Cairns, 3 Pure Springs.
- [x] **Entities & Survival**: Hollow Warden chase AI (awakens at 4 relics, enraged at 5), 18 Lake Piranhas, 12 Wildlife (Stags/Rabbits), Health/Hunger/Hydration loop, Pier fishing mini-game, Echo Pulse guide wisps/stun/scatter.
- [x] **UI & Audio**: Title screen, HUD with compass ribbon, live minimap radar, virtual joystick + desktop `WASD`/mouse look, World Map, Field Pack, Explorer's Codex, Pause/Settings, Victory/Defeat screens, procedural Web Audio ambient synthesizer.

---

## 1. Engine Stability, Architecture & Core Services (Phase 1)

### 1.1 Renderer & Shader Upgrades
- [ ] **Shader Safety & Cleanup**: Audit all custom GLSL shaders (`src/engine/shaders.ts`) for strict WebGL compatibility (no inverted `smoothstep(high, low, x)` args; safe normal matrix transforms).
- [ ] **Multi-Point Dynamic Lighting**: Expand `TERRAIN_FRAG` and `SOLID_FRAG` to accept an array of dynamic point lights (`uLightPos[6]`, `uLightColor[6]`, `uLightRadius[6]`) so player lantern, campfires, thrown flares, boss attacks, Spirit Owl, and spells light the world simultaneously.
- [ ] **Unified Entity-Component Pipeline**: Refactor `VeilhollowEngine` out of hardcoded entity arrays into clean registries:
  - `enemies[]`, `miniBosses[]`, `bosses[]`, `projectiles[]`, `worldItems[]`, `npcs[]`, `prisoners[]`, `pets[]`, `boxes[]`, `traps[]`, `dynamicLights[]`, `interactables[]`.
- [ ] **Mesh Cache & Proper Disposal**: Shared geometry registry + clean level swap disposal so switching across Levels 1–5 leaks zero GPU memory.
- [ ] **Spatial Hash Grid (16m × 16m)**: Partition static colliders, boxes, and NPCs for constant-time `O(1)` physics/collision queries.
- [ ] **Distance Culling & LOD**: Only animate/render detailed grass, particles, and distant props within active ranges; simplify distant tree/ruin silhouettes.
- [ ] **Performance & Battery Settings**: 30 / 60 FPS cap toggle, dynamic render resolution scaling, and battery-saver mode.

### 1.2 Level Streaming & Smooth Mist Transitions
- [ ] **Data-Driven `LevelDefinition` (Levels 1–5 + Sub-Zones)**: Heightfield generator, biome colors, fog/sky uniforms, weather profile, spawn tables, portal/shortcut links, and aftermath modifiers.
- [ ] **1.5s Mist-Wash Transition**: Ramp `uFogDensity` smoothly + swell audio transition chord → swap level geometry across staged frames while veiled → smoothly part fog to reveal new realm.

### 1.3 Stereo Spatial 3D Audio & Haptic Horror
- [ ] **True Stereo 3D Panning (`StereoPannerNode`)**: Pan footsteps, mimic breathing, Mist-Imp giggles, monster wind-ups, and bells relative to `playerYaw` (`sin(relativeAngle)`).
- [ ] **Distinct Acoustic Motifs**: Unique sound signatures per mob, moon phase, boss phase, and level biome.
- [ ] **Haptic Feedback (`navigator.vibrate`)**: Subtle pulses for bow tension, boss footsteps, cracking ice, rising Dread heartbeats, parry impacts, and ambushes.
- [ ] **Optional Audio Captions / Directional Sound Radar**: Edge indicators like `[Left: Wet Footsteps]` or `[Behind: Chain Rattle]` for muted/hearing-impaired play.

### 1.4 The Mist-Weaver "Director AI" (`MistWeaverDirector.ts`)
- [ ] Central background pacing service tracking: `timeSinceLastScare`, `vitalsStress`, `dreadLevel`, `combatFatigue`, `loopsCleared`, and `recentBacktracking`.
- [ ] Dynamically orchestrates wind cutoffs (sudden silence pre-ambush), decoy footsteps, fog surges, Mist-Imp spawn windows, and post-boss aurora relief windows.

---

## 2. Profiles, Persistence, Difficulty & Adaptive Loop Memory (Phase 2)

### 2.1 Multi-Profile Database (`IndexedDB` + `localStorage` fallback)
- [ ] **`ProfileRecord`**: Name, avatar rune, starting difficulty, total loops, % Tapestry unlocked, total playtime, Iron Lantern flag.
- [ ] **`ActiveRunRecord`**: Current level (1–5) / sub-zone, position/yaw, vitals, Dread, thermal temp, ailments, scars, inventory/equipment/stash, pet state, lit lanterns, opened boxes, rescued NPCs, active Oath/curses, Waiting-Path state, `WorldCausalityLog`.
- [ ] **`LoopHistoryRecord`**: Loop number, `endingHash`, `endingId`, `oathId`, `difficulty`, levels cleared, bosses slain, timestamp.
- [ ] **`EndingRegistryRecord`**: Times completed per `endingId`, `oathId`, weapon/route combos used.
- [ ] **`CausalityFlagsRecord` / Aftermath State**: Persistent dead-boss aftermath flags, broken bells, burned bridges, poisoned waters, spent divinations.
- [ ] **Crash-Safe Auto-Save**: Auto-save on `visibilitychange`/`beforeunload`, plus immediate commits for irreversible consequences (broken bells, spent divinations, fallen bridges, Waiting-Path failures).

### 2.2 Difficulty Modes (Per Profile / Loop)
- [ ] **Traveler (Balanced)**: Standard vitals drain, forgiving parry windows, Anchor cairns stay lit, fewer ambushes.
- [ ] **Warden's Prey (Hard)**: Faster hunger/thirst, thicker fog, smarter light/sound-reactive AI, stricter Waiting-Path timers.
- [ ] **Eclipse Nightmare (Brutal / Permadeath-Lite)**: Heavy damage, pack-hunting piranhas, Mimic Echo beacons, failing a boss/trial throws you back a full level, enemy minimap dots disabled.
- [ ] **Iron Lantern Hardcore (Optional)**: Death permanently seals the Explorer Profile — leaving one chosen forged weapon + journal note buried at the death site as a **Legacy Heirloom Vault** for the next new profile.

### 2.3 Adaptive Loop Memory ("The Veil Remembers Every Loop")
- [ ] Tracks each completed loop's recipe: `endingId`, `oathUsed`, `toolsUsed`, `routeTaken`.
- [ ] **Fortified Previously-Cleared Endings**: Repeating an already-beaten route/ending scales that boss with Nightmare moves/armor (e.g., Echo Pulse stun resistance), sealed runes, extra mini-bosses, or strict Waiting Paths — showing an in-world warning (`Difficulty: EXTREME`), while awarding a *"Defied the Veil Again"* badge.
- [ ] **Untrodden Path Whispers**: Unexplored exits, Oaths, and endings softly glow to invite curiosity.
- [ ] **Loop-Crossover / Past-Self Bosses**: On Loop 2+/3+, a boss or mini-boss mirrors your previous loop's silhouette, Oath aura, and weapon loadout!

---

## 3. Haunted Horror, Dread, Unreliable UI & Environmental Atmosphere (Phase 3)

### 3.1 Lantern On/Off Stealth & Dread / Veil-Taint Meter
- [ ] Toggle lantern **ON / OFF** at any time (with fuel/oil consumption & relighting via flint/oil).
  - **ON**: Clear visibility, calms Dread, burns shadow creatures, reveals weak points — attracts stalkers from farther away.
  - **OFF**: Near-invisible to stalking monsters, but Dread climbs steadily in darkness, shrinking visibility and spawning hallucinations.
- [ ] **4 Upgradeable Lantern Lenses / Fuels**:
  1. *Warm Amber*: Balanced light + calms Dread.
  2. *Blue Spirit Flame*: Burns spectral barriers & highlights Mimics/weak spots.
  3. *Crimson Truth Flame*: Reveals hidden ink, phantom bridges & ghost footprints — attracts monsters faster.
  4. *Sun-Glass Lantern*: Harsh zenith flare; burns shadow mobs and dries wet mist.

### 3.2 Shader Hallucinations & Audio Scares
- [ ] High-Dread GLSL collapse: `uFogDensity` tightens down to ~8m visibility, `uDesaturate` pulses, subtle FOV warp, phantom footprints, and fake Echo Beacons that turn into ambush shadows when approached.
- [ ] Audio scares: panning phantom footsteps right behind the player, distant unprompted bell tolls, whispered chimes, and sudden wind silence immediately before ambushes.

### 3.3 Haunted "Unreliable UI" (High Dread >= 75% — Strict 3-Cure Rule)
- [ ] UI corruption: fake low-HP flickers, phantom pack items with disturbing text, lying/spinning compass needles, false interact prompts (*"Don't turn around"*), jittering bars, whispers inside Pause/Codex menus.
- [ ] **ONLY 3 Scarce Ways Across All 5 Levels to Restore Normalcy** (normal tonics & sleeping do NOT cure it):
  1. **Sanctuary Dew Purge**: Drink directly from one of the 3 pure Spring Basins (can dry in Ember-Dry or freeze in Frost-Veil).
  2. **Rite of Silent Clarity**: Rare ritual (Moonleaf Ashes + Silver Tear, unlit campfire, zero nearby enemies, Clear Night).
  3. **Bright Sun Zenith Exposure**: Stand unarmed in open Bright Sun for 45s (heavy hydration drain + overheating risk).

### 3.4 Shadow-Stealth, Acoustic Noise, Footprints & Thermal Cold
- [ ] **Moon/Sun Shadow-Stealth**: Compute whether the player stands inside directional shadow cones cast by monoliths, cliffs, or pillars relative to active Moon/Sun for stealth bonuses.
- [ ] **3D Acoustic Noise Propagation**: Every action emits a sound radius (heavy armor clank, missed arrow clatter, cracking ice, Ash-Lung cough, thrown pebble lure).
- [ ] **3D Footprint & Blood-Trail Tracking**: Injured bosses, fleeing stags, and the player leave temporary muddy, snowy, or glowing ash tracks in the terrain shader.
- [ ] **Thermal & Coldness System**: High altitudes, Frost-Veil season, and dead-boss zones lower temperature — adding breath frost particles, crunching snow audio, blue-steel tint, and shivering camera micro-tremors.

### 3.5 Core Horror Entities (4 Signature Valley Horrors + Expanded Roster)
1. **The Hollow Warden** (Valley Hunter): Hunts lantern light and sound; now fightable with breakable antler/phases.
2. **The Ashen Choir** (Ossuary Weeping Angels): Freeze when illuminated directly by your lantern; sprint when lantern is off or you look away.
3. **The Drowned Keepers** (Mirror Lake & Depths): Emerge from deep water at high Dread or Blood Moon to drag you in.
4. **Mimic Lanterns**: Rare false trail-lanterns with cold blue/violet flames; approaching triggers a scream and ambush.

---

## 4. Combat, Elements, Gear, Magic & Forging (Phase 4)

### 4.1 Real-Time Combat & Ergonomics
- [ ] **Real 3D Projectile Physics (Bow / Crossbow / Thrown Spear / Sling)**: Fire along camera look vector with gravity arc, arrow flight trails, head/weak-point crystal crits, and retrievable thrown spears.
- [ ] **Melee + Stamina + Dodge-Dash + Timed Parry**:
  - Stamina bar governing sprints, swings, climbing, and quick-tap Dodge-Dash (with brief i-frames).
  - Fast melee slashes with 30ms hit-stop, camera recoil, slash arcs.
  - Timed Parry using **Echo Pulse** or **Ironwood Buckler** to stagger attackers for counter-damage.
- [ ] **Soft Target Lock-On**: Smoothly orbits camera toward nearest boss/enemy/stag for circle-strafing.
- [ ] **2-Tap Quick-Wheel / 4-Slot Hotbar**: Instant swap between Weapon, Ranged/Tool, Tactical Item, and Remedy without pausing.
- [ ] **Off-Screen Threat Arcs**: Edge shimmer showing direction of unseen wind-ups behind you.
- [ ] **Optional Gyroscope Micro-Aiming** (mobile devices with `DeviceOrientationEvent`).

### 4.2 Systemic Elemental Chemistry
- [ ] **Fire / Ember**: Burns vines, ignites oil slicks, melts ice shields, dries wet gear, scares beasts.
- [ ] **Water / Brine**: Extinguishes fire, conducts Resonance/Lightning, douses lanterns, slows fire wraiths.
- [ ] **Sound / Resonance**: Bells, sonic arrows, hammer slams — shatters crystal armor, triggers cave-ins, stuns Warden.
- [ ] **Shadow / Ash**: Blinds vision, buffs dark weapons, weakens in Truth-Flame.
- [ ] **Clockwork / Time**: Freezes gears, traps, projectiles, and food spoilage.

### 4.3 Weapons, Shields, Armor & Tactical Gear (20+ Weapons & 15+ Armor/Trinkets)
- [ ] **Melee**: Flint Knife, Twin Shadow Daggers (stealth backstab), Hollow-Bone Spear (thrust + throw), Resonance Hammer (shockwave/armor break), Abyssal Scythe (lifesteal/hydration), Silvered Rapier, Torch-Club.
- [ ] **Ranged & Utility**: Birch Bow, Compound Bone Bow, Obsidian Hunting Bow, Hand-Crossbow, Sling (infinite pebbles to lure/ring bells), Grappling Hook / Rope-Dart (pull loot, swing gaps, yank enemies).
- [ ] **Special Ammo**: Ember Arrows, Sonic Bell-Arrows, Tether Arrows.
- [ ] **Defense & Gear**: Ironwood Buckler, Ward Talisman, Warden-Hide Cloak (stealth), Piranha-Scale Greaves (water speed), Ice Cleats, Silent Moss Boots, Water-Striders, Warden Mask, Plague Mask (Ash-Lung), Diver's Glass, Rings & Charms.
- [ ] **Faction Disguises (Social Stealth)**: Wearing Warden Mask, Ashen Choir Robes, or Clockwork Plates lets you pass patrols until you draw a weapon or flash light.
- [ ] **Craftable Tactical Gear (at Campfires)**: Salt/Ash Flares (safe-zone light ring burning monsters), Placeable Snare Traps (pin stags / halt Warden 8s), Lantern Oil, Whetstones, Clear-Mind Tea.

### 4.4 The Astral Forge, Boss Drops & Dynamic Alchemy Cauldron
- [ ] **Boss/Mini-Boss Material Drops**: Warden's Fractured Antler, Abyssal Leviathan Pearl, Ashen Rib-Silk, Horologist's Mainspring, Crimson Piranha Fangs, Elder Stag Horns, Mimic Hinges, Eclipse Shards.
- [ ] **Boss Rematch Altars / Cairns**: Re-summon defeated bosses in harder *"Echoed"* forms for rare drops.
- [ ] **Astral Forge UI**: Forge/upgrade weapons, upgrade lantern lenses, repair rusted blades, brew cures, dry soaked bowstrings.
- [ ] **Dynamic Alchemy Cauldron (Freeform Brewing)**: Mix any 3 ingredients (herbs, organs, lake slime, ash, oil) for experimental potions, volatile explosions, glow-skin, or hallucination brews logged in the **Alchemy Journal**.

### 4.5 6 Unlockable Mystic Powers (2-Slot Loadout) + 3-Slot Spell Weaving
- [ ] **Echo Pulse** (stagger, guide wisps, shatter illusions, parry).
- [ ] **Veil Step** (phase-blink dash with i-frames through shockwaves/grates).
- [ ] **Chronos Seal** (freeze gears, slow projectiles, pause Waiting-Path timers 4s).
- [ ] **Tide Call** (summon phantom piranha/water surge).
- [ ] **Ember Sigil** (ground rune trap scorching pursuers).
- [ ] **Spirit Sight** (highlight hidden boxes, animals, secret doors & silhouettes through fog).
- [ ] **Modular 3-Slot Spell Weaving**: Combine `Shape + Element + Trigger` runes (e.g., *Ring + Frost + On-Parry* or *Arrow + Sound + Delayed*).

### 4.6 Survival Friction, Ailments & Playful Hurdles
- [ ] **Wetness, Rust & Jamming**: Chest-deep water douses lanterns (8–12s relight), soaks bowstrings (shorter range until dried), and rusts iron blades (sharpen with whetstone).
- [ ] **Item Spoilage → Rotten Bait**: Raw meat/fish spoils over time into *Rotten Bait* (distracts piranhas, lures Mimics, feeds Carrion Beasts).
- [ ] **Weight & Fragile Rope/Ice Bridges**: Heavy forged gear makes bridges groan and crack — stash extras at camp, dash, or Veil Step across.
- [ ] **Liar's Compass & Fog Madness**: Magnetic anomalies in Level 4 and high-Dread zones spin/flicker compass & minimap until cured.
- [ ] **Lingering Ailments**: Ash-Lung (loud cough every 15s alerting mobs), Frost-Bite (slow turn & stamina drain), Lantern Curse (purple beacon attracting stalkers).
- [ ] **Thieving Mist-Imps**: Dart from bushes, steal 1 item/shard, sprint to hollow stumps — chase, shoot, or trade shiny junk to recover.

---

## 5. Living World, Butterfly Effect, NPCs, Companions & Mysteries (Phase 5)

### 5.1 Butterfly Effect Engine (`WorldCausalityLog`)
- [ ] Tracks hundreds of subtle flags & counters causing downstream ripple effects:
  - Drink dirty lake water → hidden **Brine-Taint** (2× piranha range; your reflection fights you as a boss in Level 2–3).
  - Leave campfires burning → sparks burn a wooden bridge later OR spawn a Cinder-Wraith.
  - Over-hunt wildlife vs spare/feed → triggers **The Pelt-Stalker** mini-boss (or a Spirit Stag breaks open a Level 4 barred gate).
  - Collect "useless junk" (Rusted Clapper, Broken Lens, Wet Letter, Brass Coin) → bribes gatekeepers, unjams gears, proves murder mysteries.
  - Over-ring Resonance Bells → cracks bronze, unleashing **The Deafening Choir** ambush in Level 4.
  - Step on Ossuary graves (≥ 5 desecrations) → dead keepers rise during Level 3's boss fight.
  - Let food rot → Rotten Bait utility / Carrion Beetle swarms.

### 5.2 Playful & Dangerous Mini-Boxes
- [ ] **Rune Lockboxes**: 3-ring rotation puzzle or musical chime memory test (3–5 procedural notes) → rare arrows, tonics, map fragments.
- [ ] **Cursed Gamble Boxes**: High-tier blessing paired with playful curse (e.g., *bells attract piranhas* or *purple wraith-magnet lantern*).
- [ ] **Mimic Chests (1 in 6)**: Subtle breathing lid / teeth glint under lantern light — careless open triggers Chest-Crawler ambush fight! Strike/pulse first to stun.

### 5.3 Dead Trail Lanterns, Dynamic Respawns & Risk-Reward Resting
- [ ] **Dead Trail Lanterns**: Half start unlit; lighting with lantern oil creates permanent safe corridors monsters avoid.
- [ ] **Dynamic Respawns & Campfire Suspense**: Wildlife/herbs/fish/patrols respawn over time or when resting — resting heals/cooks *but advances Sky Phase* (risking a Blood Eclipse).

### 5.4 Interactive NPCs, Spectral Keepers & 100 Trapped Prisoners
- [ ] **8+ Major Interactive NPCs**: Archivist Maren, Lampwright Torin, Horologist Vael, Botanist Sera, Warden Orin (branching trust/steal/quest/banish dialogue; mid-fight assists if befriended), **The Ash-Smith** (forging), **The Blind Cartographer** (maps, Waiting Paths, loop-fortification hints), **The Rival Traveler** (roaming second lantern hunter — cooperate, race, or hunt), **The Ferryman / Skiff-Wright**.
- [ ] **100 Trapped NPC Rescues ("Prisoners of the Veil")**:
  - ~25 hand-crafted major characters + ~75 seeded villagers/scouts/apprentices (`prisoners.json`).
  - Trap types: Bone cages in boss dens (timed sacrifice!), collapsed village cellars, sunken diving bells, frozen ice caves, Mimic cellars, and lore-riddle stone doors.
  - Rewards: Enlightenment/XP, **Village Rebuilding** (opens smiths/herbalists/book traders in safe havens), inconspicuous rare trinkets (*Chipped Glass Marble*, *Tarnished Tuning Fork*) used in Tier-5 rituals/endings.
  - **Horror Twist**: Select "trapped voices" in dark areas are **Doppelgängers / Bait-Wraiths**.

### 5.5 4 Tameable 3D Spirit Companions
- [ ] **Mist Fox** (Level 1 Woods — tame with cooked fish/meat): Sniffs buried boxes, growls at Mimics/ambushes, distracts mini-bosses.
- [ ] **Glimmer Owl** (North Ridge / Spire): Overhead spotlight when lantern is off; marks boss weak points.
- [ ] **River Otter / Hatchling Leviathan** (Mirror Lake): Scares small piranhas, dives for sunken Echo Shards.
- [ ] **Clockwork Beetle** (Level 4): Auto-picks rune lockboxes.
- [ ] *(Dark Moral Twist: Certain Oaths/curses demand sacrificing or corrupting a companion.)*

### 5.6 Tiered & Mystic Flutes (4 Tiers — Live Web Audio Synth)
1. **Common Reed Whistle** (Craft): Calls pet, distracts wildlife, mimics birds.
2. **Carved Bone-Flute** (Level 2 Mini-Boss): 5-note melodies open Singing Stones, sleep Drowned Keepers (12s), calm stags.
3. **Singing Star-Glass Flute** (Level 3/4 Vault): 6-note forbidden chord shatters crystal boss armor, reverses river currents, reveals invisible bridges (15s).
4. **Hollow-Horn / Astral Choir-Pipe** (Folk-Myth Ritual): High cost (+40 Dread + durability crack) — *Eclipse Chord* forces a 60s Blood/Violet Moon; *Sovereign Note* turns mobs against each other or summons a Spectral Fin/Ancestor Shade to slam a boss.

### 5.7 Astral Projection ("Spirit Detach" — Strictly Gated)
- [ ] **Unlock Gate**: Assemble torn *Grimoire of the Unbound Breath* (Level 2 + Level 3) & perform *Rite of the Severed Shadow* under Violet Moon or Dark Sun (-30% Max HP or Living Heart-Crystal).
- [ ] **Use Gate**: Only usable while sitting inside a lit Chalk/Salt Circle (never mid-combat/falling/swimming).
- [ ] **Limits**: 18s tether timer, 25m range (violation snaps back violently: -35 HP + Torn-Soul Scar), cannot pick up loot/pull levers/fight/pass Salt-Silver Wards or Truth-Flame Rings, real body remains vulnerable in the world.

### 5.8 Psychometry ("Ghost Silhouette Echoes")
- [ ] Touching corpses, wrecked boats, or broken relics replays a 5-second translucent 3D phantom scene showing partial visual clues — **walls, cipher doors, weight plates, and riddle seals remain locked** for the player to solve.

### 5.9 Detective Mystery Web, Knowledge Codices & Anti-Tedium Exploration
- [ ] **Playable Prologue (First 5–15 min)**: Wake cold at dying fire → learn lantern toggle → dying keeper gives Torn Book Page + 1 Basic Ritual + 1 Dodge/Parry → step out onto Lantern Overlook. Optional *Whisper Guidance* toggle for Loop 1.
- [ ] **Mystery "Thread Board" (Codex)**: Connected node graph linking Characters, Relics, Bosses, Drops, and Places (e.g., Torin's oil flask → frenzied piranhas → Sera's lab note → hidden underwater vault).
- [ ] **Dynamic Bestiary**: Blank until observed/fought/read; records silhouettes, weaknesses, moon mutations, drops.
- [ ] **Ritual Alchemy & Failure Log**: Tracks backfire discoveries and experiments.
- [ ] **Safe-Haven Stash Chests**: Store heavy gear before fragile bridges.
- [ ] **Detailed Item Inspection**: Zoom in on trinkets to discover scratched numbers/riddles/runes on the back.
- [ ] **Risky Astral Fast-Travel (Waystones)**: Unlocked via ritual; warping advances the calendar and risks Liminal Ambush detours during hostile moons.
- [ ] **Custom Map Pins & Notes**: Place colored labeled pins anywhere on the World Map.

---

## 6. 5 Interconnected Levels, Sub-Zones, Trials, Aftermath & Bosses (Phase 6)

### 6.1 The 5 Levels + 12+ Sub-Zones & Cross-Level Cause/Effect
1. **Level 1 — Veilhollow Valley (Twilight Basin)**: Pine woods, Mirror Lake, Sanctuary, Piers, Coves. *Main Boss*: **The Hollow Warden**. *Exits*: Astral Gate (L2), Ashen Descent (L3 secret), Lake Boat (early escape).
2. **Level 2 — Sunken Causeway & Mirror Depths**: Flooded cathedrals, glowing fungal islands, wooden rafts/stepping stones, cyan fog, piranha swarms, Drowned Keepers. *Main Boss*: **The Abyssal Leviathan**.
3. **Level 3 — Ashen Ossuary & Cinder Crypts**: Desaturated ash canyons, bone bridges, magma fissures, ash storms, Weeping-Angel Ashen Choir, braziers. *Main Boss*: **The Bone-Weaver Matriarch**.
4. **Level 4 — Clockwork Observatory & Frost Spires**: High-altitude ruins, giant rotating walkable gear platforms, wind gusts, ice bridges, time-warp rifts. *Main Boss*: **The Fractured Horologist**.
5. **Level 5 — The Fractured Horizon**: Reality-shattered eclipse arena with floating remnants of Levels 1–4 around a colossal sundial. *Final Boss*: **The Fifth Alignment Incarnate** (or **Your Past-Self Echo**).
- **12+ Instanced Sub-Zones / Caves / Vaults**: Hidden wells, sunken hulls, clockwork interiors, smithy tunnels, entered via smooth mist transitions.
- **Cross-Level Cause & Effect**:
  - Level 4 floodgate lowers water in Levels 1 & 2, exposing sunken ruins/chests.
  - Forging Truth-Flame Lantern in Level 3 reveals hidden invisible bridges & ink in Level 1.
  - Unsealing Ossuary elevator opens a shortcut straight back to Level 1 Whispering Monoliths.

### 6.2 "Path-Waiting" Threshold Trials & Fall-Back Penalty
- [ ] Between Levels 2–4: threshold trials (*Hold the Flame 60s*, *Silent Bridge without sprinting*, *Shadow Siege*, *Blood-Aurora Eclipse Bridge*).
- [ ] **Fall-Back Penalty**: Failing a trial, breaking an Oath condition, or dying on a cursed route casts you back to the **previous level's shore** with bruised vitals, lost offering, and warning sky text (while keeping permanent tools & unlocked Anchor Cairns fair).

### 6.3 "Hollowed Aftermath" (Backtracking to Dead-Boss Levels)
- [ ] Higher-level crises require revisiting earlier levels whose bosses are already dead — triggering haunted aftermath events instead of boss fights:
  - *Frozen Bell-Chord (L4 → L1)*: Unkillable headless **Warden-Husks**, Mist-Imps sabotaging fires, HUD reticle static, sound-memory bell repair.
  - *Brine Backflow (L3 → L2)*: Hyper-aggressive Eels, rotting piers/floating planks, Drowned Whispers mimicking NPCs.
  - *Unburied Ash-Debt (L5 → L3)*: 4m-visibility Ash-Blizzards, Grudge Piles spawning bone-crawlers, statues turning when your lantern flickers.

### 6.4 Expanded Mobs, 12+ Mini-Bosses, 6 Main Bosses & Turf Wars
- [ ] **15+ Normal Mobs**: Lake Piranhas, Razor Eels, Drowned Keepers, Ashen Choir, Cinder-Wisps, Bone-Hounds, Frost-Bats, Mist-Imps, Mimic Chests, Carrion Beetles, Shadow Stalkers, Clockwork Automatons; Neutral: Lantern Stags, Mist Rabbits, Giant Mire-Crabs, Aurora Owls, Cave Salamanders.
- [ ] **Monster-vs-Monster Turf Wars**: Piranhas attack Drowned Keepers, Bone-Hounds hunt Mist-Imps, kited mini-bosses clash for free loot.
- [ ] **12+ Mini-Bosses**: The Pale Huntsman (drops Obsidian Bow), The Pelt-Stalker (over-hunting spawn), The Bell-Keeper Shade, The Drowned Twin (your reflection), The Ash-Hound Alpha, The Gear-Golem, The Hoarder Mimic King, The Fallen Rival, plus realm guardians.
- [ ] **6 Multi-Phase Main Bosses**: Hollow Warden, Abyssal Leviathan, Bone-Weaver Matriarch, Fractured Horologist, Fifth Alignment Incarnate, and **Secret Past-Self Avatar**. All feature telegraphed floor rings/audio wind-ups and environmental counters (parry, bow weak-points, bells, gears).

### 6.5 Traversal Physics, Economy & Bounties
- [ ] **Navigable Lantern Skiff / Rafts**: Repair & paddle across Mirror Lake / flooded ruins, fending off leaping piranhas and harpooning Leviathan tentacles.
- [ ] **Cliff Climbing, Pitons & Vertical Plunge Attacks**: Climb steep cliffs/towers (draining stamina), bypass gates, drop for aerial plunge strikes.
- [ ] **Digging & Excavation (Trowel / Pick-Shovel)**: Dig buried caches sniffed by Mist Fox, drain cursed pools, collapse unstable cavern pillars onto mini-bosses.
- [ ] **Dynamic Village Barter & Scarcity Economy**: Firewood/soup spikes in Frost-Veil; oversupplying fish lowers price; hurting NPCs locks doors at night.
- [ ] **Bounty Contracts & Night Hunts**: Rotating moon-restricted contracts (e.g., *Slay Ash-Hound Alpha before Bright Sun without Fire*) unlocking rare blueprints & titles.

---

## 7. Celestial Cycles, Seasons, Almanac & 200 Rituals System (Phase 7)

### 7.1 `WorldClimateEngine` (24-Day Seasonal & Celestial Cycle)
- [ ] **4 Seasons**: `FROST_VEIL` (frozen walkable lake ice), `MIST_THAW` (higher floods), `EMBER_DRY` (dry springs, wildfires), `ASH_FALL` (buried trails, ash storms).
- [ ] **6 Celestial States**:
  - *Blood Moon*: Crimson sky/water, +30% melee crit/bleed, rapid Dread, frenzied mobs & boss Blood Phases.
  - *Orange Moon (Harvest)*: Copper mist, 2× campfire healing, ember weapon buff, high thirst, Cinder-Wraiths.
  - *Violet Moon (Astral)*: Violet aurora, Enlightenment surge (-50% mystic cost, invisible glyphs glow), -40% physical armor, phasing wraiths, secret rituals visible.
  - *Pale / Frost Moon*: Frozen edges/ice sheets, cold drains max stamina/HP, piranhas sleep, Frost-Hounds/Ice-Mimics prowl.
  - *Bright Sun (Harsh Zenith)*: Golden glare, cures Dread & burns shadow ailments, heavy metal armor overheats (2× thirst), solar-armored bosses.
  - *Dark Sun (Black Eclipse)*: Pitch-black eclipse, lantern halved, Truth-Sight awakens, shadow HP/sanity tick, all bosses awaken, iron dulled unless ritual-blessed.
- [ ] **Dynamic Weather**: Rolling fog banks, starlight showers (instant Echo Pulse refill), ash storms, snow blizzards.
- [ ] **The Unreliable Almanac**: Shows probability windows (*"Days 11–14: High chance of Violet Moon"*), NOT exact timestamps.
- [ ] **Dangerous Divination (Orrery Blood-Scrying)**: Sacrifice 35% Max HP / spike Dread / trigger hunter wave with Boss Eye → exact hourly Weather & Moon forecast for 3 in-game days before burning out.

### 7.2 The 200 Rituals & Performances System (`rituals.json` + `books.json`)
- [ ] **Unified `RitualDefinition` Schema**: `id`, `title`, `tier`, `bookId`, `requiredItems[]`, `requiredState`, `requiredCelestial`, `requiredLocationTag`, `performanceType`, `durationSec`, `outcomeId`, `backfireEffect`.
- [ ] **5 Tiers / 200 Total Distributed Across 7 Categories**:
  - `BASIC` (~50) | `HARD` (~55) | `RARE` (~45) | `MYSTIC` (~30) | `FOLK_MYTH` (~20)
  - 35 Campfire & Survival Rites
  - 35 Combat & Weapon-Awakening Rites (new Fight Moves, infusions)
  - 30 Scar Healing & Scar Ascension Rites (2 opposing rites per ~15 Scars)
  - 30 Trap, Waystone & Divination Rites
  - 25 Pet, NPC & Village Blessing Rites
  - 25 Companion / Oath & Boss-Weakening Rites
  - 20 Forbidden Folk-Tale Rites (rumors in L1–2; real in L4–5; unlock secret endings)
- [ ] **40+ Collectible Books & Torn Folios**: Incomplete books missing pages trigger unpredictable **backfire curses** if attempted early.
- [ ] **4 Interactive Live Performance Mini-Games**:
  1. `RUNE_TRACE` — Smoothly trace glowing multi-stroke geometric sigils.
  2. `BELL_CADENCE` — Timed audio/visual rhythmic hits.
  3. `SILENT_STILLNESS` — Zero movement & lantern off while shadow steps circle (15–20s).
  4. `CIRCLE_DEFENSE` — Survive mob waves inside a shrinking chalk ring (30–60s).

### 7.3 Scar & Mutation System (Key Documented Rituals)
| Scar | Base Penalty & Quirk | Purification (Heal) | Ascension (Power Mutation) |
|---|---|---|---|
| **Frostbitten Hand** | -25% bow speed, shaky aim; +10% frost resist | *Ember-Thaw Bath* (Campfire, 2 Ember-Roots, Stag Fat, Sun/Orange Moon) | *Rime-Grip of the Spire* (L4 Ice Altar, Frost-Bat Heart, Blizzard → attacks inflict Frostbite; 2× fire dmg taken) |
| **Torn-Soul Scar** | -25 Max HP, UI static whisper | *Mending of the Cord* (Sanctuary Spring, Silver Thread, Poultice, Calm Night) | *Twin-Shadow Split* (Mirror-Pool, Doppelgänger Ash, Broken Mirror, Violet Moon → 36s Projection + stun pulse; -15 Max HP) |
| **Star-Burned Eye** | Sun glare, tunnel vision at noon | *Salve of Blind Sera* (Elder Grove, Owl Feather, Pure Dew, Salve, Mist → blind 30m walk) | *Third-Iris of the Fifth* (Spire, Leviathan Pearl Eye, Mask Frag, Dark Sun → permanent passive Truth-Sight; Sun hurts) |
| **Brine-Vein Infection** | 2× piranha range, 50% fire heal | *Salt-Purge Boil* (Campfire, 3 Bitter Herbs, Spring Flask, Ember-Dry) | *Covenant of the Drowned* (L2 Sunken Altar, 5 Piranha Fangs, Leviathan Scale, Blood Moon → piranha allies & fast swim; 2× thirst in dry/fire) |
| **Shattered Rib** | -20% stamina, loud wheeze | *Splint of Ironwood* (Ash-Smith Forge, Elder Bark, Stag Sinew, Poultice) | *Cage of Hollow Bone* (Ossuary, Bone-Weaver Rib, 3 Shards, Ash-Fall → +35% stagger resist & bone thorns; -10% sprint) |

### 7.4 Core Utility Rituals
- **Rite of the Severed Shadow** (Unlocks Astral Projection — *Grimoire Vol I & II*, Living Heart-Crystal, Chalk, unarmed, Violet Moon/Dark Sun).
- **Rite of Silent Clarity** (Cures Unreliable UI — *Maren's Ledger*, Moonleaf Ashes, Silver Tear, unlit campfire, zero enemies 25m, Clear Night).
- **Chant of the False Eclipse** (Empowers Choir-Pipe Flute — Blood-Crystal, 100% Dread, Clockwork Spire, 6-note melody).
- **Orrery Blood-Scrying** (3-day exact weather/moon forecast — Boss Eye, 2 Shards, -35% Max HP).
- **Rite of the Forgotten Name** (Folk Myth — Chipped Marble, Tarnished Coin, Dead Man's Bell, zero armor, lantern off, Dark Sun, L5 Rift → Secret 6th Abyssal Realm / Paradox Branch).

---

## 8. Oaths, The Loom of Consequences (1,000+ Endings) & Meta-Features (Phase 8)

### 8.1 Swearable Oaths (Real Buffs + Curses)
- [ ] **Oath of Dawn** (Maren): Heals near fire/lanterns; weakened in darkness.
- [ ] **Oath of Hollow Ash** (Warden/Ossuary): Monsters ignore longer; food heals less & monochrome world.
- [ ] **Oath of the Deep Mirror** (Mirror-Pool): Piranhas ally & fast wading; fire/campfires drain HP.
- [ ] **Oath of the Orrery** (Vael): Slows time during Echo Pulse; Clockwork Warden hunts across loops.
- [ ] **Oath of the Wild Beast**: Hunting/bow bonuses; shunned by shrines.
- [ ] **Oath of the Lanternless Wild**: Reject all keepers; pure survival instincts.
- [ ] **Oathbreaker State**: Triggered automatically when violating/switching an Oath mid-run.

### 8.2 The Loom of Consequences (6-Axis Combinatorial Ending Engine)
Combines **8+ Exits × 7+ Oaths × 10+ World Flags × NPC/Rival Fates × Companion/Corruption State × Loop History** (5,000+ possible combinations narrowed by **Priority Twist Cards**):
- [ ] **Exits**: Astral Gate (Center), Ashen Abyss (Ossuary), Mirror Depths (Mirror-Pool), Clockwork Core (Spire), Lake Boat Escape (South Pier), Deep Cave Collapse, Elder Root Merger, Sky Observatory Rift (+ Secret 6th Abyssal Realm).
- [ ] **Signature Classic + Secret Endings**: *The True Morning*, *The Pale Dawn*, *The Gentle Shepherd* (Pacifist), *Crown of the Next Warden*, *The Broken Minute*, *The Reflected Stranger*, *Coward of the Mist*, plus paradox triggers (slay every spectral NPC, extinguish every lantern, ring all 3 bells during Eclipse, die inside unsealed gate).
- [ ] **Dynamic Epilogue Composer**: Generates a unique **Title**, **4–6 paragraph stitched narrative** tracing your exact butterfly causes, custom **3D camera ending diorama/shader**, and a **Fate Signature Hash** (e.g., `FATE #0418 — "The Rust-Choked Morning of the Three-Bell Traitor"`).
- [ ] **Tapestry of Fates (Codex Tree Visualizer)**: Shows branching silhouettes of all major routes, Oaths, and unlocked Fate Hashes.
- [ ] **Endless Loop+ ("No Certain Ending")**: Wake into Loop II+ where landmarks subtly rearrange (extra monolith, wrong sunrise direction, red sky reflected in blue water) and prior endings persist as history.

### 8.3 Shareable World Seeds & Ghost Message Bottles (Async Multiplayer)
- [ ] Deterministic **World Seed** export/import string so friends play the exact same generated seed.
- [ ] Local **Echo Bottle Messages** left at death/victory sites appearing as ghost lanterns in future loops.
- [ ] *(Optional future cloud sync via Firebase/backend when requested for cross-player async Ghost Bottles & Past-Self phantoms.)*

### 8.4 Accessibility & Customization
- [ ] Distinct **runes/silhouettes** paired with every moon, switch, and status color (color-vision safe).
- [ ] **HUD Layout Flip** (left-handed swap) + adjustable button opacity/scale.
- [ ] **Audio Captions / Directional Sound Radar** toggle.
- [ ] **Whisper Guidance** toggle (contextual Loop 1 hints).

---

## Suggested Implementation Order (One Step at a Time)

1. **Step 1 — Engine & Audio Foundation**: Shader multi-light upgrade, spatial hash grid, unified entity registry, Stereo 3D Web Audio panning + haptics, `MistWeaverDirector`, `IndexedDB` multi-profile DB + `WorldCausalityLog`.
2. **Step 2 — Horror, Stealth & Climate Core**: Lantern On/Off + Dread/Veil-Taint meter, shader hallucinations, Haunted Unreliable UI (with 3 scarce cures), `WorldClimateEngine` (seasons, 6 celestial states, Unreliable Almanac, Divination), Ashen Choir / Drowned Keepers / Mimic Lanterns.
3. **Step 3 — Combat, Forging & Tools**: Bow projectiles + arrows, melee/stamina/dodge-dash/parry, Lock-On + Quick-Wheel, elemental chemistry, wetness/rust/ailments, Astral Forge, 6 Mystic Powers, Dynamic Alchemy, Mist-Imps, Mini-Boxes.
4. **Step 4 — Living World, NPCs, Companions & Mysteries**: Spectral NPCs, Ash-Smith, Blind Cartographer, Rival Traveler, 4 Tameable Pets, Tiered Flutes (1–4), Astral Projection (gated), Psychometry echoes, 100 Trapped NPC catalog, Thread Board, Bestiary, Stash Chests, Map Pins, Waystones.
5. **Step 5 — Levels 2–5, Traversal, Bosses & Aftermath**: Raft/skiff sailing, cliff climbing/pitons, digging, 4 new level heightfields + 12 sub-zones + mist transitions, Waiting Paths & Fall-Back Penalty, Hollowed Aftermath events, 12+ Mini-Bosses & 6 Main Bosses, village economy & bounties.
6. **Step 6 — 200 Rituals, Scars, Oaths & 1,000+ Ending Loom**: `rituals.json` + `books.json` + 4 interactive performance mini-games, Scar Purification vs Ascension, Oaths, Loom of Consequences Epilogue Composer, Tapestry of Fates, Adaptive Loop Memory + Iron Lantern Heirloom Vault, accessibility polish & World Seed sharing.

---

## Implementation Status (Current Build)

All core systems from Phases 1–8 are implemented, wired, compiled, and TypeScript-checked (`tsc --noEmit` + Vite build clean):
- **Engine, Shaders & Spatial Audio**: Fixed GLSL `smoothstep` calls, multi-point dynamic lighting, frost/hallucination/eclipse/aurora uniforms, `16m × 16m` `SpatialHashGrid`, 1.5s Mist-Wash level transitions, stereo `StereoPannerNode` audio + `navigator.vibrate()` haptics, `MistWeaverDirector` AI, and FPS cap (`30`/`60`).
- **Persistence & Difficulty**: Multi-profile `localStorage` + async `IndexedDB` mirror (`src/game/database.ts`), `WorldCausalityLog`, 3 difficulty modes (`Traveler`, `Warden's Prey`, `Eclipse Nightmare`), `Iron Lantern` permadeath + Heirloom Vault, Adaptive Loop Memory, and shareable World Seeds.
- **Horror, Climate & Strict 3-Cure Unreliable UI**: Lantern ON/OFF + 4 lenses, Dread/Stamina/Temperature/Wetness/Blade Rust/Spoilage, `WorldClimateEngine` (24-day cycle, 4 seasons, 7 celestial states, Unreliable Almanac + Divination), Ashen Choir / Drowned Keepers / Mist-Imps / Mimic Lanterns & Breathing Mimic Chests, and strict 3-cure Unreliable UI (Pure Spring, `rit_silent_clarity`, or 45s in `BRIGHT_SUN`).
- **Combat, Forge, Alchemy, Flutes & Astral Projection**: Real 3D bow/sling projectiles, melee slash + parry window, dodge-dash i-frames, soft lock-on, off-screen threat arcs, Astral Forge recipes, freeform 3-ingredient Alchemy Cauldron, 2-slot Mystic Powers, 3-slot Spell Weaver, Tier 1–4 playable Web Audio Flute synth, and strictly gated Astral Projection (`rit_severed_shadow`).
- **Living World, 5 Levels, Trials & Loom of Consequences**: `LEVELS_CATALOG` (Levels 1–5 with distinct palettes, exits, boss scaling, Waiting-Path trials + Fall-Back Penalty, and Hollowed Aftermath notices), 8 Spectral NPCs with branching dialogue/Oaths, 100 Trapped NPC catalog (`PRISONERS_CATALOG`, 20 physical cages placed across realms), 4 tameable companions, 200-ritual Grimoire + 45 Books + 4 live interactive mini-games, 15 Body Scars with Purification & Ascension rites, Thread Board SVG mystery graph, Bestiary, Stash Vault, custom Map Pins, Waystone fast-travel, and the 6-axis **Loom of Consequences** ending composer with Tapestry of Fates.

