# Apex Horizon 3D (v9 Open World — Fullscreen PWA, Tunnel, Railway & Airport)

An ultra-realistic 3D open-world driving, boating, sailing, and aerial drone exploration game powered by **Three.js**, **PBR textures**, **HDRI lighting**, and a built-in **120 Hz Web Worker physics engine**.

## Play & Download

- **Play in Browser (GitHub Pages):** [https://rudrakshsinghlion-lgtm.github.io/Apex-Horizon/](https://rudrakshsinghlion-lgtm.github.io/Apex-Horizon/)
- **Install as Fullscreen App (PWA — Offline Ready):** Open the GitHub Pages link on Android Chrome, desktop Chrome/Edge, or iOS Safari, tap **GET / APP** in the top bar (or browser *Install app* / *Add to Home Screen*), and optionally download the full **Offline 3D Asset Pack (~38 MB, 143 files)** for airplane-mode play.
  - *Upgrading from an older PWA icon?* Uninstall the previous home-screen app first and re-install so Android refreshes the `"display": "fullscreen"` WebAPK manifest (covers status & navigation bars; you can also toggle **FS** or press `F`).
- **Download Android APK (v9.0):** [ApexHorizon3D-v9-OpenWorld.apk](https://github.com/rudrakshsinghlion-lgtm/Apex-Horizon/blob/main/ApexHorizon3D-v9-OpenWorld.apk)
  - Signed with the v5–v9 keystore (if upgrading from v4 or older, uninstall the previous app first if Android reports a signature conflict).

## Vehicles, Watercraft & Drone

Switch anytime with the **CAR / BOAT / SHIP / MODE** button (or `V`):

- **Road & Off-Road:** `APEX 458`, `LAND CRUISER`, `BAJA TRUCK`, `JEEP 4X4`, `STRADA GT`, `MODENA RS`
- **Watercraft (Emerald Alpine Lake):** `POWERBOAT`, `MOTOR YACHT`, `TALL SHIP`
- **Aerial:** `DRONE` (with Ascend / Descend altitude controls)

## What's New in v9

- **True Fullscreen PWA:** `"display": "fullscreen"`, `100dvh` viewport fill, automatic `requestFullscreen({ navigationUI: 'hide' })` on standalone first tap, plus a manual **FS** toggle (`F`).
- **Grand Stone Tunnel (`x = 920 → 1595`):** Carved granite portals with radial voussoirs, centered bronze keystone, gilt-engraved `"ALPS TRANSIT"` / `"VALLEY PORTAL"` plaques, vaulted stone interior ribs, upward-wound curbs, daytime-lit amber lantern sconces, and curved-wall sliding physics linking Emerald Lake Valley directly to the Outer Alps.
- **Outer Alps Railway & Alpine Central Station:** 1.6 km extruded gravel ballast, dual 3D steel rails, instanced oak sleepers, overhead catenary gantries, brick **train station**, **3-bay platform canopy**, mounted Victorian **station clock**, Far East stone **railway tunnel**, and an animated **express bullet train + 2 passenger coaches** that glides smoothly and pauses at the station.
- **Alpine International Airport & Runway `09 / 27`:** Paved apron & taxiway, `820 × 42 m` marked runway with glowing edge/threshold lights (great for `400 km/h` runs!), glass **airport terminal**, **ATC control tower** with blinking beacon, twin **aircraft hangars**, fluttering **windsock**, parked **airliner / private jet / prop plane**, and a second **airliner taking off, banking over the snow-capped Alps, and landing**.
- **Sharper Realism, Far-Visible Trees & 3D Grass:** Direct MSAA rendering (bloom blur removed), crisp blue Noon sky gradient, `alphaTest = 0.24` + `anisotropy = 8` + distance alpha coverage boost so trees stay lush far away, true PBR normal-map relief for sculpted meadow ground, curved 3D olive-emerald grass tufts, and instanced real CC0 `spruce_tree.glb` and `grass_clump.glb` hero models.

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Steer Left / Right | `A` / `D` or Arrow Left / Right | Bottom-left buttons |
| Accelerate / Brake & Reverse | `W` / `S` or Arrow Up / Down | `GAS` / `BRAKE` |
| Handbrake / Drift | `Space` | `DRIFT` |
| Drone Ascend / Descend | `E` / `Q` (`Shift` / `Ctrl`) | `UP ▲` / `DN ▼` |
| Camera / Sky / Vehicle / Lights | `C` / `T` / `V` / `L` | Top bar pills |
| Graphics / Audio / Map / Fullscreen / Reset | `G` / `M` / `N` / `F` / `R` | Top bar pills / Minimap |

## Repository Layout

- [`web/`](./web) — Complete web, PWA & Android WebView game source (`index.html`, `manifest.webmanifest`, `sw.js`, `src/`, `assets/`, `models/`, `textures/`, `hdri/`, `draco/`).
- [`.github/workflows/pages.yml`](./.github/workflows/pages.yml) — Automated GitHub Pages deployment for `web/`.

## Credits & Licenses

- **Ferrari 458 Italia** — *vicent091036* (Three.js examples), CC BY 4.0.
- **Car Concept** — Khronos glTF Sample Assets, CC BY 4.0.
- **Land Cruiser Overland, Baja Truck, Jeep 4x4, Powerboat, Motor Yacht, Drone, Campfire, Express Train, Coaches, Train Station, Platform, Clock, Railway Tunnel, Airport Terminal, Control Tower, Hangar, Airliner, Private Jet, Prop Plane, Windsock, Spruce Tree & Grass Clump** — *Mint.gg*, CC0 1.0.
- **Tall Sailing Ship, Mossy Boulders, Wooden Crates, Dandelions, Snow/Cliff/Grass PBR Maps, HDRIs, Fern & Shrub** — *Poly Haven*, CC0 1.0.
- **Branching Trees** — *@dgreenheck/ez-tree* (Daniel Greenheck), MIT.
- **Engine** — Three.js (MIT), Google Draco Decoder (Apache 2.0), Fullscreen PWA.
