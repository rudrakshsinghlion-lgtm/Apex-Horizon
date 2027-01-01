// Apex Horizon 3D — Offline-Ready Service Worker (scoped to ./ for GitHub Pages & localhost)
const CACHE_NAME = 'apex-horizon-v16-mixland';
const CORE_ASSETS = [
  "./",
  "./assets/draco_decoder-C32yEggz.wasm",
  "./assets/draco_decoder-Z1_iN-Ht.wasm",
  "./assets/draco_decoder-fzg4nYZr.js",
  "./assets/draco_wasm_wrapper-DxJM36Ib.js",
  "./assets/draco_wasm_wrapper-fZCQGLGb.js",
  "./assets/jingle_bells.mp3",
  "./assets/rudraksh_photo.jpg",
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
  "./src/animals.js",
  "./src/audio.js",
  "./src/christmasLand.js",
  "./src/cityBuilder.js",
  "./src/customVehicles.js",
  "./src/dinoPark.js",
  "./src/jaaliGate.js",
  "./src/limbAnim.js",
  "./src/main.js",
  "./src/mixLand.js",
  "./src/netClient.js",
  "./src/particles.js",
  "./src/pedestrians.js",
  "./src/physicsEngine.js",
  "./src/pwa.js",
  "./src/pyramidBeach.js",
  "./src/skySystem.js",
  "./src/textures.js",
  "./src/vegetation.js",
  "./src/vehicles.js",
  "./src/vehiclesData.js",
  "./src/waterShader.js",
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
  "./models/baja_truck.glb",
  "./models/beach/ancient_egyptian_obelisk.glb",
  "./models/beach/bamboo_tiki_torch.glb",
  "./models/beach/beach_shack.glb",
  "./models/beach/cantilever_patio_umbrella.glb",
  "./models/beach/egyptian_stone_pyramid.glb",
  "./models/beach/garden_hammock_with_stand.glb",
  "./models/beach/great_sphinx_statue.glb",
  "./models/beach/lifeguard_tower.glb",
  "./models/beach/luxury_beach_resort_hotel.glb",
  "./models/beach/pyramids_of_giza.glb",
  "./models/beach/shortboard_surfboard.glb",
  "./models/beach/volleyball_net.glb",
  "./models/beach/wicker_patio_sofa.glb",
  "./models/beach/wooden_sun_lounger.glb",
  "./models/campfire.glb",
  "./models/car_concept.glb",
  "./models/car_concept_lod.glb",
  "./models/dinos/ankylosaurus.glb",
  "./models/dinos/brachiosaurus.glb",
  "./models/dinos/feathered_velociraptor.glb",
  "./models/dinos/parasaurolophus.glb",
  "./models/dinos/spinosaurus.glb",
  "./models/dinos/stegosaurus.glb",
  "./models/dinos/triceratops.glb",
  "./models/dinos/tyrannosaurus_rex.glb",
  "./models/trees/banana_plant_tree.glb",
  "./models/trees/banyan_tree.glb",
  "./models/trees/coconut_palm_tree.glb",
  "./models/trees/dead_leafless_tree.glb",
  "./models/trees/jungle_rainforest_tree.glb",
  "./models/trees/mango_tree.glb",
  "./models/zombies/realistic_zombie_man.glb",
  "./models/zombies/shambling_zombie_character.glb",
  "./models/zombies/zombie_office_worker.glb",
  "./models/zombies/zombie_woman_character.glb",
  "./models/city/arc_de_triomphe.glb",
  "./models/city/art_deco_skyscraper.glb",
  "./models/city/brick_apartment_building.glb",
  "./models/city/brick_bakery_shop.glb",
  "./models/city/bus_stop_shelter.glb",
  "./models/city/city_hall_building.glb",
  "./models/city/convenience_store_building.glb",
  "./models/city/corner_cafe_building.glb",
  "./models/city/downtown_storefront_row.glb",
  "./models/city/glass_office_building.glb",
  "./models/city/glass_skyscraper_tower.glb",
  "./models/city/hospital_building.glb",
  "./models/city/hotel_building.glb",
  "./models/city/indian_market_shop_row.glb",
  "./models/city/modern_apartment_building.glb",
  "./models/city/modern_coffee_shop.glb",
  "./models/city/modern_gas_station.glb",
  "./models/city/modern_led_street_light.glb",
  "./models/city/modern_office_skyscraper.glb",
  "./models/city/modern_shopping_mall.glb",
  "./models/city/neoclassical_bank_building.glb",
  "./models/city/realistic_city_building.glb",
  "./models/city/restaurant_building.glb",
  "./models/city/stone_garden_fountain.glb",
  "./models/city/supermarket_building.glb",
  "./models/city/three_lamp_traffic_light.glb",
  "./models/city/wooden_park_bench.glb",
  "./models/dandelion.glb",
  "./models/drone.glb",
  "./models/dutch_ship.glb",
  "./models/fern_02.glb",
  "./models/ferrari.glb",
  "./models/jeep_4x4.glb",
  "./models/luxury_yacht.glb",
  "./models/overland_4x4.glb",
  "./models/powerboat.glb",
  "./models/rock_07.glb",
  "./models/rock_moss.glb",
  "./models/shrub_sorrel_01.glb",
  "./models/stork.glb",
  "./models/wooden_crate.glb",
  "./models/xmas/christmas_elf_figure.glb",
  "./models/xmas/christmas_village_house.glb",
  "./models/xmas/christmas_wreath.glb",
  "./models/xmas/classic_snowman.glb",
  "./models/xmas/decorated_christmas_tree.glb",
  "./models/xmas/flocked_christmas_tree.glb",
  "./models/xmas/iced_gingerbread_house.glb",
  "./models/xmas/mountain_chalet.glb",
  "./models/xmas/polar_bear.glb",
  "./models/xmas/red_christmas_lantern.glb",
  "./models/xmas/red_nosed_reindeer.glb",
  "./models/xmas/reindeer.glb",
  "./models/xmas/santa_claus_figure.glb",
  "./models/xmas/santa_mailbox.glb",
  "./models/xmas/snow_block_igloo.glb",
  "./models/xmas/snow_covered_pine_tree.glb",
  "./models/xmas/snow_covered_spruce_tree.glb",
  "./models/xmas/snowman.glb",
  "./models/xmas/stack_of_wrapped_presents.glb",
  "./models/xmas/striped_candy_cane.glb",
  "./models/xmas/victorian_street_lamp.glb",
  "./models/xmas/winter_palace.glb",
  "./models/xmas/wooden_nutcracker_soldier.glb",
  "./models/xmas/wooden_santa_sleigh.glb",
  "./textures/aerial_sand_diff.jpg",
  "./textures/aerial_sand_nor.jpg",
  "./textures/aerial_sand_rough.jpg",
  "./textures/asphalt_04_diff.jpg",
  "./textures/asphalt_04_nor.jpg",
  "./textures/asphalt_04_rough.jpg",
  "./textures/city_asphalt_diff.jpg",
  "./textures/city_asphalt_nor.jpg",
  "./textures/city_asphalt_rough.jpg",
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
  "./textures/pavers_diff.jpg",
  "./textures/pavers_nor.jpg",
  "./textures/pavers_rough.jpg",
  "./textures/plaza_brick_diff.jpg",
  "./textures/plaza_brick_nor.jpg",
  "./textures/plaza_brick_rough.jpg",
  "./textures/rock_face_03_diff.jpg",
  "./textures/rock_face_03_nor.jpg",
  "./textures/rock_face_03_rough.jpg",
  "./textures/rock_wall_04_diff.jpg",
  "./textures/rock_wall_04_nor.jpg",
  "./textures/rock_wall_04_rough.jpg",
  "./textures/sail_canvas_diff.jpg",
  "./textures/sail_canvas_nor.jpg",
  "./textures/sandstone_diff.jpg",
  "./textures/sandstone_nor.jpg",
  "./textures/sandstone_rough.jpg",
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

  // App shell (HTML, CSS, JS): network-first so UI updates arrive immediately, cache fallback offline
  if (req.mode === 'navigate' || /\.(html|css|js)(\?|$)/i.test(url.pathname + url.search)) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((m) => m || (req.mode === 'navigate' ? caches.match('./index.html') : undefined)))
    );
    return;
  }

  // Heavy binary assets (GLB, HDR, PBR textures, Draco WASM): cache-first for blazing instant loads & offline play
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
