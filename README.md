# Apex Horizon 3D (v7 Open World)

An ultra-realistic 3D open-world driving, boating, sailing, and aerial drone exploration game powered by **Three.js**, **PBR textures**, **HDRI lighting**, and a built-in **120 Hz Web Worker physics engine**.

## Play & Download

- **Play in Browser (GitHub Pages):** [https://rudrakshsinghlion-lgtm.github.io/Apex-Horizon/](https://rudrakshsinghlion-lgtm.github.io/Apex-Horizon/)
- **Install as App (PWA — Offline Ready):** Open the GitHub Pages link on Android Chrome, desktop Chrome/Edge, or iOS Safari, tap **GET / APP** in the top bar (or browser *Install app* / *Add to Home Screen*), and optionally download the full **Offline 3D Asset Pack (~34 MB, 125 files)** for airplane-mode play.
- **Download Android APK (v7.0):** [ApexHorizon3D-v7-OpenWorld.apk](https://github.com/rudrakshsinghlion-lgtm/Apex-Horizon/blob/main/ApexHorizon3D-v7-OpenWorld.apk) (32 MB)
  - Signed with the v5–v7 keystore (if upgrading from v4 or older, uninstall the previous app first if Android reports a signature conflict).

## Vehicles, Watercraft & Drone

Switch anytime with the **CAR / BOAT / SHIP / MODE** button (or `V`):

- **Road & Off-Road:** `APEX 458`, `LAND CRUISER`, `BAJA TRUCK`, `JEEP 4X4`, `STRADA GT`, `MODENA RS`
- **Watercraft (Emerald Alpine Lake):** `POWERBOAT`, `MOTOR YACHT`, `TALL SHIP`
- **Aerial:** `DRONE` (with Ascend / Descend altitude controls)

## Key Features

- **Expanded 3040 × 3040 m Open World:** Scenic highway loop, twin timber/stone bridges, shallow river ford, Harbor Village & driveable pier, Snowy Summit Observatory, Redwood Off-Road Rally Park, Alpine Lodge & Fuel Station, Pine Ridge Campground, and Windmill Ridge.
- **120 Hz Real Physics & Solid Collisions:** Surface-dependent grip & drag (asphalt, timber, gravel, grass, sand, rock, snow, water), body roll/pitch, drifting, solid colliders for trees/buildings/boulders/rails, and synthesized vehicle/water/collision audio.
- **Tappable Speed Limiter:** Tap the speedometer to limit max speed from `40` to `400 km/h`.
- **Realistic Environment & Assets:** Poly Haven PBR snow, cliff, grass, rock, and wood textures; 3D grass tufts, mossy boulders, dandelions, wooden crates, and campfire; 4 HDRI sky presets (`GOLDEN`, `NOON`, `SUNSET`, `NIGHT`); dynamic night lamp pool; and 3 graphics presets (`ULTRA`, `HIGH`, `MED`).
- **Offline Ready:** Runs directly in the browser or Android WebView via the bundled 120 Hz physics worker, with optional WebSocket server mode.

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Steer Left / Right | `A` / `D` or Arrow Left / Right | Bottom-left buttons |
| Accelerate / Brake & Reverse | `W` / `S` or Arrow Up / Down | `GAS` / `BRAKE` |
| Handbrake / Drift | `Space` | `DRIFT` |
| Drone Ascend / Descend | `E` / `Q` (`Shift` / `Ctrl`) | `UP ▲` / `DN ▼` |
| Camera / Sky / Vehicle / Lights | `C` / `T` / `V` / `L` | Top bar pills |
| Graphics / Audio / Map / Reset | `G` / `M` / `N` / `R` | Top bar pills / Minimap |

## Repository Layout

- [`web/`](./web) — Complete web & Android WebView game source (`index.html`, `src/`, `assets/`, `models/`, `textures/`, `hdri/`, `draco/`).
- [`.github/workflows/pages.yml`](./.github/workflows/pages.yml) — Automated GitHub Pages deployment for `web/`.

## Credits & Licenses

- **Ferrari 458 Italia** — *vicent091036* (Three.js examples), CC BY 4.0.
- **Car Concept** — Khronos glTF Sample Assets, CC BY 4.0.
- **Land Cruiser Overland, Baja Truck, Jeep 4x4, Powerboat, Motor Yacht, Drone & Campfire** — *Mint.gg*, CC0 1.0.
- **Tall Sailing Ship, Mossy Boulders, Wooden Crates, Dandelions, Snow/Cliff/Grass PBR Maps, HDRIs, Fern & Shrub** — *Poly Haven*, CC0 1.0.
- **Branching Trees** — *@dgreenheck/ez-tree* (Daniel Greenheck), MIT.
- **Engine** — Three.js (MIT), Google Draco Decoder (Apache 2.0).
