// Apex Horizon 3D — Offline-Ready Service Worker (scoped to ./ for GitHub Pages & localhost)
const CACHE_NAME = 'apex-horizon-v9-pwa-5';
const CORE_ASSETS = [
  "./",
  "./.nojekyll",
  "./assets/draco_decoder-C32yEggz.wasm",
  "./assets/draco_decoder-Z1_iN-Ht.wasm",
  "./assets/draco_decoder-fzg4nYZr.js",
  "./assets/draco_wasm_wrapper-DxJM36Ib.js",
  "./assets/draco_wasm_wrapper-fZCQGLGb.js",
  "./assets/styles.css",
  "./assets/vendor.js",
  "./assets/worker_bundle.js",
  "./draco/draco_decoder.js",
  "./draco/draco_decoder.wasm",
  "./draco/draco_wasm_wrapper.js",
  "./favicon.png",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-192.png",
  "./icons/icon-maskable-512.png",
  "./index.html",
  "./manifest.webmanifest",
  "./splash_bg.jpg",
  "./src/audio.js",
  "./src/customVehicles.js",
  "./src/main.js",
  "./src/netClient.js",
  "./src/outerTransitWorld.js",
  "./src/particles.js",
  "./src/physicsEngine.js",
  "./src/pwa.js",
  "./src/skySystem.js",
  "./src/textures.js",
  "./src/tunnelsAndOuterWorld.js",
  "./src/vegetation.js",
  "./src/vehicles.js",
  "./src/vehiclesData.js",
  "./src/watercraft.js",
  "./src/worldBuilder.js",
  "./src/worldData.js"
];
const OFFLINE_ASSETS = [
  "./assets/ez/Cb.png",
  "./assets/ez/Sb.png",
  "./assets/ez/Tb.png",
  "./assets/ez/_b.jpg",
  "./assets/ez/bb.jpg",
  "./assets/ez/cb.jpg",
  "./assets/ez/db.jpg",
  "./assets/ez/fb.jpg",
  "./assets/ez/gb.jpg",
  "./assets/ez/hb.jpg",
  "./assets/ez/lb.jpg",
  "./assets/ez/mb.jpg",
  "./assets/ez/ob.jpg",
  "./assets/ez/pb.jpg",
  "./assets/ez/sb.jpg",
  "./assets/ez/ub.jpg",
  "./assets/ez/vb.jpg",
  "./assets/ez/wb.png",
  "./assets/ez/xb.jpg",
  "./assets/ez/yb.jpg",
  "./hdri/alps_field.hdr",
  "./hdri/autumn_field_puresky.hdr",
  "./hdri/belfast_sunset_puresky.hdr",
  "./hdri/blaubeuren_night.hdr",
  "./models/aircraft_hangar.glb",
  "./models/airliner.glb",
  "./models/airport_terminal.glb",
  "./models/baja_truck.glb",
  "./models/campfire.glb",
  "./models/car_concept.glb",
  "./models/car_concept_lod.glb",
  "./models/control_tower.glb",
  "./models/dandelion.glb",
  "./models/drone.glb",
  "./models/dutch_ship.glb",
  "./models/express_train.glb",
  "./models/fern_02.glb",
  "./models/ferrari.glb",
  "./models/grass_clump.glb",
  "./models/jeep_4x4.glb",
  "./models/luxury_yacht.glb",
  "./models/overland_4x4.glb",
  "./models/powerboat.glb",
  "./models/private_jet.glb",
  "./models/prop_plane.glb",
  "./models/railway_tunnel.glb",
  "./models/rock_07.glb",
  "./models/rock_moss.glb",
  "./models/shrub_sorrel_01.glb",
  "./models/spruce_tree.glb",
  "./models/station_clock.glb",
  "./models/stork.glb",
  "./models/train_coach.glb",
  "./models/train_platform.glb",
  "./models/train_station.glb",
  "./models/windsock.glb",
  "./models/wooden_crate.glb",
  "./textures/aerial_sand_diff.jpg",
  "./textures/aerial_sand_nor.jpg",
  "./textures/aerial_sand_rough.jpg",
  "./textures/asphalt_04_diff.jpg",
  "./textures/asphalt_04_nor.jpg",
  "./textures/asphalt_04_rough.jpg",
  "./textures/cliff_side_diff.jpg",
  "./textures/cliff_side_nor.jpg",
  "./textures/cliff_side_rough.jpg",
  "./textures/forest_floor_diff.jpg",
  "./textures/forest_floor_nor.jpg",
  "./textures/forest_floor_rough.jpg",
  "./textures/grass_ground_diff.jpg",
  "./textures/grass_ground_nor.jpg",
  "./textures/grass_ground_rough.jpg",
  "./textures/grass_tuft_card.png",
  "./textures/gravel_ground_01_diff.jpg",
  "./textures/gravel_ground_01_nor.jpg",
  "./textures/gravel_ground_01_rough.jpg",
  "./textures/leafy_grass_diff.jpg",
  "./textures/leafy_grass_nor.jpg",
  "./textures/leafy_grass_rough.jpg",
  "./textures/oak_wood_planks_diff.jpg",
  "./textures/oak_wood_planks_nor.jpg",
  "./textures/oak_wood_planks_rough.jpg",
  "./textures/offroad_tire_diff.jpg",
  "./textures/offroad_tire_nor.jpg",
  "./textures/rock_face_03_diff.jpg",
  "./textures/rock_face_03_nor.jpg",
  "./textures/rock_face_03_rough.jpg",
  "./textures/rock_wall_04_diff.jpg",
  "./textures/rock_wall_04_nor.jpg",
  "./textures/rock_wall_04_rough.jpg",
  "./textures/sail_canvas_diff.jpg",
  "./textures/sail_canvas_nor.jpg",
  "./textures/ship_teak_diff.jpg",
  "./textures/ship_teak_nor.jpg",
  "./textures/ship_teak_rough.jpg",
  "./textures/snow_02_diff.jpg",
  "./textures/snow_02_nor.jpg",
  "./textures/snow_02_rough.jpg",
  "./textures/snow_03_diff.jpg",
  "./textures/snow_03_nor.jpg",
  "./textures/snow_03_rough.jpg",
  "./textures/snow_diff.jpg",
  "./textures/snow_nor.jpg",
  "./textures/snow_rough.jpg"
];
const ALL_ASSETS = [...CORE_ASSETS, ...OFFLINE_ASSETS];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function broadcast(msg) {
  const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const c of clients) c.postMessage(msg);
}

