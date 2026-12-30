import { THREE } from '../assets/vendor.js';

// Helper: smooth extruded beveled rounded box from a 2D Shape (no RoundedBoxGeometry needed in vendor.js)
function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const hw = w * 0.5, hh = h * 0.5;
  const cr = Math.min(r, hw * 0.9, hh * 0.9);
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

// Helper: crescent flared wheel-arch geometry in YZ plane (extruded along X)
function buildArchFlareGeo(innerR, outerR, thickness, startA = -0.18, endA = Math.PI + 0.18, segs = 14) {
  const s = new THREE.Shape();
  for (let i = 0; i <= segs; i++) {
    const a = startA + (i / segs) * (endA - startA);
    const x = Math.cos(a) * outerR;
    const y = Math.sin(a) * outerR;
    if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i--) {
    const a = startA + (i / segs) * (endA - startA);
    s.lineTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  // Rotate so crescent spans Z (fore-aft) and Y (up), extruding outward along X
  g.rotateY(Math.PI * 0.5);
  return g;
}

// Helper: sculpted off-road beadlock wheel with sidewall lugs, recessed barrel, rotor, caliper & spokes
function createOffroadWheel({ radius, width, tireMat, alloyMat, barrelMat, caliperMat, lugMat }) {
  const spin = new THREE.Group();
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 24);
  tireGeo.rotateZ(Math.PI * 0.5);
  const tire = new THREE.Mesh(tireGeo, tireMat);
  tire.castShadow = true;
  tire.receiveShadow = true;
  spin.add(tire);

  // Sidewall shoulder tread blocks (14 sculpted lugs around both edges so tire looks ultra-beefy!)
  const lugGeo = new THREE.BoxGeometry(width + 0.022, 0.068, 0.088);
  const lugCount = 14;
  for (let i = 0; i < lugCount; i++) {
    const a = (i / lugCount) * Math.PI * 2;
    const lug = new THREE.Mesh(lugGeo, tireMat);
    lug.position.set(0, Math.sin(a) * (radius - 0.018), Math.cos(a) * (radius - 0.018));
    lug.rotation.x = -a;
    spin.add(lug);
  }

  // Sidewall bulge rings (smooth rounded rubber shoulders)
  const bulgeGeo = new THREE.CylinderGeometry(radius * 0.90, radius * 0.90, width + 0.028, 22);
  bulgeGeo.rotateZ(Math.PI * 0.5);
  spin.add(new THREE.Mesh(bulgeGeo, tireMat));

  // Outer beadlock alloy rim ring + dark recessed inner barrel
  const rimR = radius * 0.57;
  const barrelGeo = new THREE.CylinderGeometry(rimR * 0.96, rimR * 0.96, width + 0.032, 18);
  barrelGeo.rotateZ(Math.PI * 0.5);
  spin.add(new THREE.Mesh(barrelGeo, barrelMat));

  // Thick machined outer beadlock face ring
  const ringShape = new THREE.Shape();
  ringShape.absarc(0, 0, rimR, 0, Math.PI * 2, false);
  const hole = new THREE.Shape();
  hole.absarc(0, 0, rimR * 0.78, 0, Math.PI * 2, true);
  ringShape.holes.push(hole);
  const ringGeo = new THREE.ExtrudeGeometry(ringShape, { depth: 0.045, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1, curveSegments: 18 });
  ringGeo.rotateY(Math.PI * 0.5);
  for (const s of [-1, 1]) {
    const rMesh = new THREE.Mesh(ringGeo, alloyMat);
    rMesh.position.x = s * (width * 0.5 - 0.012) - (s > 0 ? 0.0 : 0.045);
    spin.add(rMesh);
  }

  // 8 tiny beadlock perimeter bolts on both faces
  const boltGeo = new THREE.CylinderGeometry(0.014, 0.014, width + 0.068, 6);
  boltGeo.rotateZ(Math.PI * 0.5);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const b = new THREE.Mesh(boltGeo, lugMat);
    b.position.set(0, Math.sin(a) * (rimR * 0.89), Math.cos(a) * (rimR * 0.89));
    spin.add(b);
  }

  // 6 sculpted twin-spoke alloy bars + anodized hub cap + lug nuts
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.BoxGeometry(width + 0.046, rimR * 0.82, 0.048), alloyMat);
    sp.position.set(0, Math.sin(a) * rimR * 0.39, Math.cos(a) * rimR * 0.39);
    sp.rotation.x = -a;
    spin.add(sp);
  }
  const hubGeo = new THREE.CylinderGeometry(rimR * 0.28, rimR * 0.28, width + 0.064, 12);
  hubGeo.rotateZ(Math.PI * 0.5);
  spin.add(new THREE.Mesh(hubGeo, barrelMat));
  const capGeo = new THREE.CylinderGeometry(rimR * 0.16, rimR * 0.16, width + 0.076, 10);
  capGeo.rotateZ(Math.PI * 0.5);
  spin.add(new THREE.Mesh(capGeo, caliperMat));

  return spin;
}

// Helper: tubular bar between two 3D points (using CylinderGeometry — no TubeGeometry needed)
function barBetween(p1, p2, r, mat, segs = 8) {
  const v1 = new THREE.Vector3(...p1);
  const v2 = new THREE.Vector3(...p2);
  const dir = v2.clone().sub(v1);
  const len = dir.length();
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, segs), mat);
  mesh.position.copy(v1).addScaledVector(dir, 0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  return mesh;
}

