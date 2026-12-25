# Veilhollow

Explore a misty 3D open-world survival mystery filled with ancient ruins, glowing relics, clockwork puzzles, illusory walls, and hidden lore—rebuilt as a React, TypeScript, Vite, and Three.js web application.

## Features

- **3D Open World & Atmosphere**: Custom GLSL shaders for twilight-to-dawn sky gradients, undulating aurora, twinkling stars, procedural terrain biomes, wet shorelines, animated water with Fresnel reflections, atmospheric fog, Ashen Ossuary ash desaturation, and floating firefly/ember particles.
- **Core Mystery & Puzzles**: Awaken 5 Echo Relics to unseal the Astral Sanctuary Gate, collect 10 Echo Shards, uncover 8 Lore Steles, shatter Mirror-Pool illusory walls with your Echo Pulse, unseal the Ashen Ossuary monolith, and align the 3 Clockwork Spire floor switches.
- **Threat & Survival Systems**: Evade the Hollow Warden (awakening at 4 relics) and Mirror Lake piranhas using Echo Pulse and Resonance Bells. Manage health, hunger, and hydration by hunting Lantern Stags and Mist Rabbits, fishing from Lantern Pier, foraging medicinal herbs, drinking from pure springs, and cooking at campfires.
- **Equipment & Persistence**: Discover 4 hunting/fishing tools (Flint Hunting Knife, Ironwood Fishing Rod, Birch Hunting Bow, Hunter's Snare Kit), stack 3 stone cairns, and track progress in the live minimap radar, full World Map, Field Pack, and Explorer's Codex. Progress and settings persist locally in `localStorage`.
- **Procedural Audio**: Web Audio API synthesizer generating wind ambiance, shifting twilight harmonic drones, horror heartbeat cues, and contextual sound effects.

## Controls

- **Desktop**: `WASD` / Arrow Keys to move, `Shift` to sprint, `Space` to jump (or reel in fish), drag on screen to look, `E` to interact, `F` / `Q` for Echo Pulse, `M` for World Map, `I` / `B` for Field Pack, `J` / `Tab` for Codex, `Esc` to close overlays or pause.
- **Touch**: Left virtual joystick to move, drag on viewport to look, and on-screen buttons for Interact, Pulse, Run, and Jump.

## Development

```bash
npm install
npm run dev
npm run build
npm run lint
```