async function cacheFullPack() {
  const cache = await caches.open(CACHE_NAME);
  let done = 0;
  const total = ALL_ASSETS.length;
  for (let i = 0; i < total; i += 4) {
    const batch = ALL_ASSETS.slice(i, i + 4);
    await Promise.all(batch.map(async (url) => {
      try {
        const hit = await cache.match(url);
        if (!hit) {
          const res = await fetch(url, { cache: 'no-cache' });
          if (res.ok) await cache.put(url, res);
        }
      } catch (_) {
        // Ignore single transient error so remaining assets still cache cleanly
      } finally {
        done++;
      }
    }));
    await broadcast({ type: 'CACHE_PROGRESS', done, total });
  }
  await broadcast({ type: 'CACHE_DONE', done, total });
}

self.addEventListener('message', (event) => {
  const data = event.data;
  if (!data || typeof data !== 'object') return;
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (data.type === 'CACHE_ALL') {
    event.waitUntil(cacheFullPack());
  } else if (data.type === 'CHECK_CACHE') {
    event.waitUntil((async () => {
      const cache = await caches.open(CACHE_NAME);
      let cached = 0;
      for (const url of ALL_ASSETS) {
        if (await cache.match(url)) cached++;
      }
      await broadcast({ type: 'CACHE_STATUS', cached, total: ALL_ASSETS.length });
    })());
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Navigation requests: network-first so updates arrive promptly, fallback to cached app shell offline
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html').then((m) => m || caches.match('./')))
    );
    return;
  }

  // Static game assets (JS, CSS, GLB, HDR, PBR textures, Draco WASM): cache-first for blazing instant loads & offline play
  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.ok && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        }
        return res;
      });
    })
  );
});