export function buildUltraOffroader(spec, ctx) {
  const {
    isPlayer,
    sharedOffroadTireMat,
    sharedBlackCladMat,
    sharedSteelMat,
    sharedChromeMat,
    sharedGlassMat,
    sharedJerryMat,
    sharedPlateMat,
    makeContactShadow,
    makeHeadlightSpots,
  } = ctx;

  const isRaptor = spec.variant === 'raptor';
  const root = new THREE.Group();
  const chassis = new THREE.Group();
  root.add(chassis);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: spec.paintHex ?? spec.hex ?? 0x1b4d38,
    metalness: spec.paintMetalness ?? spec.metal ?? 0.56,
    roughness: spec.paintRoughness ?? spec.rough ?? 0.22,
    clearcoat: 0.94,
    clearcoatRoughness: 0.09,
    envMapIntensity: 1.4,
  });
  const roofMat = new THREE.MeshPhysicalMaterial({
    color: spec.roofHex ?? spec.roof ?? (isRaptor ? 0x1e2228 : 0xedeae0),
    metalness: isRaptor ? 0.35 : 0.14,
    roughness: isRaptor ? 0.42 : 0.28,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.25,
  });
  const cladMat = new THREE.MeshStandardMaterial({
    color: spec.paint2Hex ?? spec.hex2 ?? 0x191d22,
    roughness: 0.72,
    metalness: 0.16,
  });
  const alloyMat = new THREE.MeshStandardMaterial({
    color: spec.rimHex ?? spec.rim ?? 0xc4ccd6,
    metalness: 0.88,
    roughness: 0.22,
    envMapIntensity: 1.35,
  });
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, metalness: 0.65, roughness: 0.38 });
  const caliperMat = new THREE.MeshStandardMaterial({ color: spec.caliperHex ?? spec.cal ?? 0xf59e0b, metalness: 0.5, roughness: 0.28 });
  const skidMat = new THREE.MeshStandardMaterial({ color: 0xbac2cc, metalness: 0.82, roughness: 0.34 });
  const interiorMat = new THREE.MeshStandardMaterial({ color: 0x26211e, roughness: 0.88 });
  const tanBoardMat = new THREE.MeshStandardMaterial({ color: 0xe67e22, roughness: 0.62 });
  const tentMat = new THREE.MeshStandardMaterial({ color: 0x2f3530, roughness: 0.78 });
  const springMat = new THREE.MeshStandardMaterial({ color: isRaptor ? 0xdc2626 : 0xf59e0b, metalness: 0.55, roughness: 0.35 });
  const rotorMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, metalness: 0.9, roughness: 0.32 });

  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe2f0ff, emissiveIntensity: 0.75, roughness: 0.08 });
  const drlMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: isRaptor ? 0xfbbf24 : 0xfff8e6, emissiveIntensity: 1.4, roughness: 0.1 });
  const amberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.1, roughness: 0.2 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xdc1e2a, emissive: 0xb90420, emissiveIntensity: 0.65, roughness: 0.18 });
  const lightbarMat = new THREE.MeshStandardMaterial({ color: 0xf8fbff, emissive: 0xe0f2fe, emissiveIntensity: 0.45, roughness: 0.1 });
  const darkWellMat = new THREE.MeshStandardMaterial({ color: 0x090b0e, roughness: 0.95, side: THREE.DoubleSide });

  const wRadius = spec.wheelRadius || (isRaptor ? 0.48 : 0.46);
  const wWidth = isRaptor ? 0.38 : 0.35;
  const frontZ = isRaptor ? 1.56 : 1.49;
  const rearZ = isRaptor ? -1.52 : -1.49;
  const trackHalf = isRaptor ? 1.00 : 0.96;

  // === 1. HEAVY LADDER FRAME CHASSIS, SKID PLATES, AXLES & DIFFERENTIALS ===
  for (const s of [-0.52, 0.52]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 4.42), sharedBlackCladMat);
    rail.position.set(s, 0.58, 0.0);
    rail.castShadow = true;
    chassis.add(rail);
  }
  const underPan = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 3.6), darkWellMat);
  underPan.position.set(0, 0.68, 0.0);
  chassis.add(underPan);

  // Angled brushed aluminum front & rear skid plates
  const frontSkid = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.09, 0.92), skidMat);
  frontSkid.position.set(0, 0.57, 2.02); frontSkid.rotation.x = -0.34; frontSkid.castShadow = true;
  const rearSkid = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 0.55), skidMat);
  rearSkid.position.set(0, 0.58, -2.02); rearSkid.rotation.x = 0.28;
  chassis.add(frontSkid, rearSkid);

  // Solid axle housings + center diff pumpkins + coilover shock struts!
  for (const wz of [frontZ, rearZ]) {
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, trackHalf * 1.9, 10), sharedBlackCladMat);
    axle.rotation.z = Math.PI * 0.5; axle.position.set(0, wRadius, wz);
    const diff = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), sharedBlackCladMat);
    diff.position.set(wz > 0 ? 0.18 : -0.1, wRadius, wz);
    chassis.add(axle, diff);
    for (const side of [-1, 1]) {
      // Coilover shock tube + bright spring coil!
      chassis.add(barBetween([side * 0.68, wRadius + 0.04, wz], [side * 0.64, 1.02, wz], 0.036, sharedChromeMat));
      const spring = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.34, 8), springMat);
      spring.position.set(side * 0.66, wRadius + 0.31, wz);
      chassis.add(spring);
    }
  }

  // === 2. SCULPTED BEVELED LOWER BODY TUB (ExtrudeGeometry side silhouette with true wheel-arch cutouts!) ===
  const bodyW = isRaptor ? 1.88 : 1.82;
  const bodyProf = new THREE.Shape();
  const zBack = isRaptor ? -2.38 : -2.24;
  const zFront = 2.24;
  const archR = wRadius + 0.16;

  bodyProf.moveTo(zBack, 0.72);
  // Rear lower arch cutout
  bodyProf.lineTo(rearZ - archR, 0.72);
  bodyProf.absarc(rearZ, wRadius + 0.04, archR, Math.PI * 0.94, Math.PI * 0.06, true);
  // Sill rocker between wheels
  bodyProf.lineTo(frontZ - archR, 0.66);
  // Front arch cutout
  bodyProf.absarc(frontZ, wRadius + 0.04, archR, Math.PI * 0.94, Math.PI * 0.06, true);
  // Front chin bevel up to hood
  bodyProf.lineTo(zFront - 0.08, 0.76);
  bodyProf.quadraticCurveTo(zFront + 0.05, 1.02, zFront - 0.04, 1.38);
  // Slight sculpted hood crown tapering gently up to windshield cowl
  bodyProf.quadraticCurveTo(1.55, 1.50, 0.88, 1.52);
  // Beltline sweeping smoothly back to tailgate
  bodyProf.lineTo(zBack + 0.08, isRaptor ? 1.48 : 1.54);
  bodyProf.quadraticCurveTo(zBack - 0.03, 1.44, zBack, 1.24);
  bodyProf.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(bodyProf, {
    depth: bodyW,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.05,
    bevelSegments: 3,
    curveSegments: 14,
  });
  // Shape was drawn in (x=Z, y=Y), extrude along Z → map X→+Z, Y→+Y, Z→-X
  bodyGeo.translate(0, 0, -bodyW * 0.5);
  bodyGeo.rotateY(-Math.PI * 0.5);
  const bodyMesh = new THREE.Mesh(bodyGeo, paintMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  chassis.add(bodyMesh);

  // Dark wheel-well inner liners (openEnded=true, arching strictly UP into fenders!)
  for (const side of [-1, 1]) {
    for (const wz of [frontZ, rearZ]) {
      const liner = new THREE.Mesh(new THREE.CylinderGeometry(archR - 0.02, archR - 0.02, 0.48, 16, 1, true, 0, Math.PI), darkWellMat);
      liner.rotation.set(0, 0, Math.PI * 0.5);
      liner.position.set(side * (bodyW * 0.5 - 0.22), wRadius + 0.04, wz);
      chassis.add(liner);
    }
  }

  // Armored lower door rocker cladding strips + subtle side body crease trim
  for (const side of [-1, 1]) {
    const rocker = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 1.72), cladMat);
    rocker.position.set(side * (bodyW * 0.5 + 0.06), 0.78, 0.0);
    chassis.add(rocker);
    // Crisp door handle bars
    for (const hz of [0.22, -0.78]) {
      if (isRaptor && hz < -0.5) {
        // Crew cab shorter spacing on Raptor
        const dh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.16), cladMat);
        dh.position.set(side * (bodyW * 0.5 + 0.085), 1.32, -0.60);
        chassis.add(dh);
        continue;
      }
      const dh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.16), cladMat);
      dh.position.set(side * (bodyW * 0.5 + 0.085), 1.32, hz);
      chassis.add(dh);
    }
    // Front fender side air-intake vent badge!
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.26), cladMat);
    vent.position.set(side * (bodyW * 0.5 + 0.08), 1.24, 0.98);
    const ventAccent = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.04, 0.22), caliperMat);
    ventAccent.position.set(side * (bodyW * 0.5 + 0.082), 1.28, 0.98);
    chassis.add(vent, ventAccent);
  }

  // === 3. SCULPTED CRESCENT FLARED FENDER ARCHES (4×!) ===
  const flareGeo = buildArchFlareGeo(archR - 0.03, archR + (isRaptor ? 0.14 : 0.10), isRaptor ? 0.20 : 0.15);
  for (const side of [-1, 1]) {
    for (const wz of [frontZ, rearZ]) {
      const flare = new THREE.Mesh(flareGeo, cladMat);
      flare.position.set(side > 0 ? bodyW * 0.5 + 0.01 : -(bodyW * 0.5 + 0.01 + (isRaptor ? 0.20 : 0.15)), wRadius + 0.04, wz);
      flare.castShadow = true;
      chassis.add(flare);
    }
    // Heavy tubular rock sliders / side steps with tread pads
    chassis.add(barBetween([side * 1.04, 0.62, -0.82], [side * 1.04, 0.62, 0.82], 0.045, sharedBlackCladMat));
    const stepDeck = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 1.56), cladMat);
    stepDeck.position.set(side * 1.01, 0.64, 0.0);
    chassis.add(stepDeck);
  }

  // === 4. SCULPTED HOOD POWER DOME & VENTED SCOOP ===
  const hoodShape = roundedRectShape(1.58, 1.32, 0.22);
  const hoodGeo = new THREE.ExtrudeGeometry(hoodShape, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.05, bevelSegments: 2 });
  hoodGeo.rotateX(Math.PI * 0.5);
  const hoodMesh = new THREE.Mesh(hoodGeo, isRaptor ? cladMat : paintMat);
  hoodMesh.position.set(0, 1.54, 1.50);
  hoodMesh.rotation.x = 0.035;
  hoodMesh.castShadow = true;
  chassis.add(hoodMesh);
  if (isRaptor) {
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.09, 0.58), cladMat);
    scoop.position.set(0, 1.59, 1.44);
    const scoopGrill = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.05, 0.04), darkWellMat);
    scoopGrill.position.set(0, 1.60, 1.73);
    chassis.add(scoop, scoopGrill);
  } else {
    // Classic Defender chequer-plate hood shoulder pads
    for (const s of [-0.74, 0.74]) {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 1.12), cladMat);
      pad.position.set(s, 1.525, 1.46);
      chassis.add(pad);
    }
  }

  // === 5. DETAILED INTERIOR (visible cleanly through tinted glass!) ===
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.28, 0.42), interiorMat);
  dash.position.set(0, 1.58, 0.56);
  const swRing = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 12), sharedBlackCladMat);
  swRing.rotation.x = Math.PI * 0.36; swRing.position.set(0.38, 1.66, 0.32);
  chassis.add(dash, swRing);
  for (const sx of [-0.42, 0.42]) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.18), interiorMat);
    seat.position.set(sx, 1.64, 0.06); seat.rotation.x = -0.14;
    const headRest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.12), interiorMat);
    headRest.position.set(sx, 1.98, 0.01);
    chassis.add(seat, headRest);
  }

  // === 6. REAL MULTI-PILLAR GREENHOUSE, WINDSHIELD & CONTRAST ROOF ===
  const cabBackZ = isRaptor ? -0.92 : -2.14;
  const cabLen = 0.88 - cabBackZ;
  const cabMidZ = (0.88 + cabBackZ) * 0.5;
  const roofY = 2.24;

  // Sloped raked tinted windshield + painted A-pillars
  const ws = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.72, 0.05), sharedGlassMat);
  ws.position.set(0, 1.88, 0.73);
  ws.rotation.x = -0.34;
  chassis.add(ws);
  for (const s of [-1, 1]) {
    chassis.add(barBetween([s * 0.86, 1.50, 0.86], [s * 0.80, roofY - 0.04, 0.54], 0.052, paintMat));
    // B-pillars
    chassis.add(barBetween([s * 0.86, 1.50, -0.06], [s * 0.80, roofY - 0.04, -0.06], 0.048, cladMat));
    // Rear C/D pillars
    chassis.add(barBetween([s * 0.86, 1.50, cabBackZ + 0.04], [s * 0.80, roofY - 0.04, cabBackZ + 0.08], 0.065, paintMat));
    if (!isRaptor) {
      chassis.add(barBetween([s * 0.86, 1.50, -1.08], [s * 0.80, roofY - 0.04, -1.08], 0.052, paintMat));
    }
    // Tinted side windows tucked cleanly between pillars
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.62, cabLen - 0.36), sharedGlassMat);
    sideGlass.position.set(s * 0.815, 1.88, cabMidZ - 0.08);
    sideGlass.rotation.z = s * 0.08;
    chassis.add(sideGlass);
  }
  // Rear cabin glass window
  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.58, 0.05), sharedGlassMat);
  rearGlass.position.set(0, 1.88, cabBackZ + 0.07);
  chassis.add(rearGlass);

  // Beveled sculpted roof cap (Ivory on Defender, Obsidian on Raptor!)
  const rShape = roundedRectShape(1.64, cabLen - 0.24, 0.16);
  const roofGeo = new THREE.ExtrudeGeometry(rShape, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
  roofGeo.rotateX(Math.PI * 0.5);
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.position.set(0, roofY + 0.02, cabMidZ - 0.14);
  roofMesh.castShadow = true;
  chassis.add(roofMesh);

  // Wing mirrors on crisp tubular stalks
  for (const s of [-1, 1]) {
    chassis.add(barBetween([s * 0.88, 1.56, 0.56], [s * 1.04, 1.60, 0.54], 0.025, cladMat));
    const mirCap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.13), cladMat);
    mirCap.position.set(s * 1.09, 1.62, 0.53); mirCap.castShadow = true;
    chassis.add(mirCap);
  }

  // === 7. VARIANT-SPECIFIC OVERLAND / DESERT-RUNNER EQUIPMENT ===
  if (!isRaptor) {
    // --- DEFENDER 110 OVERLAND: Safari Snorkel, Full Rack, Rooftop Tent, Jerrycans, Traction Boards, Awning & Ladder ---
    chassis.add(barBetween([0.94, 1.44, 0.94], [0.89, roofY + 0.08, 0.52], 0.048, cladMat));
    const snkHead = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.10, 0.16), cladMat);
    snkHead.position.set(0.89, roofY + 0.13, 0.55);
    chassis.add(snkHead);

    // Tubular safari roof rack
    for (const s of [-0.74, 0.74]) {
      chassis.add(barBetween([s, roofY + 0.14, 0.40], [s, roofY + 0.14, -1.92], 0.028, sharedBlackCladMat));
      chassis.add(barBetween([s, roofY + 0.04, 0.36], [s, roofY + 0.14, 0.36], 0.024, sharedBlackCladMat));
      chassis.add(barBetween([s, roofY + 0.04, -0.78], [s, roofY + 0.14, -0.78], 0.024, sharedBlackCladMat));
      chassis.add(barBetween([s, roofY + 0.04, -1.86], [s, roofY + 0.14, -1.86], 0.024, sharedBlackCladMat));
    }
    for (const rz of [0.36, -0.35, -1.10, -1.88]) {
      chassis.add(barBetween([-0.74, roofY + 0.14, rz], [0.74, roofY + 0.14, rz], 0.024, sharedBlackCladMat));
    }

    // Sleek hard-shell rooftop expedition tent
    const tentGeo = new THREE.ExtrudeGeometry(roundedRectShape(1.24, 1.48, 0.12), { depth: 0.22, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 });
    tentGeo.rotateX(Math.PI * 0.5);
    const tent = new THREE.Mesh(tentGeo, tentMat);
    tent.position.set(-0.08, roofY + 0.39, -1.04); tent.castShadow = true;
    chassis.add(tent);

    // Twin orange recovery traction boards strapped flat beside tent!
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.96), tanBoardMat);
    board.position.set(0.60, roofY + 0.20, -1.18);
    chassis.add(board);

    // Side roll-out awning cylinder along driver's side
    const awning = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 1.98, 10), tentMat);
    awning.rotation.x = Math.PI * 0.5; awning.position.set(-0.84, roofY + 0.12, -0.82);
    chassis.add(awning);

    // Rear tailgate ladder (left side) + twin red jerrycans on rack front
    chassis.add(barBetween([-0.56, 1.02, -2.26], [-0.56, roofY + 0.08, -2.14], 0.020, sharedBlackCladMat));
    chassis.add(barBetween([-0.32, 1.02, -2.26], [-0.32, roofY + 0.08, -2.14], 0.020, sharedBlackCladMat));
    for (let k = 0; k < 5; k++) {
      const ly = 1.18 + k * 0.24;
      const lz = -2.24 + k * 0.022;
      chassis.add(barBetween([-0.56, ly, lz], [-0.32, ly, lz], 0.015, sharedChromeMat));
    }
    for (const jx of [0.36, 0.56]) {
      const jc = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.30, 0.26), sharedJerryMat);
      jc.position.set(jx, roofY + 0.31, -0.02); jc.castShadow = true;
      chassis.add(jc);
    }
  } else {
    // --- NOMAD 4X4 RAPTOR: Open Pickup Bed, Tubular Roll Cage, Baja Angled Spare & Twin Exhausts ---
    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 1.38), cladMat);
    bedFloor.position.set(0, 1.06, -1.66);
    chassis.add(bedFloor);

    // Heavy matte-black tubular sport roll bar / chase rack over pickup bed!
    for (const s of [-0.74, 0.74]) {
      chassis.add(barBetween([s, 1.48, -0.96], [s * 0.90, roofY - 0.04, -1.04], 0.042, sharedBlackCladMat));
      chassis.add(barBetween([s * 0.90, roofY - 0.04, -1.04], [s * 0.92, 1.48, -2.12], 0.042, sharedBlackCladMat));
    }
    chassis.add(barBetween([-0.68, roofY - 0.04, -1.04], [0.68, roofY - 0.04, -1.04], 0.042, sharedBlackCladMat));
    // Amber desert chase pods on crossbar
    for (const px of [-0.42, 0, 0.42]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.07, 10), amberMat);
      pod.rotation.x = Math.PI * 0.5; pod.position.set(px, roofY + 0.05, -1.08);
      chassis.add(pod);
    }
    // Red jerrycans strapped in bed
    for (const jx of [-0.56, -0.36]) {
      const jc = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.30, 0.24), sharedJerryMat);
      jc.position.set(jx, 1.24, -1.96); chassis.add(jc);
    }
    // Twin stainless side-exit rear exhaust tips
    for (const ex of [-0.56, 0.56]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.065, 0.34, 10), sharedChromeMat);
      pipe.rotation.x = Math.PI * 0.5; pipe.position.set(ex, 0.68, -2.38);
      chassis.add(pipe);
    }
  }

  // Curved front roof LED light bar
  const lbHousing = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.095, 0.11), sharedBlackCladMat);
  lbHousing.position.set(0, roofY + 0.09, 0.50);
  const lbLens = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.068, 0.04), lightbarMat);
  lbLens.position.set(0, roofY + 0.09, 0.56);
  chassis.add(lbHousing, lbLens);

  // === 8. AGGRESSIVE FRONT BULL-BAR, WINCH, GRILLE & LED HALO HEADLIGHTS ===
  const fBumperGeo = new THREE.ExtrudeGeometry(roundedRectShape(2.04, 0.28, 0.08), { depth: 0.26, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
  const fBumper = new THREE.Mesh(fBumperGeo, sharedSteelMat);
  fBumper.position.set(0, 0.78, 2.16); fBumper.castShadow = true;
  chassis.add(fBumper);

  // Tubular A-frame bull bar hoop
  chassis.add(barBetween([-0.58, 0.90, 2.38], [-0.46, 1.32, 2.34], 0.035, sharedBlackCladMat));
  chassis.add(barBetween([0.58, 0.90, 2.38], [0.46, 1.32, 2.34], 0.035, sharedBlackCladMat));
  chassis.add(barBetween([-0.46, 1.32, 2.34], [0.46, 1.32, 2.34], 0.035, sharedBlackCladMat));
  // Exposed winch drum + recovery D-ring shackles
  const winch = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.34, 12), sharedChromeMat);
  winch.rotation.z = Math.PI * 0.5; winch.position.set(0, 0.86, 2.40);
  chassis.add(winch);
  for (const s of [-0.62, 0.62]) {
    const shackle = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.13, 0.12), caliperMat);
    shackle.position.set(s, 0.73, 2.46);
    chassis.add(shackle);
    // Amber bumper fog lights
    const fog = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 10), drlMat);
    fog.rotation.x = Math.PI * 0.5; fog.position.set(s * 1.24, 0.80, 2.44);
    chassis.add(fog);
  }

  // Slatted black radiator grille + LED projector halo headlights
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.36, 0.06), darkWellMat);
  grille.position.set(0, 1.24, 2.24);
  chassis.add(grille);
  for (let g = 0; g < 3; g++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.10, 0.036, 0.07), cladMat);
    slat.position.set(0, 1.14 + g * 0.10, 2.26);
    chassis.add(slat);
  }
  for (const s of [-1, 1]) {
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.08), darkWellMat);
    bezel.position.set(s * 0.74, 1.24, 2.22);
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.07, 14), headMat);
    hl.rotation.x = Math.PI * 0.5; hl.position.set(s * 0.74, 1.24, 2.26);
    const drl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.038, 0.04), drlMat);
    drl.position.set(s * 0.74, 1.12, 2.28);
    const corner = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.08), amberMat);
    corner.position.set(s * 0.90, 1.22, 2.21);
    chassis.add(bezel, hl, drl, corner);
  }

  // === 9. REAR STEEL BUMPER, 3D LED TAILLIGHTS, MUD FLAPS & LICENSE PLATE ===
  const rBumperGeo = new THREE.ExtrudeGeometry(roundedRectShape(2.02, 0.24, 0.07), { depth: 0.22, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 2 });
  const rBumper = new THREE.Mesh(rBumperGeo, sharedSteelMat);
  rBumper.position.set(0, 0.78, zBack - 0.18); rBumper.castShadow = true;
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.14), sharedPlateMat);
  plate.rotation.y = Math.PI; plate.position.set(0, 0.80, zBack - 0.215);
  const thirdBrake = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.045, 0.06), tailMat);
  thirdBrake.position.set(0, isRaptor ? 2.22 : 2.18, isRaptor ? cabBackZ - 0.01 : zBack - 0.05);
  chassis.add(rBumper, plate, thirdBrake);

  for (const s of [-1, 1]) {
    // Smoked 3D LED vertical taillight housing
    const tBezel = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.44, 0.09), darkWellMat);
    tBezel.position.set(s * 0.83, 1.26, zBack - 0.02);
    const tl1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, 0.10), tailMat);
    tl1.position.set(s * 0.83, 1.36, zBack - 0.035);
    const tl2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.15, 0.10), tailMat);
    tl2.position.set(s * 0.83, 1.15, zBack - 0.035);
    // Rear rubber mud flap behind rear tire!
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.03), sharedBlackCladMat);
    flap.position.set(s * trackHalf, 0.48, rearZ - wRadius - 0.08);
    chassis.add(tBezel, tl1, tl2, flap);
  }

  // Tailgate/bed-mounted full-size beadlock spare wheel!
  const spare = createOffroadWheel({
    radius: wRadius * 0.96,
    width: wWidth * 0.88,
    tireMat: sharedOffroadTireMat,
    alloyMat,
    barrelMat,
    caliperMat,
    lugMat: sharedChromeMat,
  });
  if (!isRaptor) {
    spare.rotation.y = Math.PI * 0.5;
    spare.position.set(0.12, 1.44, zBack - 0.24);
  } else {
    spare.rotation.y = Math.PI * 0.5;
    spare.rotation.x = -0.35;
    spare.position.set(0.22, 1.46, -1.56);
  }
  chassis.add(spare);

  // === 10. 4 CHUNKY BEADLOCK WHEELS WITH BRAKE ROTORS & CALIPERS ===
  const wheels = [];
  const wheelMounts = [
    { x: trackHalf, z: frontZ, front: true },
    { x: -trackHalf, z: frontZ, front: true },
    { x: trackHalf, z: rearZ, front: false },
    { x: -trackHalf, z: rearZ, front: false },
  ];
  const rotorGeo = new THREE.CylinderGeometry(wRadius * 0.48, wRadius * 0.48, 0.04, 16);
  rotorGeo.rotateZ(Math.PI * 0.5);
  for (const wm of wheelMounts) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wm.x, wRadius, wm.z);
    // Static brake caliper & rotor tucked inside the wheel barrel
    const rotor = new THREE.Mesh(rotorGeo, rotorMat);
    rotor.position.x = -Math.sign(wm.x) * 0.05;
    const cal = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.19, 0.14), caliperMat);
    cal.position.set(-Math.sign(wm.x) * 0.04, 0.05, wm.front ? -wRadius * 0.34 : wRadius * 0.34);
    steerPivot.add(rotor, cal);

    const spinGroup = createOffroadWheel({
      radius: wRadius,
      width: wWidth,
      tireMat: sharedOffroadTireMat,
      alloyMat,
      barrelMat,
      caliperMat,
      lugMat: sharedChromeMat,
    });
    steerPivot.add(spinGroup);
    root.add(steerPivot);
    wheels.push({ steerPivot, spinGroup, front: wm.front });
  }

  root.add(makeContactShadow(spec.width || 2.15, spec.length || 4.95));

  const spots = isPlayer ? makeHeadlightSpots(chassis, 0.74, 2.34, 1.24, 105) : [];
  let shadowActive = true;
  return {
    root,
    chassis,
    spec,
    halfWidth: (spec.width || 2.1) * 0.5,
    halfLength: (spec.length || 4.86) * 0.5,
    setShadowActive(flag) {
      if (shadowActive === flag) return;
      shadowActive = flag;
      root.traverse((o) => { if (o.isMesh && o !== root.children[root.children.length - 1]) o.castShadow = flag; });
    },
    setBrakeLights(on) {
      tailMat.emissiveIntensity = on ? 3.4 : 0.65;
    },
    setHeadlights(on) {
      headMat.emissiveIntensity = on ? 3.4 : 0.55;
      lightbarMat.emissiveIntensity = on ? 3.8 : 0.35;
      for (const s of spots) s.sp.intensity = on ? s.base : 0;
    },
    applyVisualState(wheelSpin, steerAngle, bodyRoll, bodyPitch) {
      chassis.rotation.z = bodyRoll || 0;
      chassis.rotation.x = bodyPitch || 0;
      for (const w of wheels) {
        w.steerPivot.rotation.y = w.front ? (steerAngle || 0) : 0;
        w.spinGroup.rotation.x = wheelSpin || 0;
      }
    },
  };
}

