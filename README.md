# Apex Horizon 3D (v16 — 7-Realm Open World)

An ultra-realistic 3D open-world driving, boating, sailing, drone, and playable-human exploration game powered by **Three.js**, **PBR textures**, **HDRI lighting**, **Draco GLB 3D models**, and a built-in **120 Hz Web Worker physics engine**.

## Play & Download

- **Play in Browser (GitHub Pages):** [https://rudrakshsinghlion-lgtm.github.io/Apex-Horizon/](https://rudrakshsinghlion-lgtm.github.io/Apex-Horizon/)
- **Download Android APK (v16 Mix Land):** [ApexHorizon3D-v16-MixLand.apk](https://github.com/rudrakshsinghlion-lgtm/Apex-Horizon/raw/main/ApexHorizon3D-v16-MixLand.apk) (68.6 MB) — also see [Release v16](https://github.com/rudrakshsinghlion-lgtm/Apex-Horizon/releases/tag/v16)
- **Install as App (PWA — Offline Ready):** Open the GitHub Pages link on Android Chrome, desktop Chrome/Edge, or iOS Safari and tap **APP** inside the Map & Menu panel (or browser *Install app* / *Add to Home Screen*).

## 7 Connected Realms (6 Auto-Opening Grand Gates)

1. **Alpine Valley** — Scenic highway loop, twin bridges, Emerald Alpine Lake, Cloudcrest & Eastpeak Mountain Cities with straight viaducts.
2. **Horizon City (Metropolis)** — Multi-tier boulevard grid, skyscrapers, shops, Old Bazaar, Central Park Lake, Grand River bridges, lush grass footpaths, living walking NPCs & animals.
3. **Emerald Wildwood Jungle** — Dense safari forest with wildlife and the engraved stone **Rudraksh Singh** monument wall with portrait frame.
4. **Dinosaur Park** — Lush grass prehistoric reserve with T-Rex, Triceratops, Brachiosaurus, mango/banyan trees, and zombies with moving legs.
5. **Sunset Pyramid Beach (Goa) & Ocean** — Egyptian pyramids, Sphinx, obelisks, mega stunt arena, turquoise swimming ocean, beach sofas/benches with realistic sitting pose, and ocean causeway bridge.
6. **Christmas Land & North Pole Village** — Snow-covered wonderland with Winter Palaces, 180 all-sky glowing Christmas trees, moving reindeer-pulled wheeled sleigh convoys, Santas/elves/polar bears/snowmen, engraved dual snow tire tracks, Aurora Borealis, toggleable snowfall, and looping Jingle Bells BGM.
7. **Mix Land (All-Biome Mashup Realm)** — Non-sequential `4×3` grid combining shuffled sectors of **Volcanic** (molten magma craters & basalt crags), **Desert** (sandstone mesas & oasis), **Sakura** (blooming cherry-blossom groves & petal pond), **Autumn** (golden/crimson maples), **Dino**, **City**, **Beach**, **Jungle**, **Alpine**, and **Snow/Xmas** — linked by a crisp `26m` asphalt road grid.

## Key Features

- **Real 3D Top-View World Map:** Interactive satellite view up to **`24.0×`** zoom — wispy clouds and blur clear completely by `2.0×` to reveal exact real 3D ground textures, roads, bridges, buildings, snow, magma craters, lagoons, and tree groves. Tap anywhere to fast-travel.
- **Map & Menu Controls:** Toggle **Humans**, **Animals**, and **Snowfall**, switch **Vehicles / Human / Boat / Ship / Drone**, **Graphics** (`ULTRA HIGH` → `ULTRA LOW`), **Sky** (`GOLDEN`, `NOON`, `SUNSET`, `NIGHT`), **Camera**, **Lights**, and **SFX**.
- **Playable 3D Human Mode:** Virtual analog joystick, run icon, realistic rigid-body sitting pose on beach benches/sofas, and ocean swimming.
- **120 Hz Real Physics & Solid Collisions:** Surface-dependent grip & drag (asphalt, timber, gravel, grass, sand, rock, snow, shallow water) and solid colliders across all realms.

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Steer Left / Right | `A` / `D` or Arrow Left / Right | Bottom-left buttons (Joystick in Human mode) |
| Accelerate / Brake & Reverse | `W` / `S` or Arrow Up / Down | Gas / Brake icon pedals |
| Handbrake / Drift | `Space` | `DRIFT` |
| Run / Sit / Stand | `Shift` / `F` | Run icon / Sit & Stand button |
| Drone Ascend / Descend | `E` / `Q` (`Shift` / `Ctrl`) | `UP ▲` / `DN ▼` |
| Camera / Sky / Vehicle / Lights | `C` / `T` / `V` / `L` | Map & Menu panel |
| Graphics / Audio / Map / Reset | `G` / `M` / `N` / `R` | Top-right `MAP / MENU` button |

## Repository Layout

- [`web/`](./web) — Complete web & Android WebView game source (`index.html`, `src/`, `assets/`, `models/`, `textures/`, `hdri/`, `draco/`).
- [`.github/workflows/pages.yml`](./.github/workflows/pages.yml) — Automated GitHub Pages deployment for `web/`.

## Credits & Licenses

- **Ferrari 458 Italia** — *vicent091036* (Three.js examples), CC BY 4.0.
- **Car Concept** — Khronos glTF Sample Assets, CC BY 4.0.
- **Land Cruiser Overland, Baja Truck, Jeep 4x4, Powerboat, Motor Yacht, Drone & Campfire** — *Mint.gg*, CC0 1.0.
- **Tall Sailing Ship, Mossy Boulders, Wooden Crates, Dandelions, PBR Maps, HDRIs, Fern & Shrub** — *Poly Haven*, CC0 1.0.
- **Branching Trees** — *@dgreenheck/ez-tree* (Daniel Greenheck), MIT.
- **Engine** — Three.js (MIT), Google Draco Decoder (Apache 2.0).