// === ULTRA-REALISTIC DRIVEABLE MAHOGANY & TEAK RIVA MOTOR LAUNCH ===
export function buildDriveableBoat(spec, tex, isPlayer = true) {
  const root = new THREE.Group();
  const chassis = new THREE.Group();
  root.add(chassis);

  const mahoganyMat = new THREE.MeshPhysicalMaterial({
    map: tex.teakDiff,
    normalMap: tex.teakNor,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: tex.teakRough,
    color: 0x923d24,
    roughness: 0.36,
    metalness: 0.05,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  });
  const teakDeckMat = new THREE.MeshStandardMaterial({
    map: tex.teakDiff,
    normalMap: tex.teakNor,
    normalScale: new THREE.Vector2(1.2, 1.2),
    roughnessMap: tex.teakRough,
    color: 0xdca874,
    roughness: 0.52,
    metalness: 0.03,
  });
  const hullBotMat = new THREE.MeshStandardMaterial({ color: 0x4c1715, roughness: 0.72 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6edf5, metalness: 0.95, roughness: 0.12 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a64a, metalness: 0.90, roughness: 0.24 });
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0xf4ead4, roughness: 0.50 });
  const darkWellMat = new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.85 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x123244, metalness: 0.12, roughness: 0.05, clearcoat: 0.96, transparent: true, opacity: 0.62 });
  const portLight = new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff2d20, emissiveIntensity: 2.2 });
  const stbdLight = new THREE.MeshStandardMaterial({ color: 0x34c759, emissive: 0x22c55e, emissiveIntensity: 2.2 });
  const sternLamp = new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffdf99, emissiveIntensity: 2.0 });
  const bowSpotMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xdceeff, emissiveIntensity: 0.8 });

  const makeHull = (len, hb) => {
    const s = new THREE.Shape();
    const hl = len * 0.5;
    s.moveTo(-hl, -hb * 0.72);
    s.quadraticCurveTo(-hl * 0.18, -hb * 1.04, hl * 0.46, -hb * 0.86);
    s.quadraticCurveTo(hl * 0.86, -hb * 0.44, hl, 0);
    s.quadraticCurveTo(hl * 0.86, hb * 0.44, hl * 0.46, hb * 0.86);
    s.quadraticCurveTo(-hl * 0.18, hb * 1.04, -hl, hb * 0.72);
    s.closePath();
    return s;
  };

  // Sculpted flared mahogany hull oriented along +Z (bow forward at +Z)
  const hullGeo = new THREE.ExtrudeGeometry(makeHull(9.2, 1.56), { depth: 1.08, bevelEnabled: true, bevelThickness: 0.15, bevelSize: 0.12, bevelSegments: 2 });
  hullGeo.rotateX(-Math.PI * 0.5); hullGeo.rotateY(-Math.PI * 0.5);
  const hull = new THREE.Mesh(hullGeo, mahoganyMat);
  hull.position.y = -0.32; hull.castShadow = true; hull.receiveShadow = true;
  chassis.add(hull);

  // Lower waterline band
  const botGeo = new THREE.ExtrudeGeometry(makeHull(8.7, 1.44), { depth: 0.52, bevelEnabled: false });
  botGeo.rotateX(-Math.PI * 0.5); botGeo.rotateY(-Math.PI * 0.5);
  const bot = new THREE.Mesh(botGeo, hullBotMat);
  bot.position.y = -0.52;
  chassis.add(bot);

  // Golden varnished teak deck
  const deckGeo = new THREE.ExtrudeGeometry(makeHull(8.95, 1.46), { depth: 0.14, bevelEnabled: false });
  deckGeo.rotateX(-Math.PI * 0.5); deckGeo.rotateY(-Math.PI * 0.5);
  const deck = new THREE.Mesh(deckGeo, teakDeckMat);
  deck.position.y = 0.78; deck.receiveShadow = true;
  chassis.add(deck);

  // Chrome rubbing strake & deck cleats
  const railGeo = new THREE.ExtrudeGeometry(makeHull(9.05, 1.54), { depth: 0.055, bevelEnabled: false });
  railGeo.rotateX(-Math.PI * 0.5); railGeo.rotateY(-Math.PI * 0.5);
  const strake = new THREE.Mesh(railGeo, chromeMat);
  strake.position.y = 0.76;
  chassis.add(strake);

  // Recessed cockpit + stitched cream leather benches + aft sun pad!
  const well = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.34, 3.4), darkWellMat);
  well.position.set(0, 0.74, -0.75);
  const seatF = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.42, 0.80), leatherMat);
  seatF.position.set(0, 0.98, 0.05);
  const seatR = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.42, 0.86), leatherMat);
  seatR.position.set(0, 0.98, -1.78);
  const sunPad = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.16, 1.42), leatherMat);
  sunPad.position.set(0, 0.96, -3.10);
  chassis.add(well, seatF, seatR, sunPad);

  // Wraparound panoramic glass windshield in brushed chrome frame
  const ws = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.56, 0.06), glassMat);
  ws.position.set(0, 1.24, 1.02); ws.rotation.x = -0.44;
  const wsTop = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.05, 0.08), chromeMat);
  wsTop.position.set(0, 1.48, 0.90);
  chassis.add(ws, wsTop);
  for (const s of [-1, 1]) {
    const sideWs = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 1.15), glassMat);
    sideWs.position.set(s * 1.06, 1.20, 0.38);
    sideWs.rotation.z = s * -0.14;
    chassis.add(sideWs);
    // Navigation lights: red port (-X on +Z bow facing -> left=port=+X in Three.js!), green starboard
    const nav = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), s > 0 ? portLight : stbdLight);
    nav.position.set(s * 1.12, 1.02, 1.40);
    chassis.add(nav);
    // Stern chrome exhaust outlets
    const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.25, 10), chromeMat);
    ex.rotation.x = Math.PI * 0.5; ex.position.set(s * 0.62, 0.28, -4.55);
    chassis.add(ex);
  }

  // Captain steering wheel + stern white navigation mast + bow spotlight
  const helmCol = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 8), chromeMat);
  helmCol.rotation.x = 0.7; helmCol.position.set(0.45, 1.08, 0.62);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 14), chromeMat);
  wheel.rotation.x = 0.7; wheel.position.set(0.45, 1.19, 0.48);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 1.25, 6), chromeMat);
  mast.position.set(0, 1.52, -3.72);
  const mastBulb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), sternLamp);
  mastBulb.position.set(0, 2.16, -3.72);
  const bowLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.12, 10), bowSpotMat);
  bowLamp.rotation.x = Math.PI * 0.5; bowLamp.position.set(0, 0.94, 4.10);
  chassis.add(helmCol, wheel, mast, mastBulb, bowLamp);

  // Spinning brass propeller below stern transom!
  const prop = new THREE.Group();
  prop.position.set(0, -0.35, -4.65);
  const propHub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.04, 0.22, 8), brassMat);
  propHub.rotation.x = Math.PI * 0.5;
  prop.add(propHub);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.14), brassMat);
    const a = (i / 3) * Math.PI * 2;
    blade.position.set(Math.sin(a) * 0.16, Math.cos(a) * 0.16, 0);
    blade.rotation.z = -a;
    blade.rotation.y = 0.42;
    prop.add(blade);
  }
  chassis.add(prop);

  const spots = [];
  if (isPlayer) {
    const sp = new THREE.SpotLight(0xfff4df, 0, 130, Math.PI * 0.26, 0.5, 1.1);
    sp.position.set(0, 1.1, 4.2);
    const tgt = new THREE.Object3D();
    tgt.position.set(0, 0.0, 42);
    chassis.add(sp, tgt);
    sp.target = tgt;
    spots.push({ sp, base: 110 });
  }

  return {
    root,
    chassis,
    spec,
    halfWidth: 1.6,
    halfLength: 4.6,
    setShadowActive() {},
    setBrakeLights() {},
    setHeadlights(on) {
      bowSpotMat.emissiveIntensity = on ? 3.5 : 0.6;
      for (const s of spots) s.sp.intensity = on ? s.base : 0;
    },
    applyVisualState(wheelSpin, steerAngle, bodyRoll, bodyPitch) {
      chassis.rotation.z = bodyRoll || 0;
      chassis.rotation.x = bodyPitch || 0;
      prop.rotation.z = (wheelSpin || 0) * 3.0;
      wheel.rotation.y = -(steerAngle || 0) * 1.8;
    },
  };
}

// === ULTRA-REALISTIC FPV CAMERA QUADCOPTER ("APEX DRONE") ===
export function buildDroneMesh(spec, isPlayer = true) {
  const root = new THREE.Group();
  const chassis = new THREE.Group();
  root.add(chassis);

  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, metalness: 0.48, roughness: 0.34 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.55, roughness: 0.28 });
  const motorMat = new THREE.MeshStandardMaterial({ color: 0xbac4d0, metalness: 0.90, roughness: 0.20 });
  const propMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 });
  const discMat = new THREE.MeshBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.20, side: THREE.DoubleSide, depthWrite: false });
  const lensMat = new THREE.MeshPhysicalMaterial({ color: 0x0a1622, metalness: 0.3, roughness: 0.04, clearcoat: 1.0 });
  const ledRed = new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff2222, emissiveIntensity: 3.0 });
  const ledGreen = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 3.0 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 2.2 });

  // Aerodynamic central carbon fuselage + amber top battery shell
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRectShape(0.46, 0.72, 0.14), { depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 2 }),
    carbonMat
  );
  body.geometry.rotateX(Math.PI * 0.5);
  body.position.y = 0.08; body.castShadow = true;
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.10, 0.46), accentMat);
  canopy.position.set(0, 0.15, -0.02);
  chassis.add(body, canopy);

  // Landing skids underneath
  for (const s of [-0.24, 0.24]) {
    chassis.add(barBetween([s * 0.72, -0.04, 0.18], [s, -0.26, 0.18], 0.018, carbonMat));
    chassis.add(barBetween([s * 0.72, -0.04, -0.18], [s, -0.26, -0.18], 0.018, carbonMat));
    chassis.add(barBetween([s, -0.26, -0.34], [s, -0.26, 0.34], 0.022, carbonMat));
  }

  // Front stabilized 3-axis cinema gimbal camera + searchlight LED
  const gimbal = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), carbonMat);
  gimbal.position.set(0, -0.12, 0.28);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.08, 14), lensMat);
  lens.rotation.x = Math.PI * 0.5; lens.position.set(0, -0.12, 0.37);
  const noseLed = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), headMat);
  noseLed.position.set(0, 0.03, 0.40);
  chassis.add(gimbal, lens, noseLed);

  // 4 swept carbon arms + brushless motors + spinning props + motion-blur discs + navigation LEDs!
  const rotors = [];
  const arms = [
    [0.54, 0.12, 0.48, ledGreen],
    [-0.54, 0.12, 0.48, ledGreen],
    [0.54, 0.12, -0.48, ledRed],
    [-0.54, 0.12, -0.48, ledRed],
  ];
  for (const [ax, ay, az, ledM] of arms) {
    chassis.add(barBetween([Math.sign(ax) * 0.14, 0.02, Math.sign(az) * 0.18], [ax, ay, az], 0.032, carbonMat));
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.09, 12), motorMat);
    bell.position.set(ax, ay + 0.04, az);
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), ledM);
    led.position.set(ax, ay - 0.02, az);
    const rGrp = new THREE.Group();
    rGrp.position.set(ax, ay + 0.10, az);
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.014, 0.068), propMat);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.014, 0.66), propMat);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.008, 20), discMat);
    rGrp.add(blade1, blade2, disc);
    chassis.add(bell, led, rGrp);
    rotors.push(rGrp);
  }

  const spots = [];
  if (isPlayer) {
    const sp = new THREE.SpotLight(0xfff8ea, 0, 140, Math.PI * 0.32, 0.6, 1.0);
    sp.position.set(0, -0.1, 0.4);
    const tgt = new THREE.Object3D();
    tgt.position.set(0, -14, 34);
    chassis.add(sp, tgt);
    sp.target = tgt;
    spots.push({ sp, base: 140 });
  }

  let rAngle = 0;
  return {
    root,
    chassis,
    spec,
    halfWidth: 0.75,
    halfLength: 0.75,
    setShadowActive() {},
    setBrakeLights() {},
    setHeadlights(on) {
      headMat.emissiveIntensity = on ? 4.0 : 1.0;
      for (const s of spots) s.sp.intensity = on ? s.base : 0;
    },
    applyVisualState(wheelSpin, steerAngle, bodyRoll, bodyPitch) {
      chassis.rotation.z = bodyRoll || 0;
      chassis.rotation.x = bodyPitch || 0;
      rAngle += 0.92 + Math.abs(wheelSpin || 0) * 0.02;
      for (let i = 0; i < rotors.length; i++) {
        rotors[i].rotation.y = (i % 2 === 0 ? 1 : -1) * rAngle;
      }
    },
  };
}
