import * as THREE from '../vendor/three.module.min.js';
import { EXHIBITS } from './data.js';
import {
  makeExhibitBoardTexture,
  makeBoneTextures,
  makeAmmoniteTextures,
  makeSpeckledStoneTextures,
  makePetrifiedWoodTexture,
  makeTurtleScuteTextures,
  makeCarapaceMosaicTextures,
  makeTurtleSkinTextures,
  makeCausticsTexture,
  makeVeinedLeafTextures,
  makeHibiscusPetalTexture,
  makePineconeScaleTextures
} from './textures.js';

// Deterministic smooth 3D trigonometric noise for rocky fossil vertex displacement
function displaceRockyGeometry(geo, amp = 0.03, freq = 6.5, seed = 1.0) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const n =
      Math.sin(x * freq + seed) * Math.cos(y * freq * 1.17 + seed * 1.3) +
      0.5 * Math.sin((y + z) * freq * 1.8 + seed * 2.1) +
      0.25 * Math.cos((x - z) * freq * 3.1 - seed);
    const disp = n * amp;
    pos.setXYZ(i, x + (x / len) * disp, y + (y / len) * disp, z + (z / len) * disp);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export function buildExhibits(scene, colliders, shadowTex, spotPoolTex = null, loadedModels = null) {
  const interactables = [];
  const animatedHooks = [];
  const beacons = new Map();
  const boardPositions = new Map();
  const exhibitBoxes = new Map();
  const coreBoxes = new Map();
  const coreMeshes = new Map();
  const boardBoxes = new Map();

  // =========================================================================
  // Shared Procedural PBR Textures & Materials (reused across all exhibits!)
  // =========================================================================
  const boneTex = makeBoneTextures();
  const ammoniteTex = makeAmmoniteTextures();
  const stoneTex = makeSpeckledStoneTextures('#9b8c78', '#5e5040', '#d2c4ae', 2202);
  const eggStoneTex = makeSpeckledStoneTextures('#9d866c', '#5a4734', '#d6c4ab', 2299);
  const clawStoneTex = makeSpeckledStoneTextures('#7d634a', '#3e2d1e', '#b5997b', 2311);
  const petrifiedWoodTex = makePetrifiedWoodTexture();
  const turtleScuteTex = makeTurtleScuteTextures();
  const carapaceMosaicTex = makeCarapaceMosaicTextures();
  const turtleSkinTex = makeTurtleSkinTextures();
  const causticsTex = makeCausticsTexture();
  const leafTex = makeVeinedLeafTextures();
  const petalTex = makeHibiscusPetalTexture();
  const pineconeTex = makePineconeScaleTextures();

  // Weathered antique museum bone materials (bold visible mottling, bump & roughness variation!)
  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xf2e6cc,
    map: boneTex.map,
    bumpMap: boneTex.bumpMap,
    bumpScale: 0.08,
    roughnessMap: boneTex.roughnessMap,
    roughness: 0.94,
    metalness: 0.04
  });
  const boneDarkMat = new THREE.MeshStandardMaterial({
    color: 0xbfa376,
    map: boneTex.map,
    bumpMap: boneTex.bumpMap,
    bumpScale: 0.09,
    roughnessMap: boneTex.roughnessMap,
    roughness: 0.98,
    metalness: 0.05
  });
  const socketDarkMat = new THREE.MeshStandardMaterial({ color: 0x241f1a, roughness: 0.95 });

  // Fossil & Stone Materials
  const rockMat = new THREE.MeshStandardMaterial({
    map: stoneTex.map,
    bumpMap: stoneTex.bumpMap,
    bumpScale: 0.036,
    roughness: 0.92,
    metalness: 0.02
  });
  const ammoniteMat = new THREE.MeshStandardMaterial({
    map: ammoniteTex.map,
    bumpMap: ammoniteTex.bumpMap,
    bumpScale: 0.045,
    roughness: 0.56,
    metalness: 0.1,
    side: THREE.DoubleSide
  });
  const ammoniteRibMat = new THREE.MeshStandardMaterial({
    color: 0x9b7444,
    map: ammoniteTex.map,
    bumpMap: ammoniteTex.bumpMap,
    bumpScale: 0.035,
    roughness: 0.68,
    metalness: 0.08
  });
  const eggMat = new THREE.MeshStandardMaterial({
    map: eggStoneTex.map,
    bumpMap: eggStoneTex.bumpMap,
    bumpScale: 0.038,
    roughness: 0.86,
    metalness: 0.03
  });
  const clawMat = new THREE.MeshStandardMaterial({
    map: clawStoneTex.map,
    bumpMap: clawStoneTex.bumpMap,
    bumpScale: 0.034,
    roughness: 0.72,
    metalness: 0.08
  });
  const petrifiedWoodMat = new THREE.MeshStandardMaterial({
    map: petrifiedWoodTex,
    bumpMap: stoneTex.bumpMap,
    bumpScale: 0.022,
    roughness: 0.65,
    metalness: 0.08
  });

  // Sea Life & Aquarium Materials (anatomical 1024px NOAA carapace mosaic + warmer central vertebrals vs darker costals)
  const turtleSeamBaseMat = new THREE.MeshStandardMaterial({
    map: carapaceMosaicTex.map,
    bumpMap: carapaceMosaicTex.bumpMap,
    bumpScale: 0.088,
    roughness: 0.52,
    metalness: 0.05
  });
  const turtleVertebralMat = new THREE.MeshStandardMaterial({
    color: 0xedb45c,
    bumpMap: turtleScuteTex.bumpMap,
    bumpScale: 0.042,
    roughness: 0.48,
    metalness: 0.06
  });
  const turtleScuteMats = [
    new THREE.MeshStandardMaterial({
      color: 0xb45824,
      bumpMap: turtleScuteTex.bumpMap,
      bumpScale: 0.042,
      roughness: 0.52,
      metalness: 0.05
    }),
    new THREE.MeshStandardMaterial({
      color: 0xa1491c,
      bumpMap: turtleScuteTex.bumpMap,
      bumpScale: 0.042,
      roughness: 0.55,
      metalness: 0.05
    }),
    new THREE.MeshStandardMaterial({
      color: 0xbc602a,
      bumpMap: turtleScuteTex.bumpMap,
      bumpScale: 0.042,
      roughness: 0.52,
      metalness: 0.05
    })
  ];
  const turtleRimMat = new THREE.MeshStandardMaterial({
    color: 0xb3642b,
    bumpMap: turtleScuteTex.bumpMap,
    bumpScale: 0.032,
    roughness: 0.58
  });
  const turtleSkinMat = new THREE.MeshStandardMaterial({
    map: turtleSkinTex.map,
    bumpMap: turtleSkinTex.bumpMap,
    bumpScale: 0.048,
    roughness: 0.78
  });
  const waterVolumeMat = new THREE.MeshPhysicalMaterial({
    color: 0x28a4cc,
    transparent: true,
    opacity: 0.13,
    roughness: 0.06,
    metalness: 0.04,
    reflectivity: 0.75,
    clearcoat: 0.85,
    depthWrite: false
  });
  const waterSurfaceMat = new THREE.MeshPhysicalMaterial({
    color: 0x72d4ee,
    transparent: true,
    opacity: 0.44,
    roughness: 0.06,
    metalness: 0.08,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const causticsMat = new THREE.MeshBasicMaterial({
    map: causticsTex,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  // Botanical Materials (high-contrast veined translucent leaf, dual-layer hibiscus petals, fibrous pinecone)
  const leafMat = new THREE.MeshStandardMaterial({
    map: leafTex.map,
    bumpMap: leafTex.bumpMap,
    bumpScale: 0.038,
    roughness: 0.44,
    metalness: 0.02,
    emissive: new THREE.Color(0x163c1b),
    emissiveIntensity: 0.16,
    side: THREE.DoubleSide
  });
  const petalMat = new THREE.MeshStandardMaterial({
    map: petalTex,
    roughness: 0.5,
    metalness: 0.02,
    emissive: new THREE.Color(0x28040c),
    emissiveIntensity: 0.1,
    side: THREE.DoubleSide
  });
  const innerPetalMat = new THREE.MeshStandardMaterial({
    color: 0xffc8d2,
    map: petalTex,
    roughness: 0.46,
    metalness: 0.02,
    emissive: new THREE.Color(0x3a0a16),
    emissiveIntensity: 0.12,
    side: THREE.DoubleSide
  });
  const pineconeScaleMat = new THREE.MeshStandardMaterial({
    map: pineconeTex.map,
    bumpMap: pineconeTex.bumpMap,
    bumpScale: 0.032,
    roughness: 0.84,
    metalness: 0.02
  });

  // Museum Fixtures & Reflective Glass Display Cases
  const woodPedestalMat = new THREE.MeshStandardMaterial({ color: 0xb07c4b, roughness: 0.48, metalness: 0.05 });
  const creamPedestalMat = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.78, metalness: 0.02 });
  const greenTrimMat = new THREE.MeshStandardMaterial({ color: 0x2b6b53, roughness: 0.5, metalness: 0.06 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xdab460, metalness: 0.65, roughness: 0.26 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6f8fc,
    transparent: true,
    opacity: 0.22,
    roughness: 0.06,
    metalness: 0.08,
    reflectivity: 0.9,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    depthWrite: false
  });

  // Shared Reusable Anatomical Geometries (hourglass-tapered bone shafts — NO smooth cylinders!)
  const sharedJointGeo = new THREE.SphereGeometry(1, 9, 7);
  const sharedVertCentrumGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(1.08, -0.5),
      new THREE.Vector2(0.84, -0.25),
      new THREE.Vector2(0.76, 0),
      new THREE.Vector2(0.84, 0.25),
      new THREE.Vector2(1.08, 0.5)
    ],
    9
  );
  const sharedNeuralSpineGeo = new THREE.BoxGeometry(0.32, 1.15, 0.45);
  // Exaggerated anatomical hourglass femur/humerus profile (broad flared joint ends, visibly slender midshaft!)
  const sharedLimbShaftGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.55, -0.5),
      new THREE.Vector2(1.88, -0.45),
      new THREE.Vector2(1.62, -0.35),
      new THREE.Vector2(0.82, -0.2),
      new THREE.Vector2(0.46, -0.06),
      new THREE.Vector2(0.44, 0.0),
      new THREE.Vector2(0.48, 0.08),
      new THREE.Vector2(0.86, 0.22),
      new THREE.Vector2(1.68, 0.36),
      new THREE.Vector2(1.92, 0.45),
      new THREE.Vector2(0.55, 0.5)
    ],
    12
  );
  const sharedToothGeo = new THREE.ConeGeometry(0.016, 0.055, 5);

  function tagExhibitTree(obj, exhibitId) {
    obj.traverse((child) => {
      if (child.isMesh) {
        child.userData.exhibitId = exhibitId;
        if (!child.userData.isHighPolyScan) {
          interactables.push(child);
        }
      }
    });
  }

  function prepareScannedModel(rawScene, { matteBone = false } = {}) {
    rawScene.traverse((child) => {
      if (!child.isMesh) return;
      child.castShadow = true;
      child.receiveShadow = true;
      child.userData.isHighPolyScan = true;
      const geo = child.geometry;
      if (geo) {
        if (!geo.attributes.normal) geo.computeVertexNormals();
        if (!geo.boundingBox) geo.computeBoundingBox();
      }
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const m of mats) {
        if (!m) continue;
        if (geo && geo.attributes.color) {
          m.vertexColors = true;
        }
        if (matteBone) {
          m.roughness = 0.86;
          m.metalness = 0.04;
          if (!m.map && !m.vertexColors) m.color?.setHex(0xe8dcc2);
        }
        m.needsUpdate = true;
      }
    });
    return rawScene;
  }

  function addClickHitProxy(parent, targetObj, exhibitId) {
    parent.updateMatrixWorld(true);
    const localBox = new THREE.Box3().setFromObject(targetObj);
    if (localBox.isEmpty()) return;
    const size = localBox.getSize(new THREE.Vector3());
    const center = localBox.getCenter(new THREE.Vector3());
    const proxy = new THREE.Mesh(
      new THREE.BoxGeometry(Math.max(0.2, size.x), Math.max(0.2, size.y), Math.max(0.2, size.z)),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    proxy.position.copy(center);
    proxy.userData.isHitProxy = true;
    proxy.userData.exhibitId = exhibitId;
    parent.add(proxy);
  }

  function addShadowDisc(parent, rx, rz = rx, addSpotPool = false) {
    const disc = new THREE.Mesh(
      new THREE.PlaneGeometry(rx * 2, rz * 2),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.015;
    disc.userData.isShadow = true;
    parent.add(disc);

    if (addSpotPool && spotPoolTex) {
      // Large warm golden gallery light pool extending well beyond the pedestal onto the open wood floor!
      const pool = new THREE.Mesh(
        new THREE.PlaneGeometry(rx * 4.6, rz * 4.6),
        new THREE.MeshBasicMaterial({
          map: spotPoolTex,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false
        })
      );
      pool.rotation.x = -Math.PI / 2;
      pool.position.y = 0.025;
      pool.userData.isShadow = true;
      parent.add(pool);
    }
  }

  function addStandardPedestal(parent, w = 1.6, h = 0.95, d = 1.4, withGlass = false, glassH = 1.05, spotPool = false) {
    const pedGroup = new THREE.Group();
    pedGroup.userData.isPedestal = true;

    const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.14, d + 0.14), greenTrimMat);
    base.position.y = 0.07;
    base.receiveShadow = true;
    pedGroup.add(base);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.18, d), creamPedestalMat);
    body.position.y = 0.14 + (h - 0.18) / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    pedGroup.add(body);

    const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.08, d + 0.08), woodPedestalMat);
    top.position.y = h;
    top.receiveShadow = true;
    pedGroup.add(top);

    if (withGlass) {
      const gw = w - 0.12;
      const gd = d - 0.12;
      const box = new THREE.Mesh(new THREE.BoxGeometry(gw, glassH, gd), glassMat);
      box.position.y = h + glassH / 2 + 0.04;
      pedGroup.add(box);

      // Sleek brass vitrine corner mullions & top rim for realistic glass display case
      const postGeo = new THREE.BoxGeometry(0.026, glassH, 0.026);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const post = new THREE.Mesh(postGeo, brassMat);
          post.position.set(sx * (gw / 2), h + glassH / 2 + 0.04, sz * (gd / 2));
          pedGroup.add(post);
        }
      }
      const rimF = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.03, 0.024, 0.024), brassMat);
      rimF.position.set(0, h + glassH + 0.04, gd / 2);
      const rimB = rimF.clone();
      rimB.position.z = -gd / 2;
      const rimL = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.024, gd + 0.03), brassMat);
      rimL.position.set(-gw / 2, h + glassH + 0.04, 0);
      const rimR = rimL.clone();
      rimR.position.x = gw / 2;
      pedGroup.add(rimF, rimB, rimL, rimR);
    }
    parent.add(pedGroup);
    addShadowDisc(parent, Math.max(w, d) * 0.72, Math.max(w, d) * 0.72, spotPool);
    return h + 0.04;
  }

  function addDisplayBoard(parent, exhibit, localPos, rotY = 0, themeColor = '#28664e') {
    const badge = exhibit.stationCode
      ? `科學站 ${exhibit.stationCode}`
      : exhibit.explorationCode
      ? `探索點 ${exhibit.explorationCode}`
      : exhibit.hall;

    const tex = makeExhibitBoardTexture({
      badge,
      title: exhibit.name,
      lines: exhibit.boardLines || [],
      funFact: exhibit.funFact || '',
      themeColor
    });

    const boardGroup = new THREE.Group();
    boardGroup.position.copy(localPos);
    boardGroup.rotation.y = rotY;
    boardGroup.userData.isBoard = true;

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.05, 8), greenTrimMat);
    post.position.y = 0.525;
    post.castShadow = true;
    boardGroup.add(post);

    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.07, 10), greenTrimMat);
    foot.position.y = 0.035;
    boardGroup.add(foot);

    const holder = new THREE.Group();
    holder.position.set(0, 1.12, 0);
    holder.rotation.x = -0.45;

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.8, 0.06), greenTrimMat);
    frame.castShadow = true;
    holder.add(frame);

    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(1.08, 0.72),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    face.position.z = 0.035;
    holder.add(face);

    boardGroup.add(holder);
    parent.add(boardGroup);
    boardPositions.set(exhibit.id, {
      x: exhibit.pos.x + localPos.x,
      z: exhibit.pos.z + localPos.z
    });
  }

  function addHotspotBeacon(parent, exhibitId, yPos) {
    const g = new THREE.Group();
    g.position.set(0, yPos, 0);
    g.userData.isBeacon = true;

    const mat = new THREE.MeshBasicMaterial({ color: 0xf4b942 });
    const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), mat);
    g.add(diamond);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf4b942,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.26, 16), ringMat);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);

    parent.add(g);
    beacons.set(exhibitId, { group: g, mat, ringMat, baseY: yPos });
    animatedHooks.push((t) => {
      g.position.y = yPos + Math.sin(t * 2.6 + yPos) * 0.09;
      diamond.rotation.y = t * 1.6;
      ring.rotation.z = -t * 1.1;
    });
  }

  // Helper: Build an articulated limb with flared hourglass bones & double-knobbed joint condyles!
  function addArticulatedLimb(parent, x, z, totalH, thickness = 0.11, toeCount = 3) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    // Paired hip/shoulder joint condyle knobs
    for (const side of [-0.55, 0.55]) {
      const hipKnob = new THREE.Mesh(sharedJointGeo, boneDarkMat);
      hipKnob.scale.set(thickness * 0.95, thickness * 1.05, thickness * 1.05);
      hipKnob.position.set(side * thickness, totalH, 0);
      g.add(hipKnob);
    }

    // Hourglass-tapered upper bone (femur / humerus)
    const upperH = totalH * 0.48;
    const upper = new THREE.Mesh(sharedLimbShaftGeo, boneMat);
    upper.scale.set(thickness, upperH, thickness * 1.05);
    upper.position.set(0, totalH - upperH * 0.5, 0.03);
    upper.rotation.x = -0.07;
    upper.castShadow = true;
    g.add(upper);

    // Distinct paired knee / elbow joint condyle knobs
    const kneeY = totalH * 0.5;
    for (const side of [-0.58, 0.58]) {
      const kneeKnob = new THREE.Mesh(sharedJointGeo, boneDarkMat);
      kneeKnob.scale.set(thickness * 0.92, thickness * 0.92, thickness * 1.08);
      kneeKnob.position.set(side * thickness, kneeY, 0.05);
      g.add(kneeKnob);
    }

    // Paired hourglass lower limb bones (tibia + fibula / radius + ulna)
    const lowerH = totalH * 0.44;
    const mainShaft = new THREE.Mesh(sharedLimbShaftGeo, boneMat);
    mainShaft.scale.set(thickness * 0.78, lowerH, thickness * 0.82);
    mainShaft.position.set(-thickness * 0.34, kneeY * 0.5, 0.02);
    mainShaft.rotation.x = 0.06;
    mainShaft.castShadow = true;
    g.add(mainShaft);

    const sideShaft = new THREE.Mesh(sharedLimbShaftGeo, boneDarkMat);
    sideShaft.scale.set(thickness * 0.5, lowerH * 0.95, thickness * 0.52);
    sideShaft.position.set(thickness * 0.56, kneeY * 0.5, 0.0);
    sideShaft.rotation.x = 0.06;
    g.add(sideShaft);

    // Sculpted ankle & fanned toe phalanges
    const ankle = new THREE.Mesh(sharedJointGeo, boneDarkMat);
    ankle.scale.set(thickness * 1.32, thickness * 0.72, thickness * 1.25);
    ankle.position.set(0, 0.09, 0.03);
    g.add(ankle);

    for (let t = 0; t < toeCount; t++) {
      const spread = (t - (toeCount - 1) / 2) * 0.38;
      const toe = new THREE.Mesh(sharedLimbShaftGeo, boneMat);
      toe.scale.set(thickness * 0.42, thickness * 1.65, thickness * 0.42);
      toe.position.set(Math.sin(spread) * thickness * 1.25, 0.05, 0.06 + Math.cos(spread) * thickness * 1.15);
      toe.rotation.x = Math.PI / 2 - 0.12;
      toe.rotation.z = -spread;
      g.add(toe);
    }

    parent.add(g);
    return g;
  }

  // Helper: Batch segmented vertebrae (centra + neural spines) into just 2 InstancedMeshes!
  function addInstancedVertebrae(parent, specs) {
    const count = specs.length;
    const centra = new THREE.InstancedMesh(sharedVertCentrumGeo, boneMat, count);
    const spines = new THREE.InstancedMesh(sharedNeuralSpineGeo, boneDarkMat, count);
    centra.castShadow = true;
    const dummy = new THREE.Object3D();

    for (let i = 0; i < count; i++) {
      const s = specs[i];
      dummy.position.set(s.x, s.y, s.z);
      dummy.rotation.set(s.rx || 0, s.ry || 0, s.rz || 0);
      dummy.scale.set(s.r, s.len, s.r);
      dummy.updateMatrix();
      centra.setMatrixAt(i, dummy.matrix);

      // Upright dorsal neural spine protruding from vertebra
      dummy.position.set(s.x, s.y + (s.spineY ?? s.r * 1.15), s.z + (s.spineZ || 0));
      dummy.rotation.set((s.rx || 0) * 0.35, s.ry || 0, s.rz || 0);
      dummy.scale.set(s.r * 0.9, s.spineH ?? s.r * 1.35, s.r * 1.1);
      dummy.updateMatrix();
      spines.setMatrixAt(i, dummy.matrix);
    }
    centra.instanceMatrix.needsUpdate = true;
    spines.instanceMatrix.needsUpdate = true;
    parent.add(centra, spines);
  }

  // =========================================================================
  // 1. SKELETONS (Brachiosaurus, Triceratops, Ichthyosaur)
  // =========================================================================

  function buildBrachiosaurus(parent, ex) {
    // Grand circular pedestal in Central Hall with warm spotlight pool (marked isPedestal so coreBox = skeleton only!)
    const pedG = new THREE.Group();
    pedG.userData.isPedestal = true;
    const ped1 = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.7, 0.34, 24), greenTrimMat);
    ped1.position.y = 0.17;
    ped1.receiveShadow = true;
    pedG.add(ped1);
    const ped2 = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.38, 0.42, 24), creamPedestalMat);
    ped2.position.y = 0.55;
    ped2.receiveShadow = true;
    pedG.add(ped2);
    const pedTop = new THREE.Mesh(new THREE.CylinderGeometry(2.22, 2.22, 0.06, 24), woodPedestalMat);
    pedTop.position.y = 0.78;
    pedTop.receiveShadow = true;
    pedG.add(pedTop);
    addShadowDisc(parent, 2.95, 2.95, true);

    // Brass stanchion posts + subtle museum velvet rope ring
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.72, 6), brassMat);
      post.position.set(Math.cos(a) * 2.48, 0.7, Math.sin(a) * 2.48);
      pedG.add(post);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 7, 6), brassMat);
      knob.position.set(Math.cos(a) * 2.48, 1.08, Math.sin(a) * 2.48);
      pedG.add(knob);
    }
    const ropeRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.48, 0.022, 6, 32),
      new THREE.MeshStandardMaterial({ color: 0x8f242c, roughness: 0.85 })
    );
    ropeRing.rotation.x = Math.PI / 2;
    ropeRing.position.y = 0.96;
    pedG.add(ropeRing);
    parent.add(pedG);

    const scannedSauropod = loadedModels && loadedModels.get(ex.id);
    if (scannedSauropod) {
      // Real Dreadnoughtus skeleton scan (sauropod-skeleton.glb):
      // Raw bounds: ~21.35m (X, head at -X, tail at +X) x 5.42m (Y) x 2.79m (Z), feet around x=[-1.86..1.72].
      // Scale to 8.4m display length so all 4 feet stand solidly centered on the 4.44m circular pedestal!
      prepareScannedModel(scannedSauropod, { matteBone: true });
      scannedSauropod.updateMatrixWorld(true);
      const rawBox = new THREE.Box3().setFromObject(scannedSauropod);
      const rawSize = rawBox.getSize(new THREE.Vector3());
      const scale = 6.8 / (rawSize.x || 21.346);

      const mount = new THREE.Group();
      mount.position.set(0, 0.81, 0);
      // Rotate -X (head/neck) to face frontDir (-0.343, 0.939): +PI/2 sends -X -> +Z, then -0.35 rad
      mount.rotation.y = Math.PI / 2 - 0.35;

      const inner = new THREE.Group();
      inner.scale.setScalar(scale);
      // Center on the 4 feet (raw x=-0.07, z=0.025) and rest rawBox.min.y cleanly on pedestal top (y=0)
      inner.position.set(0.07 * scale, -rawBox.min.y * scale, -0.025 * scale);
      inner.add(scannedSauropod);
      mount.add(inner);
      parent.add(mount);
      addClickHitProxy(parent, mount, ex.id);

      addDisplayBoard(parent, ex, new THREE.Vector3(-3.85, 0, 1.85), 0.45, '#7c5330');
      addHotspotBeacon(parent, ex.id, 3.65);
      return;
    }

    // Fallback: Articulated Procedural Sauropod Skeleton
    const dino = new THREE.Group();
    dino.position.set(0, 0.81, 0);
    dino.rotation.y = -0.35;

    // 4 articulated pillar limbs (front taller than hind, true to Brachiosaurus!)
    addArticulatedLimb(dino, -0.5, 0.68, 1.88, 0.115, 4);
    addArticulatedLimb(dino, 0.5, 0.68, 1.88, 0.115, 4);
    addArticulatedLimb(dino, -0.46, -0.74, 1.52, 0.105, 4);
    addArticulatedLimb(dino, 0.46, -0.74, 1.52, 0.105, 4);

    // Organic sculpted Pelvis (paired curved ilium arches + pubis/ischium rods — NO rectangular boxes!)
    const iliumGeo = new THREE.TorusGeometry(0.36, 0.085, 7, 12, Math.PI * 0.95);
    for (const side of [-1, 1]) {
      const ilium = new THREE.Mesh(iliumGeo, boneDarkMat);
      ilium.position.set(side * 0.38, 1.56, -0.74);
      ilium.rotation.y = Math.PI / 2;
      ilium.scale.set(1.25, 0.75, 0.8);
      ilium.castShadow = true;
      dino.add(ilium);

      // Pubis & ischium pelvic struts
      const pubis = new THREE.Mesh(sharedLimbShaftGeo, boneMat);
      pubis.scale.set(0.065, 0.56, 0.065);
      pubis.position.set(side * 0.24, 1.28, -0.58);
      pubis.rotation.x = 0.48;
      pubis.rotation.z = -side * 0.32;
      dino.add(pubis);

      const ischium = new THREE.Mesh(sharedLimbShaftGeo, boneDarkMat);
      ischium.scale.set(0.055, 0.52, 0.055);
      ischium.position.set(side * 0.22, 1.32, -0.94);
      ischium.rotation.x = -0.58;
      ischium.rotation.z = -side * 0.28;
      dino.add(ischium);

      // Curved flared scapula (shoulder blade arch hugging front ribcage — NO boxes!)
      const scapCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.48, 1.56, 0.78),
        new THREE.Vector3(side * 0.56, 1.88, 0.66),
        new THREE.Vector3(side * 0.36, 2.24, 0.48)
      ]);
      const scapula = new THREE.Mesh(new THREE.TubeGeometry(scapCurve, 8, 0.095, 7, false), boneDarkMat);
      scapula.scale.set(0.65, 1.0, 1.35);
      scapula.castShadow = true;
      dino.add(scapula);
    }

    // Collect ALL dorsal, neck & tail vertebrae into instanced segmented bones
    const vertSpecs = [];
    // 11 dorsal thoracic vertebrae + 10 pairs of bold curved anatomical ribs + ventral sternum keel
    const ribGeoCache = new THREE.TorusGeometry(1, 0.078, 7, 14, Math.PI * 0.98);
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      const z = -0.82 + t * 1.68;
      const y = 1.54 + t * 0.42 + Math.sin(t * Math.PI) * 0.1;
      vertSpecs.push({ x: 0, y, z, rx: Math.PI / 2 - 0.18, r: 0.135, len: 0.16, spineH: 0.3 });

      if (i >= 1 && i <= 9) {
        const ribT = (i - 1) / 8;
        const ribR = 0.42 + Math.sin(ribT * Math.PI) * 0.32;
        for (const side of [-1, 1]) {
          const rib = new THREE.Mesh(ribGeoCache, i % 2 === 0 ? boneMat : boneDarkMat);
          rib.scale.set(ribR * 0.92, ribR * 1.18, ribR);
          rib.position.set(side * 0.05, y - ribR * 0.72, z);
          rib.rotation.y = side > 0 ? 0 : Math.PI;
          rib.rotation.z = side > 0 ? -0.38 : 0.38;
          rib.castShadow = true;
          dino.add(rib);
        }
      }
    }
    // Curved ventral sternum / gastralia keel bar anchoring bottom of ribcage
    const sternumCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.02, -0.45),
      new THREE.Vector3(0, 0.92, 0.12),
      new THREE.Vector3(0, 1.24, 0.72)
    ]);
    const sternum = new THREE.Mesh(new THREE.TubeGeometry(sternumCurve, 10, 0.06, 7, false), boneDarkMat);
    dino.add(sternum);

    // 13 gracefully curving cervical (neck) vertebrae rising to y ~ 4.45m
    let nx = 0, ny = 2.02, nz = 0.9;
    for (let i = 0; i < 13; i++) {
      const t = i / 12;
      const s = 1 - t * 0.48;
      const pitch = 0.56 - t * 0.34;
      vertSpecs.push({
        x: nx,
        y: ny,
        z: nz,
        rx: pitch,
        r: 0.13 * s,
        len: 0.22,
        spineH: 0.18 * s,
        spineY: 0.06 * s,
        spineZ: -0.09 * s
      });
      ny += 0.195;
      nz += 0.095 - t * 0.025;
    }

    // 14 sweeping segmented caudal (tail) vertebrae
    for (let i = 0; i < 14; i++) {
      const t = i / 13;
      const s = 1 - t * 0.78;
      vertSpecs.push({
        x: Math.sin(i * 0.2) * 0.26,
        y: 1.48 - t * 0.72,
        z: -0.98 - i * 0.17,
        rx: Math.PI / 2 - 0.28,
        ry: Math.cos(i * 0.2) * 0.14,
        r: 0.115 * s,
        len: 0.16,
        spineH: 0.14 * s
      });
    }
    addInstancedVertebrae(dino, vertSpecs);

    // Sculpted Brachiosaurus Skull with nasal crest arch, dark eye sockets, nostrils & peg teeth
    const skull = new THREE.Group();
    skull.position.set(nx, ny + 0.04, nz + 0.14);
    const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.38), boneMat);
    const nasalCrest = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.048, 6, 10, Math.PI), boneMat);
    nasalCrest.rotation.y = Math.PI / 2;
    nasalCrest.position.set(0, 0.12, 0.14);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.34), boneMat);
    snout.position.set(0, -0.05, 0.3);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.48), boneDarkMat);
    jaw.position.set(0, -0.17, 0.18);
    skull.add(cranium, nasalCrest, snout, jaw);

    // Recessed eye sockets (orbits) & nostril openings (nares)
    for (const s of [-1, 1]) {
      const orbit = new THREE.Mesh(new THREE.SphereGeometry(0.068, 7, 6), socketDarkMat);
      orbit.position.set(s * 0.12, 0.02, 0.05);
      const naris = new THREE.Mesh(new THREE.SphereGeometry(0.052, 6, 6), socketDarkMat);
      naris.position.set(s * 0.08, 0.14, 0.18);
      skull.add(orbit, naris);
    }
    // Row of spoon-like herbivore teeth along front snout
    for (let i = -3; i <= 3; i++) {
      const tooth = new THREE.Mesh(sharedToothGeo, boneMat);
      tooth.rotation.x = Math.PI;
      tooth.position.set(i * 0.028, -0.13, 0.42 - Math.abs(i) * 0.02);
      skull.add(tooth);
    }
    dino.add(skull);

    parent.add(dino);
    addDisplayBoard(parent, ex, new THREE.Vector3(-3.85, 0, 1.85), 0.45, '#7c5330');
    addHotspotBeacon(parent, ex.id, 5.25);
  }

  function buildTriceratops(parent, ex) {
    const topY = addStandardPedestal(parent, 3.0, 0.62, 2.2, false, 0, true);
    const g = new THREE.Group();
    g.position.set(0, topY, 0);
    g.rotation.y = 0.52;

    const scannedTriceratops = loadedModels && loadedModels.get(ex.id);
    if (scannedTriceratops) {
      // Real Smithsonian Triceratops horridus scan (triceratops-skeleton.glb, CC0):
      // Raw bounds: 0.902m (X) x 0.532m (Y) x 1.900m (Z), upright +Y, head/frill facing +Z.
      prepareScannedModel(scannedTriceratops);
      scannedTriceratops.updateMatrixWorld(true);
      const rawBox = new THREE.Box3().setFromObject(scannedTriceratops);
      const rawSize = rawBox.getSize(new THREE.Vector3());
      const rawCenter = rawBox.getCenter(new THREE.Vector3());
      const scale = 3.6 / (rawSize.z || 1.9);

      const inner = new THREE.Group();
      inner.scale.setScalar(scale);
      inner.position.set(-rawCenter.x * scale, -rawBox.min.y * scale, -rawCenter.z * scale);
      inner.add(scannedTriceratops);
      g.add(inner);
      parent.add(g);
      addClickHitProxy(parent, g, ex.id);

      addDisplayBoard(parent, ex, new THREE.Vector3(-0.35, 0, 2.45), 0.5, '#8c5a2b');
      addHotspotBeacon(parent, ex.id, 2.35);
      return;
    }

    // Fallback: 4 articulated sturdy quadruped limbs with joints & toes
    addArticulatedLimb(g, -0.46, 0.5, 0.86, 0.095, 3);
    addArticulatedLimb(g, 0.46, 0.5, 0.86, 0.095, 3);
    addArticulatedLimb(g, -0.44, -0.6, 0.94, 0.105, 3);
    addArticulatedLimb(g, 0.44, -0.6, 0.94, 0.105, 3);

    // Pelvis & shoulder girdle
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.28, 0.44), boneDarkMat);
    pelvis.position.set(0, 0.98, -0.58);
    g.add(pelvis);
    for (const s of [-1, 1]) {
      const scap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.58, 0.24), boneDarkMat);
      scap.position.set(s * 0.48, 1.02, 0.48);
      scap.rotation.x = -0.25;
      g.add(scap);
    }

    // Segmented spine (10 dorsal + 4 neck + 10 tapering tail vertebrae)
    const vertSpecs = [];
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      const z = -0.62 + t * 1.28;
      const y = 1.02 + Math.sin(t * Math.PI) * 0.18;
      vertSpecs.push({ x: 0, y, z, rx: Math.PI / 2, r: 0.105, len: 0.13, spineH: 0.22 });
    }
    // 8 pairs of anatomically curved ribs forming wide barrel chest
    const ribGeo = new THREE.TorusGeometry(1, 0.068, 6, 12, Math.PI * 0.9);
    for (let i = 1; i <= 8; i++) {
      const t = (i - 1) / 7;
      const z = -0.46 + t * 0.98;
      const y = 1.05 + Math.sin(t * Math.PI) * 0.15;
      const ribR = 0.34 + Math.sin(t * Math.PI) * 0.24;
      for (const side of [-1, 1]) {
        const rib = new THREE.Mesh(ribGeo, i % 2 === 0 ? boneMat : boneDarkMat);
        rib.scale.set(ribR, ribR * 1.05, ribR);
        rib.position.set(side * 0.03, y - ribR * 0.65, z);
        rib.rotation.y = side > 0 ? 0 : Math.PI;
        rib.rotation.z = side > 0 ? -0.38 : 0.38;
        rib.castShadow = true;
        g.add(rib);
      }
    }
    // Short muscular neck vertebrae
    for (let i = 0; i < 3; i++) {
      vertSpecs.push({ x: 0, y: 1.04 + i * 0.04, z: 0.72 + i * 0.11, rx: Math.PI / 2 - 0.15, r: 0.1, len: 0.11, spineH: 0.12 });
    }
    // 10 tapering tail vertebrae
    for (let i = 0; i < 10; i++) {
      const t = i / 9;
      const s = 1 - t * 0.78;
      vertSpecs.push({
        x: Math.sin(i * 0.24) * 0.12,
        y: 0.96 - t * 0.32,
        z: -0.76 - i * 0.13,
        rx: Math.PI / 2 - 0.18,
        r: 0.095 * s,
        len: 0.125,
        spineH: 0.11 * s
      });
    }
    addInstancedVertebrae(g, vertSpecs);

    // Ornate Sculpted Triceratops Skull: Scalloped Frill + Epoccipital Studs + Orbits + Nostrils + 3 Curved Horns
    const head = new THREE.Group();
    head.position.set(0, 1.16, 0.98);

    // Curved bony shield frill
    const frill = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.64, 0.1, 16, 1, false, -Math.PI * 0.72, Math.PI * 1.44), boneMat);
    frill.rotation.x = Math.PI / 2 - 0.36;
    frill.rotation.y = Math.PI;
    frill.position.set(0, 0.34, -0.18);
    frill.castShadow = true;
    head.add(frill);

    // Subtle dark frill relief indentations & 11 scalloped epoccipital edge studs
    const studGeo = new THREE.ConeGeometry(0.055, 0.11, 5);
    for (let i = 0; i < 11; i++) {
      const a = -1.95 + (i / 10) * 3.9;
      const stud = new THREE.Mesh(studGeo, boneDarkMat);
      stud.position.set(Math.sin(a) * 0.7, 0.34 + Math.cos(a) * 0.64, -0.18 - Math.cos(a) * 0.24);
      stud.rotation.z = -a;
      stud.rotation.x = -0.35;
      head.add(stud);
    }

    // Sculpted cranium, brow ridge, snout, parrot beak & lower jaw
    const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.56), boneMat);
    cranium.position.set(0, 0.08, 0.14);
    cranium.castShadow = true;
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.44), boneMat);
    snout.position.set(0, 0.02, 0.5);
    const beakUpper = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 6), boneDarkMat);
    beakUpper.rotation.x = Math.PI / 2 + 0.18;
    beakUpper.position.set(0, -0.04, 0.78);
    const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.58), boneDarkMat);
    lowerJaw.position.set(0, -0.14, 0.36);
    head.add(cranium, snout, beakUpper, lowerJaw);

    // Recessed Eye Sockets (orbits) with bony brow rims + large Nostril Openings (nares)
    for (const side of [-1, 1]) {
      const orbit = new THREE.Mesh(new THREE.SphereGeometry(0.088, 8, 7), socketDarkMat);
      orbit.position.set(side * 0.21, 0.12, 0.24);
      const orbitRim = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.024, 6, 12), boneDarkMat);
      orbitRim.rotation.y = Math.PI / 2;
      orbitRim.position.set(side * 0.23, 0.12, 0.24);

      const naris = new THREE.Mesh(new THREE.SphereGeometry(0.068, 7, 6), socketDarkMat);
      naris.scale.set(0.8, 1.15, 1.35);
      naris.position.set(side * 0.14, 0.05, 0.58);
      head.add(orbit, orbitRim, naris);

      // Segmented gently-curving Brow Horns (3 tapered segments each!)
      const hornG = new THREE.Group();
      hornG.position.set(side * 0.19, 0.26, 0.24);
      hornG.rotation.y = side * 0.16;
      const segs = [
        { r1: 0.072, r2: 0.052, h: 0.32, y: 0.12, z: 0.12, rx: 0.78 },
        { r1: 0.052, r2: 0.03, h: 0.3, y: 0.28, z: 0.36, rx: 1.05 },
        { r1: 0.03, r2: 0.005, h: 0.24, y: 0.36, z: 0.6, rx: 1.25 }
      ];
      for (const s of segs) {
        const hs = new THREE.Mesh(new THREE.CylinderGeometry(s.r2, s.r1, s.h, 8), boneDarkMat);
        hs.position.set(0, s.y, s.z);
        hs.rotation.x = s.rx;
        hs.castShadow = true;
        hornG.add(hs);
      }
      head.add(hornG);
    }

    // Curved Nose Horn
    const noseHorn = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.32, 8), boneDarkMat);
    noseHorn.position.set(0, 0.24, 0.64);
    noseHorn.rotation.x = 0.28;
    noseHorn.castShadow = true;
    head.add(noseHorn);

    g.add(head);
    parent.add(g);
    addDisplayBoard(parent, ex, new THREE.Vector3(-0.35, 0, 2.45), 0.5, '#8c5a2b');
    addHotspotBeacon(parent, ex.id, 2.75);
  }

  function buildIchthyosaur(parent, ex) {
    const topY = addStandardPedestal(parent, 3.0, 0.78, 1.9, false, 0, true);
    const g = new THREE.Group();
    g.position.set(0, topY + 0.56, 0);
    g.rotation.y = -0.45;

    // Museum inclined easel mount (tilted back ~26 deg so the relief fossil faces visitors directly!)
    const easel = new THREE.Group();
    easel.rotation.x = -0.46;
    g.add(easel);

    // Subtle brass & dark-wood easel cradles on pedestal top (marked isPedestal)
    const cradleG = new THREE.Group();
    cradleG.userData.isPedestal = true;
    for (const sx of [-0.92, 0.92]) {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.42), woodPedestalMat);
      stand.position.set(sx, -0.31, -0.08);
      stand.castShadow = true;
      const lip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.14), brassMat);
      lip.position.set(sx, -0.49, 0.34);
      cradleG.add(stand, lip);
    }
    g.add(cradleG);

    const scannedIchthyosaur = loadedModels && loadedModels.get(ex.id);
    if (scannedIchthyosaur) {
      // Real MNHNL Ichthyosaur TU867 scan (ichthyosaur-fossil.glb, CC BY 4.0):
      // PCA-align the tilted Sketchfab slab flat into easel space (longest -> +X, height -> +Y, front face -> +Z)
      // while preserving the inclined museum stand presentation (easel.rotation.x = -0.46)!
      prepareScannedModel(scannedIchthyosaur);
      const e0 = new THREE.Vector3(-0.959, -0.14, 0.245).normalize();
      const e1 = new THREE.Vector3(-0.244, 0.848, -0.47).normalize();
      const axisX = e0.clone().negate();
      const axisY = e1.clone();
      const axisZ = new THREE.Vector3().crossVectors(axisX, axisY).normalize(); // right-handed (+Z = front relief)
      axisY.crossVectors(axisZ, axisX).normalize();
      const alignMat = new THREE.Matrix4().makeBasis(axisX, axisY, axisZ).transpose();

      const aligned = new THREE.Group();
      aligned.quaternion.setFromRotationMatrix(alignMat);
      aligned.add(scannedIchthyosaur);
      aligned.updateMatrixWorld(true);

      // Compute tight vertex bounds in aligned space so tilted Sketchfab child AABBs do not inflate size
      const tightBox = new THREE.Box3();
      const tv = new THREE.Vector3();
      aligned.traverse((o) => {
        if (!o.isMesh || !o.geometry?.attributes?.position) return;
        const pos = o.geometry.attributes.position;
        const stride = Math.max(1, Math.floor(pos.count / 1200));
        for (let i = 0; i < pos.count; i += stride) {
          tv.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
          tightBox.expandByPoint(tv);
        }
      });
      const tightSize = tightBox.getSize(new THREE.Vector3());
      const tightCenter = tightBox.getCenter(new THREE.Vector3());
      const maxPlanar = Math.max(tightSize.x, tightSize.y, 0.01);
      const scale = 2.65 / maxPlanar;

      const wrap = new THREE.Group();
      wrap.scale.setScalar(scale);
      wrap.position.set(-tightCenter.x * scale, -tightCenter.y * scale, -tightCenter.z * scale + 0.08);
      wrap.add(aligned);
      easel.add(wrap);

      // Compute actual lowest Y after easel tilt so the fossil slab rests cleanly above pedestal topY!
      g.position.set(0, topY + 0.72, 0);
      g.updateMatrixWorld(true);
      let minWorldY = Infinity;
      aligned.traverse((o) => {
        if (!o.isMesh || !o.geometry?.attributes?.position) return;
        const pos = o.geometry.attributes.position;
        const stride = Math.max(1, Math.floor(pos.count / 800));
        for (let i = 0; i < pos.count; i += stride) {
          tv.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
          if (tv.y < minWorldY) minWorldY = tv.y;
        }
      });
      if (isFinite(minWorldY)) {
        g.position.y += (topY + 0.06) - minWorldY;
      }
      parent.add(g);
      addClickHitProxy(parent, easel, ex.id);

      addDisplayBoard(parent, ex, new THREE.Vector3(-2.65, 0, 1.05), 0.72, '#3b6d8c');
      addHotspotBeacon(parent, ex.id, 2.35);
      return;
    }

    // Fallback: Dark charcoal-slate fossil matrix slab + procedural relief skeleton
    const ichthyoSlateMat = new THREE.MeshStandardMaterial({
      color: 0x2b3038,
      bumpMap: stoneTex.bumpMap,
      bumpScale: 0.048,
      roughness: 0.94,
      metalness: 0.03
    });
    const slabGeo = displaceRockyGeometry(new THREE.BoxGeometry(2.94, 1.06, 0.18, 12, 5, 2), 0.018, 4.4, 7.1);
    const matrix = new THREE.Mesh(slabGeo, ichthyoSlateMat);
    matrix.position.set(0.04, -0.02, -0.02);
    matrix.receiveShadow = true;
    matrix.castShadow = true;
    matrix.userData.isPedestal = true;
    easel.add(matrix);

    // High-contrast light-beige fossil relief bone materials (pop sharply off the dark charcoal slate!)
    const ichthyoBoneMat = new THREE.MeshStandardMaterial({
      color: 0xf7edd5,
      map: boneTex.map,
      bumpMap: boneTex.bumpMap,
      bumpScale: 0.06,
      roughness: 0.82,
      metalness: 0.04
    });
    const ichthyoBoneAccentMat = new THREE.MeshStandardMaterial({
      color: 0xdcc498,
      map: boneTex.map,
      bumpMap: boneTex.bumpMap,
      bumpScale: 0.07,
      roughness: 0.86,
      metalness: 0.04
    });
    const toothIvoryMat = new THREE.MeshStandardMaterial({
      color: 0xfff8e6,
      roughness: 0.42,
      metalness: 0.05
    });

    // 24 articulated spine vertebrae in crisp relief along +Z face of slab, bending downward into tail fluke!
    const vertGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.068, 8);
    const spineGeo = new THREE.BoxGeometry(0.024, 0.095, 0.034);
    for (let i = 0; i < 24; i++) {
      const t = i / 23;
      const x = -1.26 + t * 1.84;
      const tailBend = i < 7 ? -Math.pow((7 - i) / 7, 1.55) * 0.38 : 0;
      const y = 0.08 + Math.sin(t * Math.PI) * 0.14 + tailBend;
      const s = 0.42 + Math.sin(t * Math.PI) * 0.68;

      const vMesh = new THREE.Mesh(vertGeo, i % 3 === 0 ? ichthyoBoneAccentMat : ichthyoBoneMat);
      vMesh.position.set(x, y, 0.115);
      vMesh.rotation.z = Math.PI / 2 + (i < 7 ? 0.42 : 0);
      vMesh.scale.set(s, 1.0, s * 0.85);
      vMesh.castShadow = true;
      easel.add(vMesh);

      const nSpine = new THREE.Mesh(spineGeo, ichthyoBoneAccentMat);
      nSpine.position.set(x - 0.01, y + 0.062 * s, 0.105);
      nSpine.rotation.z = i < 7 ? 0.48 : 0.16;
      nSpine.scale.set(1, s * 1.15, 1);
      easel.add(nSpine);

      // Ventral chevron bones along the downturned caudal tail
      if (i >= 1 && i <= 7) {
        const chev = new THREE.Mesh(spineGeo, ichthyoBoneMat);
        chev.position.set(x + 0.01, y - 0.055 * s, 0.102);
        chev.rotation.z = -0.35;
        chev.scale.set(0.85, s * 0.95, 0.85);
        easel.add(chev);
      }
    }

    // 13 slender curved ribs sweeping cleanly downward across the dark charcoal slate in bold relief
    const ribGeo = new THREE.TorusGeometry(1, 0.044, 6, 12, Math.PI * 0.62);
    for (let i = 0; i < 13; i++) {
      const t = i / 12;
      const x = -0.44 + t * 0.92;
      const spineY = 0.13 + Math.sin(((x + 1.26) / 1.84) * Math.PI) * 0.13;
      const ribR = 0.17 + Math.sin(t * Math.PI) * 0.21;
      const rib = new THREE.Mesh(ribGeo, i % 2 === 0 ? ichthyoBoneMat : ichthyoBoneAccentMat);
      rib.scale.set(ribR * 0.62, ribR * 1.12, ribR * 0.55);
      rib.position.set(x - ribR * 0.2, spineY - ribR * 0.68, 0.115);
      rib.rotation.z = -0.45;
      rib.rotation.y = 0.22;
      rib.castShadow = true;
      easel.add(rib);
    }

    // Iconic Elongated Ichthyosaur Skull in crisp side-profile relief (prominent sclerotic eye ring + teeth row!)
    const skull = new THREE.Group();
    skull.position.set(0.66, 0.12, 0.12);

    // Sculpted cranium, cheek arch & rear skull frame
    const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.12), ichthyoBoneMat);
    cranium.position.set(0.02, 0.02, 0);
    cranium.castShadow = true;
    const nasalBridge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.1), ichthyoBoneAccentMat);
    nasalBridge.position.set(0.18, 0.08, 0.005);
    nasalBridge.rotation.z = -0.18;

    // Elongated upper & lower rostrum jaws slightly ajar so teeth silhouette crisply against dark slate!
    const upperJaw = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.78, 7), ichthyoBoneMat);
    upperJaw.rotation.z = -Math.PI / 2 - 0.04;
    upperJaw.scale.set(1.0, 1.0, 0.65);
    upperJaw.position.set(0.46, 0.055, 0.01);
    upperJaw.castShadow = true;

    const lowerJaw = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.76, 7), ichthyoBoneAccentMat);
    lowerJaw.rotation.z = -Math.PI / 2 + 0.12;
    lowerJaw.scale.set(1.0, 1.0, 0.62);
    lowerJaw.position.set(0.45, -0.095, 0.01);
    lowerJaw.castShadow = true;
    skull.add(cranium, nasalBridge, upperJaw, lowerJaw);

    // Prominent row of small sharp conical teeth along both upper and lower rostrum margins!
    const ichthyoToothGeo = new THREE.ConeGeometry(0.018, 0.068, 5);
    for (let i = 0; i < 14; i++) {
      const tx = 0.16 + i * 0.046;
      const frac = i / 13;
      const upperTooth = new THREE.Mesh(ichthyoToothGeo, toothIvoryMat);
      upperTooth.rotation.x = Math.PI;
      upperTooth.rotation.z = 0.06;
      upperTooth.scale.setScalar(1.05 - frac * 0.35);
      upperTooth.position.set(tx, 0.012 - frac * 0.012, 0.036);
      skull.add(upperTooth);

      if (i < 12) {
        const lowerTooth = new THREE.Mesh(ichthyoToothGeo, toothIvoryMat);
        lowerTooth.rotation.z = -0.08;
        lowerTooth.scale.setScalar(0.95 - frac * 0.32);
        lowerTooth.position.set(tx + 0.022, -0.052 + frac * 0.035, 0.036);
        skull.add(lowerTooth);
      }
    }

    // Signature Giant Segmented Sclerotic Eye Ring around dark recessed orbit (unmistakable fossil hallmark!)
    const orbitDark = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.04, 16), socketDarkMat);
    orbitDark.rotation.x = Math.PI / 2;
    orbitDark.position.set(0.04, 0.025, 0.058);
    skull.add(orbitDark);

    const sclRingOuter = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.024, 8, 18), toothIvoryMat);
    sclRingOuter.position.set(0.04, 0.025, 0.078);
    skull.add(sclRingOuter);

    // 12 individual overlapping bony sclerotic plates radiating around the eye aperture
    const sclPlateGeo = new THREE.BoxGeometry(0.036, 0.018, 0.018);
    for (let p = 0; p < 12; p++) {
      const a = (p / 12) * Math.PI * 2;
      const pl = new THREE.Mesh(sclPlateGeo, p % 2 === 0 ? ichthyoBoneMat : ichthyoBoneAccentMat);
      pl.position.set(0.04 + Math.cos(a) * 0.095, 0.025 + Math.sin(a) * 0.095, 0.088);
      pl.rotation.z = a;
      skull.add(pl);
    }
    // Central dark pupil aperture inside the sclerotic ring
    const pupilHole = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.02, 12), socketDarkMat);
    pupilHole.rotation.x = Math.PI / 2;
    pupilHole.position.set(0.04, 0.025, 0.082);
    skull.add(pupilHole);

    easel.add(skull);

    // Dense Polygonal Mosaic Fore-Paddle & Hind-Paddle Flippers splayed cleanly across lower slate
    const phalanxGeo = new THREE.CylinderGeometry(0.034, 0.036, 0.036, 6);
    const buildMosaicPaddle = (px, py, rows, cols, scale = 1.0, tiltZ = -0.35) => {
      const paddle = new THREE.Group();
      paddle.position.set(px, py, 0.11);
      paddle.rotation.z = tiltZ;
      for (let row = 0; row < rows; row++) {
        const rowCols = Math.max(2, cols - Math.floor(row / 2));
        for (let col = 0; col < rowCols; col++) {
          const ph = new THREE.Mesh(phalanxGeo, row === 0 ? ichthyoBoneAccentMat : ichthyoBoneMat);
          ph.rotation.x = Math.PI / 2;
          const sc = scale * (1.05 - row * 0.12);
          ph.scale.set(sc, 1, sc);
          ph.position.set((col - (rowCols - 1) / 2) * 0.072 * scale, -row * 0.076 * scale, 0);
          paddle.add(ph);
        }
      }
      easel.add(paddle);
    };
    // Large pectoral fore-paddle & smaller pelvic hind-paddle
    buildMosaicPaddle(0.36, -0.06, 5, 4, 1.0, -0.28);
    buildMosaicPaddle(-0.46, -0.1, 3, 3, 0.78, -0.4);

    parent.add(g);
    addDisplayBoard(parent, ex, new THREE.Vector3(-2.65, 0, 1.05), 0.72, '#3b6d8c');
    addHotspotBeacon(parent, ex.id, 2.25);
  }

  // =========================================================================
  // 2. FOSSILS (Ammonite, Dragon Egg + Petrified Wood accent, Dragon Claw)
  // =========================================================================

  function buildAmmonite(parent, ex) {
    const topY = addStandardPedestal(parent, 1.75, 0.95, 1.4, true, 1.15, true);

    // Dark slate rock base & brass cradle (marked isPedestal so coreBox = spiral ammonite shell only!)
    const baseG = new THREE.Group();
    baseG.userData.isPedestal = true;
    const rockBackMat = new THREE.MeshStandardMaterial({
      color: 0x48423a,
      map: stoneTex.map,
      bumpMap: stoneTex.bumpMap,
      bumpScale: 0.04,
      roughness: 0.94
    });
    const slabGeo = displaceRockyGeometry(new THREE.BoxGeometry(1.18, 0.14, 0.94, 8, 2, 6), 0.016, 5.2, 3.3);
    const slab = new THREE.Mesh(slabGeo, rockBackMat);
    slab.position.set(0, topY + 0.07, -0.02);
    slab.receiveShadow = true;
    baseG.add(slab);

    const cradle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.055, 0.24, 8), brassMat);
    cradle.position.set(0, topY + 0.16, -0.04);
    baseG.add(cradle);
    parent.add(baseG);

    const scannedAmmonite = loadedModels && loadedModels.get(ex.id);
    if (scannedAmmonite) {
      // Real Smithsonian Coiled Ammonite Fossil scan (ammonite-fossil.glb, CC0):
      // Raw bounds: 1.90m (X) x 1.81m (Y) x 1.04m (Z), upright spiral disc facing ±Z.
      prepareScannedModel(scannedAmmonite);
      scannedAmmonite.updateMatrixWorld(true);
      const rawBox = new THREE.Box3().setFromObject(scannedAmmonite);
      const rawSize = rawBox.getSize(new THREE.Vector3());
      const rawCenter = rawBox.getCenter(new THREE.Vector3());
      const scale = 0.88 / Math.max(rawSize.x, rawSize.y, 0.01);

      const ammoniteGroup = new THREE.Group();
      ammoniteGroup.position.set(0, topY + 0.14, 0.02);
      ammoniteGroup.rotation.y = 0.35;
      ammoniteGroup.rotation.x = -0.05;

      const inner = new THREE.Group();
      inner.scale.setScalar(scale);
      inner.position.set(-rawCenter.x * scale, -rawBox.min.y * scale, -rawCenter.z * scale);
      inner.add(scannedAmmonite);
      ammoniteGroup.add(inner);
      parent.add(ammoniteGroup);
      addClickHitProxy(parent, ammoniteGroup, ex.id);

      addDisplayBoard(parent, ex, new THREE.Vector3(-1.75, 0, 1.05), 0.25, '#9a6830');
      addHotspotBeacon(parent, ex.id, 2.45);
      return;
    }

    // Fallback: ONE CONTINUOUS SMOOTH PLANISPIRAL SHELL TUBE
    // Uses 240 segments along 2.85 tightly-coiled logarithmic whorls with 22 smooth rounded ribs (~11 segs/rib).
    function createContinuousPlanispiralGeometry() {
      const lengthSegs = 240;
      const radialSegs = 18;
      const totalTurns = 2.85;
      const positions = [];
      const uvs = [];
      const indices = [];

      for (let i = 0; i <= lengthSegs; i++) {
        const u = i / lengthSegs;
        const theta = u * Math.PI * 2 * totalTurns;
        // Tightly interlocking planar logarithmic spiral (adjacent whorls nest cleanly with zero gaps!)
        const k = 2.35;
        const centerR = 0.032 * Math.exp(u * k); // grows 0.032m -> 0.336m
        // Whorl tube radius chosen so outer whorl's inner wall meets previous whorl's outer wall cleanly
        const baseTubeR = 0.018 * Math.exp(u * k); // grows 0.018m -> 0.189m
        // Smooth continuous rounded radial ribs (22 ribs across 240 segs = 10.9 segs/rib -> zero aliasing!)
        const ribMod = 1.0 + 0.085 * Math.sin(u * Math.PI * 2 * 22);
        const rXY = baseTubeR * ribMod;
        const rZ = baseTubeR * 0.56 * ribMod; // flat coiled ammonite disc cross-section!

        const cx = Math.cos(theta) * centerR;
        const cy = Math.sin(theta) * centerR;
        const radX = Math.cos(theta);
        const radY = Math.sin(theta);

        for (let j = 0; j <= radialSegs; j++) {
          const v = j / radialSegs;
          const phi = v * Math.PI * 2;
          const cosP = Math.cos(phi);
          const sinP = Math.sin(phi);

          const vx = cx + radX * cosP * rXY;
          const vy = cy + radY * cosP * rXY;
          const vz = sinP * rZ;

          positions.push(vx, vy, vz);
          uvs.push(u * 2.8, v);
        }
      }

      // Verified outward-pointing CCW triangle winding for (tangent × radial = +Z)
      const stride = radialSegs + 1;
      for (let i = 0; i < lengthSegs; i++) {
        for (let j = 0; j < radialSegs; j++) {
          const a = i * stride + j;
          const b = (i + 1) * stride + j;
          const c = (i + 1) * stride + (j + 1);
          const d = i * stride + (j + 1);
          indices.push(a, d, b, b, d, c);
        }
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      return geo;
    }

    const ammoniteGroup = new THREE.Group();
    ammoniteGroup.position.set(0, topY + 0.58, 0.04);
    // Face cleanly toward the visitor's showcaseDir (+X/+Z) so the flat coiled spiral disc reads immediately!
    ammoniteGroup.rotation.y = 0.42;
    ammoniteGroup.rotation.x = -0.1;

    const spiralShell = new THREE.Mesh(createContinuousPlanispiralGeometry(), ammoniteMat);
    spiralShell.castShadow = true;
    ammoniteGroup.add(spiralShell);

    // Smooth central umbilicus whorl plug
    const umbilicus = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.04, 12), ammoniteRibMat);
    umbilicus.rotation.x = Math.PI / 2;
    ammoniteGroup.add(umbilicus);

    parent.add(ammoniteGroup);

    animatedHooks.push((t) => {
      ammoniteGroup.rotation.z = Math.sin(t * 0.5) * 0.04;
    });

    addDisplayBoard(parent, ex, new THREE.Vector3(-1.75, 0, 1.05), 0.25, '#9a6830');
    addHotspotBeacon(parent, ex.id, 2.45);
  }

  function buildDinoEgg(parent, ex) {
    const topY = addStandardPedestal(parent, 1.65, 0.9, 1.65, true, 0.98, true);

    // Rough vertex-displaced rocky nest matrix crater
    const nestGeo = displaceRockyGeometry(new THREE.CylinderGeometry(0.64, 0.74, 0.22, 16, 3), 0.026, 6.2, 4.4);
    const nest = new THREE.Mesh(nestGeo, rockMat);
    nest.position.y = topY + 0.1;
    nest.receiveShadow = true;
    parent.add(nest);

    // 7 rocky, uneven vertex-noise-displaced speckled fossil eggs!
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const eggGeo = displaceRockyGeometry(new THREE.SphereGeometry(0.145, 12, 10), 0.014, 9.5, i * 1.9 + 2);
      eggGeo.scale(0.84, 0.84, 1.48);
      const egg = new THREE.Mesh(eggGeo, eggMat);
      egg.position.set(Math.cos(a) * 0.34, topY + 0.25, Math.sin(a) * 0.34);
      egg.rotation.set(0.12, a + 0.42, 0.08);
      egg.castShadow = true;
      parent.add(egg);
    }
    const centerGeo = displaceRockyGeometry(new THREE.SphereGeometry(0.155, 12, 10), 0.015, 9.2, 14.5);
    centerGeo.scale(0.85, 0.9, 1.42);
    const centerEgg = new THREE.Mesh(centerGeo, eggMat);
    centerEgg.position.set(0, topY + 0.3, 0);
    centerEgg.castShadow = true;
    parent.add(centerEgg);

    // Petrified wood fossil cross-section companion specimen (growth rings & stone cracks!)
    const woodSliceGeo = displaceRockyGeometry(new THREE.CylinderGeometry(0.17, 0.19, 0.09, 14, 2), 0.012, 8.0, 9.2);
    const woodSlice = new THREE.Mesh(woodSliceGeo, [rockMat, petrifiedWoodMat, rockMat]);
    woodSlice.position.set(0.54, topY + 0.06, -0.52);
    woodSlice.rotation.y = 0.4;
    parent.add(woodSlice);

    addDisplayBoard(parent, ex, new THREE.Vector3(1.1, 0, 1.8), Math.PI / 2 - 0.25, '#8a6239');
    addHotspotBeacon(parent, ex.id, 2.25);
  }

  function buildDinoClaw(parent, ex) {
    const topY = addStandardPedestal(parent, 1.65, 0.9, 1.65, true, 1.05, true);

    // Uneven rock mounting block + brass museum armature rod
    const rockBaseGeo = displaceRockyGeometry(new THREE.CylinderGeometry(0.32, 0.38, 0.16, 12, 2), 0.022, 6.5, 8.8);
    const rockBase = new THREE.Mesh(rockBaseGeo, rockMat);
    rockBase.position.set(0, topY + 0.08, 0);
    parent.add(rockBase);

    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.28, 8), brassMat);
    stand.position.set(0, topY + 0.24, 0);
    parent.add(stand);

    // Dramatically curved 10-segment vertex-displaced rocky fossil osteological claw
    const clawGroup = new THREE.Group();
    clawGroup.position.set(0, topY + 0.44, 0);

    // Enlarged knuckle joint condyle base
    const baseGeo = displaceRockyGeometry(new THREE.SphereGeometry(0.145, 10, 8), 0.016, 8.5, 5.1);
    baseGeo.scale(0.88, 1.12, 0.78);
    const knuckle = new THREE.Mesh(baseGeo, clawMat);
    knuckle.position.set(-0.22, 0.32, 0);
    knuckle.castShadow = true;
    clawGroup.add(knuckle);

    const segCount = 10;
    for (let i = 0; i < segCount; i++) {
      const t = i / (segCount - 1);
      const r1 = 0.135 * Math.pow(1 - t * 0.88, 1.15);
      const r2 = Math.max(0.008, 0.135 * Math.pow(1 - (t + 0.11) * 0.88, 1.15));
      const ang = t * 1.62;
      const segGeo = displaceRockyGeometry(new THREE.CylinderGeometry(r2, r1, 0.125, 9, 2), 0.009 * (1 - t * 0.5), 11.0, i * 2.3);
      segGeo.scale(1.0, 1.0, 0.72); // laterally compressed blade profile
      const seg = new THREE.Mesh(segGeo, clawMat);
      seg.position.set(Math.sin(ang) * 0.48 - 0.22, Math.cos(ang) * 0.39 - 0.06, 0);
      seg.rotation.z = -ang - Math.PI / 2;
      seg.castShadow = true;
      clawGroup.add(seg);
    }
    parent.add(clawGroup);

    addDisplayBoard(parent, ex, new THREE.Vector3(-1.1, 0, 1.8), -Math.PI / 2 + 0.25, '#7d5634');
    addHotspotBeacon(parent, ex.id, 2.35);
  }

  // =========================================================================
  // 3. SEA LIFE (Loggerhead Sea Turtle Aquarium & Realistic Turtle Skull)
  // =========================================================================

  function buildTurtleSkull(parent, ex) {
    const topY = addStandardPedestal(parent, 1.55, 0.95, 1.45, true, 0.98, true);
    const skull = new THREE.Group();
    skull.position.set(0, topY + 0.36, 0);

    // Sculpted weathered bone cranial dome + cheek arches + lower mandible
    const domeGeo = displaceRockyGeometry(new THREE.SphereGeometry(0.32, 12, 10), 0.012, 7.0, 12.1);
    domeGeo.scale(1.12, 0.86, 1.24);
    const dome = new THREE.Mesh(domeGeo, boneMat);
    dome.castShadow = true;
    skull.add(dome);

    // Prominent hooked bony beak & lower jaw
    const upperBeak = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.38, 8), boneDarkMat);
    upperBeak.rotation.x = Math.PI / 2 + 0.26;
    upperBeak.position.set(0, -0.04, 0.36);
    const lowerJaw = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.32, 7), boneDarkMat);
    lowerJaw.rotation.x = Math.PI / 2 + 0.14;
    lowerJaw.position.set(0, -0.18, 0.28);
    skull.add(upperBeak, lowerJaw);

    // Recessed eye orbits with bony rims + central nostril opening
    for (const side of [-1, 1]) {
      const orbit = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 7), socketDarkMat);
      orbit.position.set(side * 0.22, 0.05, 0.21);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 6, 12), boneDarkMat);
      rim.rotation.y = side * 1.1;
      rim.position.set(side * 0.24, 0.05, 0.22);
      // Cheekbone zygomatic arch
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.28), boneMat);
      cheek.position.set(side * 0.31, -0.06, 0.04);
      skull.add(orbit, rim, cheek);
    }
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.055, 7, 6), socketDarkMat);
    nostril.position.set(0, 0.04, 0.42);
    skull.add(nostril);

    parent.add(skull);
    addDisplayBoard(parent, ex, new THREE.Vector3(1.75, 0, 1.0), -0.25, '#1e768a');
    addHotspotBeacon(parent, ex.id, 2.25);
  }

  function buildSeaTurtle(parent, ex) {
    // Circular Aquarium Reef Tank Base + Rippled Sand + Caustic Pattern + Crystal Water Volume
    // Marked isPedestal so coreBox measures the Sea Turtle itself!
    const tankG = new THREE.Group();
    tankG.userData.isPedestal = true;
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.52, 1.62, 0.52, 20),
      new THREE.MeshStandardMaterial({ color: 0x1a687a, roughness: 0.44, metalness: 0.1 })
    );
    base.position.y = 0.26;
    base.receiveShadow = true;
    tankG.add(base);

    const sandGeo = displaceRockyGeometry(new THREE.CylinderGeometry(1.42, 1.42, 0.12, 20, 2), 0.025, 4.0, 2.5);
    const sand = new THREE.Mesh(sandGeo, new THREE.MeshStandardMaterial({ color: 0xe2cc98, roughness: 0.92 }));
    sand.position.y = 0.54;
    sand.receiveShadow = true;
    tankG.add(sand);

    // Animated underwater light caustic layer shimmering over the sandy tank floor!
    const causticDisc = new THREE.Mesh(new THREE.CircleGeometry(1.39, 20), causticsMat);
    causticDisc.rotation.x = -Math.PI / 2;
    causticDisc.position.y = 0.62;
    tankG.add(causticDisc);

    const scannedTurtle = loadedModels && loadedModels.get(ex.id);
    if (scannedTurtle) {
      // Real Dundee Loggerhead Sea Turtle specimen scan (sea-turtle.glb, DUNUC 1506, CC BY 4.0):
      // Presented on the open round ocean-themed platform (without the opaque cyan water lid) so the
      // high-resolution specimen carapace texture & scutes read with full clarity from our high 3/4 view!
      const platformRim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.036, 8, 28), brassMat);
      platformRim.rotation.x = Math.PI / 2;
      platformRim.position.y = 0.56;
      tankG.add(platformRim);

      // Subtle dark-brass museum mount cradle supporting the specimen cleanly above the sandy platform
      const mountPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.3, 12), brassMat);
      mountPost.position.y = 0.72;
      tankG.add(mountPost);

      addShadowDisc(parent, 1.75, 1.75, true);

      // Perimeter reef coral accents around the circular sandy platform
      const coralColors = [0xd96153, 0xe8934f, 0x3f966a, 0xc75c78];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        const coralGeo = displaceRockyGeometry(new THREE.ConeGeometry(0.11, 0.34, 7, 3), 0.02, 9.0, i * 3.1);
        const coral = new THREE.Mesh(
          coralGeo,
          new THREE.MeshStandardMaterial({ color: coralColors[i % coralColors.length], roughness: 0.82 })
        );
        coral.position.set(Math.cos(a) * 1.12, 0.72, Math.sin(a) * 1.12);
        coral.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.16;
        tankG.add(coral);
      }
      parent.add(tankG);

      // Level the Dundee scan: align dorsal PCA normal (-0.321, 0.914, 0.250) -> +Y,
      // then yaw +135 deg (+0.75*PI) so the head faces +X (frontDir = (1, 0))!
      prepareScannedModel(scannedTurtle);
      const qLevel = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(-0.321, 0.914, 0.25).normalize(),
        new THREE.Vector3(0, 1, 0)
      );
      const qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI * 0.75);
      const leveled = new THREE.Group();
      leveled.quaternion.copy(qYaw).multiply(qLevel);
      leveled.add(scannedTurtle);
      leveled.updateMatrixWorld(true);

      // Tight vertex bounds in leveled space so Sketchfab child AABB rotation does not distort scale
      const tightBox = new THREE.Box3();
      const tv = new THREE.Vector3();
      leveled.traverse((o) => {
        if (!o.isMesh || !o.geometry?.attributes?.position) return;
        const pos = o.geometry.attributes.position;
        const stride = Math.max(1, Math.floor(pos.count / 1200));
        for (let i = 0; i < pos.count; i += stride) {
          tv.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
          tightBox.expandByPoint(tv);
        }
      });
      const tightSize = tightBox.getSize(new THREE.Vector3());
      const tightCenter = tightBox.getCenter(new THREE.Vector3());
      const scale = 1.75 / Math.max(tightSize.x, tightSize.z, 1);

      const turtleWrap = new THREE.Group();
      turtleWrap.position.set(0, 0.78, 0);
      const inner = new THREE.Group();
      inner.scale.setScalar(scale);
      inner.position.set(-tightCenter.x * scale, -tightBox.min.y * scale, -tightCenter.z * scale);
      inner.add(leveled);
      turtleWrap.add(inner);
      parent.add(turtleWrap);
      addClickHitProxy(parent, turtleWrap, ex.id);

      animatedHooks.push((t) => {
        causticsTex.offset.set(Math.sin(t * 0.35) * 0.14, t * 0.045);
      });

      addDisplayBoard(parent, ex, new THREE.Vector3(1.85, 0, 2.55), Math.PI / 2 - 0.3, '#1d7588');
      addHotspotBeacon(parent, ex.id, 2.35);
      return;
    }

    // Crystal translucent blue aquarium water volume + gentle shimmering top water surface + brass tank rim
    const waterVol = new THREE.Mesh(new THREE.CylinderGeometry(1.44, 1.44, 1.56, 20, 1, true), waterVolumeMat);
    waterVol.position.y = 1.34;
    tankG.add(waterVol);

    const waterTop = new THREE.Mesh(new THREE.CircleGeometry(1.43, 20), waterSurfaceMat);
    waterTop.rotation.x = -Math.PI / 2;
    waterTop.position.y = 2.12;
    tankG.add(waterTop);

    const tankRim = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.032, 8, 28), brassMat);
    tankRim.rotation.x = Math.PI / 2;
    tankRim.position.y = 2.13;
    tankG.add(tankRim);

    addShadowDisc(parent, 1.75, 1.75, true);

    // Textured coral branches & reef rocks inside tank
    const coralColors = [0xd96153, 0xe8934f, 0x3f966a, 0xc75c78];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      const coralGeo = displaceRockyGeometry(new THREE.ConeGeometry(0.13, 0.44, 7, 3), 0.025, 9.0, i * 3.1);
      const coral = new THREE.Mesh(
        coralGeo,
        new THREE.MeshStandardMaterial({ color: coralColors[i % coralColors.length], roughness: 0.82 })
      );
      coral.position.set(Math.cos(a) * 0.96, 0.78, Math.sin(a) * 0.96);
      coral.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.18;
      tankG.add(coral);
    }
    parent.add(tankG);

    // Realistic Loggerhead Sea Turtle (蠵龜) with Anatomical NOAA 5-Vertebral + 5-Pair Costal + Marginal Carapace!
    const turtle = new THREE.Group();
    turtle.position.set(0, 1.46, 0);
    turtle.rotation.y = Math.PI / 2;

    // Upper domed carapace with azimuthal-equidistant top-down UV projection (zero pole distortion,
    // mapping the 1024px NOAA 5-vertebral + 5-pair costal + 24-marginal texture cleanly across top, front & sides!)
    const domeR = 0.58;
    const rx = domeR * 0.94;
    const ry = domeR * 0.45;
    const rz = domeR * 1.2;
    const carapaceGeo = new THREE.SphereGeometry(domeR, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const cPos = carapaceGeo.attributes.position;
    const cUv = carapaceGeo.attributes.uv;
    for (let i = 0; i < cPos.count; i++) {
      const vx = cPos.getX(i);
      const vy = cPos.getY(i);
      const vz = cPos.getZ(i);
      const phi = Math.acos(THREE.MathUtils.clamp(vy / domeR, -1, 1));
      const rho = Math.min(1.0, phi / (Math.PI * 0.55));
      const horiz = Math.hypot(vx, vz);
      const dirX = horiz > 1e-5 ? vx / horiz : 0;
      const dirZ = horiz > 1e-5 ? vz / horiz : 0;
      // +Z is head -> v ≈ 0.985 -> top of Canvas (flipY=true), -Z is tail -> v ≈ 0.015 -> bottom of Canvas
      cUv.setXY(i, 0.5 + dirX * rho * 0.48, 0.5 + dirZ * rho * 0.485);
    }
    cUv.needsUpdate = true;

    const carapaceBase = new THREE.Mesh(carapaceGeo, turtleSeamBaseMat);
    carapaceBase.scale.set(0.94, 0.45, 1.2);
    carapaceBase.castShadow = true;
    turtle.add(carapaceBase);

    // Pale sandy-yellow plastron (underside shell) closing the bottom cleanly
    const plastronMat = new THREE.MeshStandardMaterial({ color: 0xe3cf9e, roughness: 0.74 });
    const plastron = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.44, 0.07, 20), plastronMat);
    plastron.scale.set(1.0, 1.0, 1.24);
    plastron.position.y = -0.06;
    turtle.add(plastron);

    // 3D Raised Scute Plates aligned 1:1 with the NOAA 5-Vertebral + 5-Pair Costal texture layout!
    const scuteRimGeo = new THREE.CylinderGeometry(0.112, 0.132, 0.028, 6);
    const scuteTopGeo = new THREE.CylinderGeometry(0.068, 0.106, 0.036, 6);
    const upVec = new THREE.Vector3(0, 1, 0);

    function placeDomeScute(xNorm, zNorm, scaleX, scaleZ, mat) {
      const rho = Math.hypot(xNorm, zNorm);
      const phi = rho * Math.PI * 0.55;
      const dirX = rho > 1e-5 ? xNorm / rho : 0;
      const dirZ = rho > 1e-5 ? zNorm / rho : 0;

      const px = rx * Math.sin(phi) * dirX;
      const py = ry * Math.cos(phi);
      const pz = rz * Math.sin(phi) * dirZ;

      const normal = new THREE.Vector3(px / (rx * rx), py / (ry * ry), pz / (rz * rz)).normalize();
      const sg = new THREE.Group();
      sg.position.set(px, py, pz);
      sg.quaternion.setFromUnitVectors(upVec, normal);
      sg.scale.set(scaleX, 1, scaleZ);

      const darkRim = new THREE.Mesh(scuteRimGeo, socketDarkMat);
      darkRim.position.y = -0.002;
      const plate = new THREE.Mesh(scuteTopGeo, mat);
      plate.position.y = 0.008;
      plate.castShadow = true;
      sg.add(darkRim, plate);
      turtle.add(sg);
    }

    // 5 Central Vertebral Scutes (V1–V5) along the midline — tinted warmer/lighter so the 3 rows read at a glance!
    const vertebralSpecs = [
      { z: 0.655, sx: 0.92, sz: 0.88 },
      { z: 0.336, sx: 1.02, sz: 1.02 },
      { z: 0.0, sx: 1.08, sz: 1.05 },
      { z: -0.336, sx: 1.02, sz: 1.02 },
      { z: -0.655, sx: 0.85, sz: 0.86 }
    ];
    for (let i = 0; i < vertebralSpecs.length; i++) {
      const v = vertebralSpecs[i];
      placeDomeScute(0, v.z, v.sx, v.sz, turtleVertebralMat);
    }

    // 5 Pairs of Lateral Costal Scutes (C1–C5 Left & Right = 10 costals) in deeper reddish-chestnut brown!
    const costalSpecs = [
      { z: 0.58, x: 0.41, sx: 0.88, sz: 0.82 },
      { z: 0.31, x: 0.52, sx: 1.04, sz: 0.96 },
      { z: 0.0, x: 0.55, sx: 1.08, sz: 0.98 },
      { z: -0.31, x: 0.51, sx: 1.0, sz: 0.94 },
      { z: -0.58, x: 0.38, sx: 0.84, sz: 0.8 }
    ];
    for (const side of [-1, 1]) {
      for (let i = 0; i < costalSpecs.length; i++) {
        const c = costalSpecs[i];
        placeDomeScute(side * c.x, c.z, c.sx, c.sz, turtleScuteMats[(i + (side > 0 ? 0 : 1)) % 3]);
      }
    }

    // 20 Distinct Beveled Marginal Rim Scutes ringing the lower carapace skirt
    const margGeo = new THREE.BoxGeometry(0.088, 0.042, 0.075);
    const margRimGeo = new THREE.BoxGeometry(0.102, 0.032, 0.086);
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const mg = new THREE.Group();
      mg.position.set(Math.sin(a) * (rx * 1.0), 0.005, Math.cos(a) * (rz * 1.0));
      mg.rotation.y = a;
      const rim = new THREE.Mesh(margRimGeo, socketDarkMat);
      rim.position.y = -0.006;
      const plate = new THREE.Mesh(margGeo, turtleScuteMats[i % 3]);
      plate.position.y = 0.006;
      mg.add(rim, plate);
      turtle.add(mg);
    }

    // Sculpted Textured Loggerhead Head (neck folds, armored crown plate, hooked beak, dark mouth line & eyelids!)
    const head = new THREE.Group();
    head.position.set(0, -0.02, 0.78);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.22, 8), turtleSkinMat);
    neck.rotation.x = Math.PI / 2;
    neck.position.set(0, -0.01, -0.06);

    const skullMesh = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), turtleSkinMat);
    skullMesh.scale.set(0.95, 0.82, 1.15);
    skullMesh.position.set(0, 0.01, 0.1);

    // Armored dorsal head scale plate
    const crownPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.04, 6), turtleScuteMats[0]);
    crownPlate.position.set(0, 0.15, 0.1);

    // Sculpted hooked upper beak, lower jaw, and dark recessed mouth line!
    const upperBeak = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.18, 7), turtleRimMat);
    upperBeak.scale.set(1.0, 1.0, 0.65);
    upperBeak.rotation.x = Math.PI / 2 + 0.25;
    upperBeak.position.set(0, 0.0, 0.3);

    const mouthLine = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.022, 0.18), socketDarkMat);
    mouthLine.position.set(0, -0.048, 0.25);

    const lowerJaw = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.15, 7), turtleSkinMat);
    lowerJaw.scale.set(1.0, 1.0, 0.55);
    lowerJaw.rotation.x = Math.PI / 2 + 0.08;
    lowerJaw.position.set(0, -0.075, 0.27);
    head.add(neck, skullMesh, crownPlate, upperBeak, mouthLine, lowerJaw);

    // Sculpted eyelids + amber iris ring + glossy black pupil
    const irisMat = new THREE.MeshStandardMaterial({ color: 0x8f5b22, roughness: 0.3 });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0d0d0d, roughness: 0.08, metalness: 0.25 });
    for (const s of [-1, 1]) {
      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 7), turtleSkinMat);
      lid.scale.set(0.85, 0.72, 1.15);
      lid.position.set(s * 0.14, 0.062, 0.19);
      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 7), irisMat);
      iris.position.set(s * 0.145, 0.045, 0.2);
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.026, 7, 7), pupilMat);
      pupil.position.set(s * 0.165, 0.045, 0.215);
      head.add(lid, iris, pupil);
    }
    turtle.add(head);

    // Tapered Sculpted Hydrofoil Paddle Front Flippers with Leading-Edge Scales (NO flat plain strips!)
    const flipperShape = new THREE.Shape();
    flipperShape.moveTo(0, -0.13);
    flipperShape.quadraticCurveTo(0.32, -0.15, 0.62, -0.08);
    flipperShape.quadraticCurveTo(0.86, -0.02, 0.94, 0.03);
    flipperShape.quadraticCurveTo(0.74, 0.14, 0.36, 0.16);
    flipperShape.quadraticCurveTo(0.12, 0.15, 0, 0.12);
    flipperShape.closePath();
    const flipperGeo = new THREE.ExtrudeGeometry(flipperShape, {
      depth: 0.048,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.016,
      bevelSegments: 2
    });
    // Taper thickness toward flipper tip & give gentle downward paddle arch
    const fp = flipperGeo.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const fx = fp.getX(i);
      const fz = fp.getZ(i) - 0.024;
      const t = Math.max(0, Math.min(1, fx / 0.94));
      fp.setZ(i, fz * (1.15 - t * 0.65) - t * t * 0.08);
    }
    fp.needsUpdate = true;
    flipperGeo.computeVertexNormals();

    const flippers = [];
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(s * 0.44, -0.05, 0.38);
      const fin = new THREE.Mesh(flipperGeo, turtleSkinMat);
      fin.rotation.x = Math.PI / 2;
      if (s < 0) fin.scale.x = -1;
      fin.rotation.z = -s * 0.34;
      fin.castShadow = true;
      pivot.add(fin);

      // Raised dark keratin scale nodules along flipper leading edge
      for (let k = 0; k < 4; k++) {
        const sc = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.07), turtleScuteMats[2]);
        sc.position.set(s * (0.18 + k * 0.17), 0.02, 0.11 - k * 0.055);
        sc.rotation.y = -s * 0.34;
        pivot.add(sc);
      }
      turtle.add(pivot);
      flippers.push({ pivot, side: s });
    }
    // Tapered hind flippers
    for (const s of [-1, 1]) {
      const hind = new THREE.Mesh(flipperGeo, turtleSkinMat);
      hind.scale.set(s * 0.45, 0.55, 0.75);
      hind.rotation.x = Math.PI / 2;
      hind.rotation.z = s * 0.65;
      hind.position.set(s * 0.28, -0.08, -0.62);
      turtle.add(hind);
    }
    parent.add(turtle);

    animatedHooks.push((t) => {
      turtle.position.y = 1.46 + Math.sin(t * 1.8) * 0.08;
      turtle.rotation.x = Math.sin(t * 1.8) * 0.05;
      for (const f of flippers) {
        f.pivot.rotation.z = f.side * Math.sin(t * 2.4) * 0.22;
      }
      // Subtle animated water caustic shimmer & water surface ripple
      causticsTex.offset.set(Math.sin(t * 0.35) * 0.14, t * 0.045);
      waterTop.position.y = 2.12 + Math.sin(t * 2.2) * 0.012;
      waterSurfaceMat.opacity = 0.4 + Math.sin(t * 2.8) * 0.06;
    });

    addDisplayBoard(parent, ex, new THREE.Vector3(1.85, 0, 2.55), Math.PI / 2 - 0.3, '#1d7588');
    addHotspotBeacon(parent, ex.id, 2.45);
  }

  function buildOceanGuard(parent, ex) {
    const standL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.4, 0.28), greenTrimMat);
    standL.position.set(-1.35, 1.2, 0);
    standL.castShadow = true;
    const standR = standL.clone();
    standR.position.x = 1.35;
    parent.add(standL, standR);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(2.85, 1.9, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x1b6d82, roughness: 0.48 })
    );
    frame.position.set(0, 1.62, 0);
    frame.castShadow = true;
    parent.add(frame);

    const tex = makeExhibitBoardTexture({
      badge: 'X2 海龜救援 · 海洋守護展板',
      title: '守護大海，拯救海龜！',
      lines: [
        '減少即棄塑膠：自備環保袋與水樽',
        '海灘郊遊後「自己垃圾自己帶走」',
        '不購買玳瑁或海龜製品，支持海洋保育'
      ],
      funFact: '每年有大量海洋生物因誤食飄浮膠袋而受傷，我們的小習慣能帶來大改變！',
      themeColor: '#1a758a'
    });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 1.72), new THREE.MeshBasicMaterial({ map: tex }));
    face.position.set(0, 1.62, 0.08);
    parent.add(face);
    addShadowDisc(parent, 1.65, 0.65);
    addHotspotBeacon(parent, ex.id, 2.95);
  }

  function buildInsects(parent, ex) {
    const topY = addStandardPedestal(parent, 1.9, 0.92, 1.25, true, 1.0);
    // Magnified Butterfly with layered veined wings + Iridescent Rhinoceros Beetle
    const bfly = new THREE.Group();
    bfly.position.set(-0.42, topY + 0.46, 0);
    const bBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.048, 0.42, 8),
      new THREE.MeshStandardMaterial({ color: 0x262322, roughness: 0.65 })
    );
    bBody.rotation.x = Math.PI / 2;
    bfly.add(bBody);
    const wingMat = new THREE.MeshStandardMaterial({ color: 0xf08c2e, roughness: 0.48, side: THREE.DoubleSide });
    const wingMat2 = new THREE.MeshStandardMaterial({ color: 0xffc84d, roughness: 0.45, side: THREE.DoubleSide });
    for (const s of [-1, 1]) {
      const upperW = new THREE.Mesh(new THREE.CircleGeometry(0.27, 8), wingMat);
      upperW.position.set(s * 0.24, 0.06, 0.06);
      upperW.rotation.x = -Math.PI / 2 + 0.3;
      upperW.rotation.y = s * 0.35;
      const lowerW = new THREE.Mesh(new THREE.CircleGeometry(0.19, 8), wingMat2);
      lowerW.position.set(s * 0.18, 0.04, -0.14);
      lowerW.rotation.x = -Math.PI / 2 + 0.3;
      bfly.add(upperW, lowerW);
    }
    parent.add(bfly);

    // Glossy iridescent Rhinoceros Beetle (獨角仙) with segmented pronotum, elytra & 6 jointed legs
    const beetle = new THREE.Group();
    beetle.position.set(0.42, topY + 0.24, 0);
    const chitinMat = new THREE.MeshStandardMaterial({ color: 0x452418, roughness: 0.22, metalness: 0.28 });
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), chitinMat);
    shell.scale.set(0.86, 0.72, 1.36);
    const pronotum = new THREE.Mesh(new THREE.SphereGeometry(0.16, 9, 7), chitinMat);
    pronotum.position.set(0, 0.03, 0.22);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.3, 7), chitinMat);
    horn.position.set(0, 0.14, 0.38);
    horn.rotation.x = 0.62;
    beetle.add(shell, pronotum, horn);
    const legMat = new THREE.MeshStandardMaterial({ color: 0x2b170f, roughness: 0.45 });
    for (const s of [-1, 1]) {
      for (const lz of [-0.16, 0, 0.16]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.028, 0.028), legMat);
        leg.position.set(s * 0.22, -0.08, lz);
        leg.rotation.z = -s * 0.4;
        beetle.add(leg);
      }
    }
    parent.add(beetle);

    addDisplayBoard(parent, ex, new THREE.Vector3(0, 0, -1.25), Math.PI, '#9e5d1e');
    addHotspotBeacon(parent, ex.id, 2.35);
  }

  function buildTaxonomy(parent, ex) {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.0, 1.7), woodPedestalMat);
    cab.position.y = 1.0;
    cab.castShadow = true;
    cab.receiveShadow = true;
    parent.add(cab);
    const inner = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.72, 1.56), creamPedestalMat);
    inner.position.set(0.1, 1.02, 0);
    parent.add(inner);

    const figs = [
      { y: 1.48, z: -0.38, color: 0x2f90b8 },
      { y: 1.48, z: 0.38, color: 0xe69f3a },
      { y: 0.76, z: -0.38, color: 0x4b9454 },
      { y: 0.76, z: 0.38, color: 0x9c6d49 }
    ];
    for (const f of figs) {
      const m = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.2, 1),
        new THREE.MeshStandardMaterial({ color: f.color, roughness: 0.55 })
      );
      m.position.set(0.65, f.y, f.z);
      parent.add(m);
    }
    addShadowDisc(parent, 1.2);
    addDisplayBoard(parent, ex, new THREE.Vector3(1.5, 0, -0.5), Math.PI / 2, '#3b6d54');
    addHotspotBeacon(parent, ex.id, 2.45);
  }

  // =========================================================================
  // 4. PLANTS (Veined Hibiscus Leaf, Layered Hibiscus Flower, Multi-Ring Pine Cone)
  // =========================================================================

  function buildHibiscusLeaf(parent, ex) {
    const topY = addStandardPedestal(parent, 1.65, 0.9, 1.45, false, 0, true);
    const leafGroup = new THREE.Group();
    leafGroup.position.set(0, topY + 0.56, 0);

    // Tapered botanical woody stem + petiole
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x3b783e, roughness: 0.68 });
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.052, 0.62, 8), stemMat);
    stem.position.y = -0.32;
    stem.castShadow = true;
    leafGroup.add(stem);

    // Sculpted Serrated Hibiscus Leaf Blade with UV-mapped veined botanical Canvas texture!
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, -0.46);
    leafShape.quadraticCurveTo(0.46, -0.22, 0.4, 0.12);
    leafShape.lineTo(0.46, 0.2);
    leafShape.lineTo(0.34, 0.28);
    leafShape.lineTo(0.38, 0.38);
    leafShape.lineTo(0.24, 0.46);
    leafShape.lineTo(0.22, 0.54);
    leafShape.lineTo(0, 0.66);
    leafShape.lineTo(-0.22, 0.54);
    leafShape.lineTo(-0.24, 0.46);
    leafShape.lineTo(-0.38, 0.38);
    leafShape.lineTo(-0.34, 0.28);
    leafShape.lineTo(-0.46, 0.2);
    leafShape.lineTo(-0.4, 0.12);
    leafShape.quadraticCurveTo(-0.46, -0.22, 0, -0.46);

    const bladeGeo = new THREE.ExtrudeGeometry(leafShape, {
      depth: 0.035,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2
    });
    // Normalize UVs cleanly into [0,1] so the Canvas midrib & lateral veins align right down the leaf!
    const posAttr = bladeGeo.attributes.position;
    const uvAttr = bladeGeo.attributes.uv;
    for (let i = 0; i < posAttr.count; i++) {
      const px = posAttr.getX(i);
      const py = posAttr.getY(i);
      const pz = posAttr.getZ(i);
      // Gentle natural upward cup curve across blade width
      const cupZ = pz + Math.abs(px) * 0.14 - py * py * 0.06;
      posAttr.setZ(i, cupZ);
      uvAttr.setXY(i, (px + 0.48) / 0.96, (py + 0.48) / 1.16);
    }
    posAttr.needsUpdate = true;
    uvAttr.needsUpdate = true;
    bladeGeo.computeVertexNormals();

    const blade = new THREE.Mesh(bladeGeo, leafMat);
    blade.position.set(0, 0.14, -0.02);
    blade.rotation.x = -0.28;
    blade.castShadow = true;
    leafGroup.add(blade);

    // Raised 3D botanical midrib & 5 pairs of branching lateral vein ribs for clear depth at 3m!
    const veinMat = new THREE.MeshStandardMaterial({ color: 0xbef578, roughness: 0.48 });
    const midVein = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.024, 0.98, 6), veinMat);
    midVein.position.set(0, 0.18, 0.028);
    midVein.rotation.x = -0.28;
    leafGroup.add(midVein);

    for (let i = 0; i < 5; i++) {
      const vy = -0.18 + i * 0.17;
      const vLen = 0.34 - i * 0.045;
      for (const side of [-1, 1]) {
        const latVein = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.011, vLen, 5), veinMat);
        latVein.position.set(side * vLen * 0.42, vy + 0.18, 0.032 - (vy + 0.18) * 0.27);
        latVein.rotation.z = -side * 0.88;
        latVein.rotation.x = -0.28;
        leafGroup.add(latVein);
      }
    }

    parent.add(leafGroup);
    addDisplayBoard(parent, ex, new THREE.Vector3(-1.75, 0, 1.0), 0.25, '#2e7d47');
    addHotspotBeacon(parent, ex.id, 2.35);
  }

  function buildHibiscusFlower(parent, ex) {
    // Terracotta botanical planter + textured organic soil (marked isPedestal so coreBox = flower & foliage!)
    const planterG = new THREE.Group();
    planterG.userData.isPedestal = true;
    const planter = new THREE.Mesh(
      new THREE.CylinderGeometry(1.32, 1.42, 0.68, 20),
      new THREE.MeshStandardMaterial({ color: 0xb96844, roughness: 0.84 })
    );
    planter.position.y = 0.34;
    planter.castShadow = true;
    planter.receiveShadow = true;
    planterG.add(planter);

    const soilGeo = displaceRockyGeometry(new THREE.CylinderGeometry(1.22, 1.22, 0.09, 16, 2), 0.02, 6.0, 5.2);
    const soil = new THREE.Mesh(soilGeo, new THREE.MeshStandardMaterial({ color: 0x4d3624, map: stoneTex.map, roughness: 0.95 }));
    soil.position.y = 0.68;
    planterG.add(soil);
    parent.add(planterG);
    addShadowDisc(parent, 1.55, 1.55, true);

    // Woody stem + veined serrated foliage collar
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.11, 1.18, 8),
      new THREE.MeshStandardMaterial({ color: 0x3b783e, roughness: 0.72 })
    );
    stem.position.y = 1.22;
    stem.castShadow = true;
    parent.add(stem);

    const foliageGeo = new THREE.PlaneGeometry(0.62, 0.84, 5, 5);
    const fPos = foliageGeo.attributes.position;
    for (let i = 0; i < fPos.count; i++) {
      const fx = fPos.getX(i);
      const fy = fPos.getY(i);
      const t = (fy + 0.42) / 0.84;
      const taper = Math.sin(t * Math.PI * 0.92 + 0.12);
      fPos.setX(i, fx * taper);
      fPos.setZ(i, -fy * fy * 0.26 + Math.abs(fx) * 0.1);
    }
    fPos.needsUpdate = true;
    foliageGeo.computeVertexNormals();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const lf = new THREE.Mesh(foliageGeo, leafMat);
      lf.position.set(Math.cos(a) * 0.58, 1.2 + (i % 2) * 0.12, Math.sin(a) * 0.58);
      // Angled ~42° outward so the bright veined upper faces read clearly to visitors!
      lf.rotation.set(-0.62, -a + Math.PI / 2, 0);
      lf.castShadow = true;
      parent.add(lf);
    }

    // Layered Hibiscus Blossom: TWO clearly distinct ruffled rounded-fan petal layers + curved staminal column!
    const blossom = new THREE.Group();
    blossom.position.set(-0.1, 1.94, 0);
    blossom.rotation.z = 0.55;

    // Green calyx sepals underneath blossom
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      const sepal = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 5), leafMat);
      sepal.position.set(Math.cos(a) * 0.18, -0.1, Math.sin(a) * 0.18);
      sepal.rotation.z = -Math.cos(a) * 1.1;
      sepal.rotation.x = Math.sin(a) * 1.1;
      blossom.add(sepal);
    }

    // Wide rounded-fan ruffled hibiscus petal geometry (NOT pointed stars — true broad overlapping hibiscus petals!)
    const petalGeo = new THREE.PlaneGeometry(0.76, 0.78, 10, 8);
    const pAttr = petalGeo.attributes.position;
    for (let i = 0; i < pAttr.count; i++) {
      const px = pAttr.getX(i);
      const py = pAttr.getY(i) + 0.39; // pivot at throat base (y: 0..0.78)
      const t = py / 0.78;
      // Broad rounded heart-fan silhouette widening generously toward scalloped outer edge
      const widthEnvelope = 0.16 + Math.pow(Math.sin(t * Math.PI * 0.72), 0.75) * 1.08;
      const fanX = px * widthEnvelope;
      // Ruffled wavy petal margin + deep natural cup curvature
      const ruffle = Math.sin((px / 0.38) * Math.PI * 2.5) * 0.048 * t * t;
      const cupZ = Math.sin(t * Math.PI * 0.8) * 0.18 - t * t * 0.15 + ruffle;
      pAttr.setXYZ(i, fanX, py, cupZ);
    }
    pAttr.needsUpdate = true;
    petalGeo.computeVertexNormals();

    // Outer layer: 5 wide overlapping deep-crimson-throated petals splayed open
    // Inner layer: 5 offset brighter rose-coral cupped petals clearly raised above outer layer!
    for (let layer = 0; layer < 2; layer++) {
      const mat = layer === 0 ? petalMat : innerPetalMat;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + layer * 0.628;
        const pPivot = new THREE.Group();
        pPivot.rotation.y = a;
        const petal = new THREE.Mesh(petalGeo, mat);
        petal.position.y = layer * 0.06;
        petal.rotation.x = layer === 0 ? 1.16 : 0.74;
        petal.scale.setScalar(layer === 0 ? 1.08 : 0.78);
        petal.castShadow = true;
        pPivot.add(petal);
        blossom.add(pPivot);
      }
    }

    // Gracefully CURVED tapering crimson-to-cream staminal column (NOT a straight yellow cylinder!)
    const colCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.0, 0),
      new THREE.Vector3(0.03, 0.32, 0.02),
      new THREE.Vector3(0.09, 0.66, 0.05),
      new THREE.Vector3(0.14, 0.94, 0.06)
    ]);
    const stamenCol = new THREE.Mesh(
      new THREE.TubeGeometry(colCurve, 14, 0.034, 8, false),
      new THREE.MeshStandardMaterial({ color: 0xd93250, roughness: 0.42 })
    );
    blossom.add(stamenCol);

    // Lush bushy cluster of 28 golden pollen anthers on delicate radiating filaments along upper third!
    const antherMat = new THREE.MeshStandardMaterial({
      color: 0xffc824,
      roughness: 0.48,
      emissive: 0x4a2e00,
      emissiveIntensity: 0.25
    });
    const filMat = new THREE.MeshStandardMaterial({ color: 0xf7b8c4, roughness: 0.5 });
    const antherGeo = new THREE.SphereGeometry(0.032, 7, 6);
    const filGeo = new THREE.CylinderGeometry(0.005, 0.006, 0.095, 5);
    for (let i = 0; i < 28; i++) {
      const t = 0.52 + (i / 27) * 0.42;
      const pt = colCurve.getPoint(t);
      const a = i * 2.39996;
      const fil = new THREE.Mesh(filGeo, filMat);
      fil.position.set(pt.x + Math.cos(a) * 0.048, pt.y, pt.z + Math.sin(a) * 0.048);
      fil.rotation.z = -Math.cos(a) * 1.1;
      fil.rotation.x = Math.sin(a) * 1.1;
      const anther = new THREE.Mesh(antherGeo, antherMat);
      anther.scale.set(1.25, 0.85, 0.85);
      anther.position.set(pt.x + Math.cos(a) * 0.092, pt.y + 0.015, pt.z + Math.sin(a) * 0.092);
      blossom.add(fil, anther);
    }

    // 5 velvety deep-crimson bulbous stigma pads crowning the curved tip
    const tipPt = colCurve.getPoint(1.0);
    const stigmaMat = new THREE.MeshStandardMaterial({ color: 0x7a081e, roughness: 0.9 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 7), stigmaMat);
      pad.position.set(tipPt.x + Math.cos(a) * 0.046, tipPt.y + 0.02, tipPt.z + Math.sin(a) * 0.046);
      blossom.add(pad);
    }

    parent.add(blossom);
    animatedHooks.push((t) => {
      blossom.rotation.y = Math.sin(t * 1.1) * 0.09;
    });

    addDisplayBoard(parent, ex, new THREE.Vector3(-1.75, 0, -2.35), -Math.PI / 2 + 0.3, '#c7364e');
    addHotspotBeacon(parent, ex.id, 2.9);
  }

  function buildPinecone(parent, ex) {
    const topY = addStandardPedestal(parent, 1.55, 0.92, 1.45, false, 0, true);
    const cone = new THREE.Group();
    cone.position.set(0, topY + 0.54, 0);

    // Dark woody central axis core
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.14, 0.72, 10),
      new THREE.MeshStandardMaterial({ color: 0x3b2212, roughness: 0.92 })
    );
    cone.add(core);

    // Build 68 individually arranged woody scales in golden-angle Fibonacci spiral rings (1 InstancedMesh!)
    const scaleGeo = new THREE.BoxGeometry(0.14, 0.22, 0.042, 2, 2, 1);
    const sp = scaleGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const sx = sp.getX(i);
      const sy = sp.getY(i);
      const sz = sp.getZ(i);
      const t = (sy + 0.11) / 0.22; // 0 = base, 1 = scale tip
      // Taper slightly at base, broaden into rounded diamond-tipped woody scale with gentle outward curl
      const widthScale = 0.55 + Math.sin(t * Math.PI * 0.85) * 0.65;
      const thickScale = 1.0 - t * 0.4;
      const curlZ = sz + t * t * 0.045;
      sp.setXYZ(i, sx * widthScale, sy + 0.11, curlZ * thickScale);
    }
    sp.needsUpdate = true;
    scaleGeo.computeVertexNormals();

    const ringCounts = [6, 9, 11, 12, 11, 9, 6, 4]; // 68 woody scales in 8 distinct rings!
    const totalScales = ringCounts.reduce((a, b) => a + b, 0);
    const scaleInst = new THREE.InstancedMesh(scaleGeo, pineconeScaleMat, totalScales);
    scaleInst.castShadow = true;

    const dummy = new THREE.Object3D();
    const scaleColor = new THREE.Color();
    let idx = 0;
    for (let r = 0; r < ringCounts.length; r++) {
      const t = r / (ringCounts.length - 1); // 0 bottom -> 1 apex
      const y = -0.34 + t * 0.68;
      const ringRadius = Math.sin(t * Math.PI * 0.85 + 0.22) * 0.24;
      const count = ringCounts[r];
      const scaleSize = 0.75 + Math.sin(t * Math.PI * 0.85 + 0.25) * 0.42;
      const openTilt = 0.95 - t * 0.58; // lower scales open wider, apex scales hug tighter!

      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + r * 0.52;
        dummy.position.set(Math.cos(a) * ringRadius, y, Math.sin(a) * ringRadius);
        dummy.rotation.set(0, -a + Math.PI / 2, 0);
        dummy.rotateX(openTilt);
        dummy.scale.set(scaleSize, scaleSize, scaleSize);
        dummy.updateMatrix();
        scaleInst.setMatrixAt(idx, dummy.matrix);

        // Natural per-scale woody colour variation (darker chestnut base -> weathered warm tan tips)
        const shade = 0.78 + t * 0.22 + (((idx * 37) % 11) - 5) * 0.032;
        scaleColor.setRGB(
          Math.min(1.15, shade * 1.06),
          Math.min(1.05, shade * 0.96),
          Math.min(0.98, shade * 0.84)
        );
        scaleInst.setColorAt(idx, scaleColor);
        idx++;
      }
    }
    scaleInst.instanceMatrix.needsUpdate = true;
    if (scaleInst.instanceColor) scaleInst.instanceColor.needsUpdate = true;
    cone.add(scaleInst);
    parent.add(cone);

    addDisplayBoard(parent, ex, new THREE.Vector3(-1.75, 0, -1.0), Math.PI - 0.25, '#7a4f2b');
    addHotspotBeacon(parent, ex.id, 2.25);
  }

  // =========================================================================
  // 5. SCIENCE STATIONS (S1-S5) & EXPLORATION POINTS (X5, X8)
  // =========================================================================

  function buildS1Energy(parent, ex) {
    const topY = addStandardPedestal(parent, 2.5, 0.72, 1.85, false, 0, true);

    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.11, 1.65, 10),
      new THREE.MeshStandardMaterial({ color: 0xf4f7fa, roughness: 0.36, metalness: 0.22 })
    );
    tower.position.set(-0.62, topY + 0.82, -0.15);
    tower.castShadow = true;
    parent.add(tower);

    const hub = new THREE.Group();
    hub.position.set(-0.62, topY + 1.64, -0.02);
    const nose = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x3b8c66, roughness: 0.35, metalness: 0.2 })
    );
    hub.add(nose);
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.1 });
    for (let i = 0; i < 3; i++) {
      const bPivot = new THREE.Group();
      bPivot.rotation.z = (i * Math.PI * 2) / 3;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.72, 0.026), bladeMat);
      blade.position.y = 0.38;
      blade.castShadow = true;
      bPivot.add(blade);
      hub.add(bPivot);
    }
    parent.add(hub);
    animatedHooks.push((t) => {
      hub.rotation.z = -t * 2.4;
    });

    const panelStand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.14), greenTrimMat);
    panelStand.position.set(0.56, topY + 0.21, 0.05);
    parent.add(panelStand);
    const solarFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.06, 0.72),
      new THREE.MeshStandardMaterial({ color: 0xd0d8e0, roughness: 0.32, metalness: 0.55 })
    );
    solarFrame.position.set(0.56, topY + 0.46, 0.05);
    solarFrame.rotation.x = 0.45;
    parent.add(solarFrame);
    const solarCell = new THREE.Mesh(
      new THREE.PlaneGeometry(0.86, 0.64),
      new THREE.MeshPhysicalMaterial({ color: 0x163f78, roughness: 0.12, metalness: 0.35, clearcoat: 0.85 })
    );
    solarCell.position.set(0.56, topY + 0.5, 0.07);
    solarCell.rotation.x = -Math.PI / 2 + 0.45;
    parent.add(solarCell);

    addDisplayBoard(parent, ex, new THREE.Vector3(1.55, 0, -1.15), Math.PI * 0.75, '#2b7a53');
    addHotspotBeacon(parent, ex.id, 3.05);
  }

  function buildS2Insulation(parent, ex) {
    const topY = addStandardPedestal(parent, 2.5, 0.72, 1.85, false, 0, true);

    const mats = [
      { x: -0.68, mat: woodPedestalMat, tempH: 0.42, tempCol: 0x4ca862 },
      { x: 0.0, mat: new THREE.MeshStandardMaterial({ color: 0xf4e3b8, roughness: 0.92 }), tempH: 0.28, tempCol: 0x2f9ac4 },
      { x: 0.68, mat: new THREE.MeshStandardMaterial({ color: 0x8ea4b5, roughness: 0.24, metalness: 0.65 }), tempH: 0.75, tempCol: 0xe0523c }
    ];
    for (const m of mats) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.62), m.mat);
      box.position.set(m.x, topY + 0.31, 0.15);
      box.castShadow = true;
      parent.add(box);
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(0.42, 0.32, 4),
        new THREE.MeshStandardMaterial({ color: 0x8c4734, roughness: 0.78 })
      );
      roof.position.set(m.x, topY + 0.78, 0.15);
      roof.rotation.y = Math.PI / 4;
      parent.add(roof);

      const therm = new THREE.Mesh(new THREE.BoxGeometry(0.08, m.tempH, 0.08), new THREE.MeshBasicMaterial({ color: m.tempCol }));
      therm.position.set(m.x, topY + m.tempH / 2 + 0.05, 0.56);
      parent.add(therm);
    }

    const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.55, 8), brassMat);
    lampPost.position.set(0, topY + 0.78, -0.58);
    parent.add(lampPost);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd25a }));
    bulb.position.set(0, topY + 1.5, -0.15);
    parent.add(bulb);

    addDisplayBoard(parent, ex, new THREE.Vector3(-1.55, 0, -1.15), -Math.PI * 0.75, '#b86a28');
    addHotspotBeacon(parent, ex.id, 2.85);
  }

  function buildS3Water(parent, ex) {
    const topY = addStandardPedestal(parent, 2.9, 0.74, 1.9, false, 0, true);

    // Ocean basin with translucent water surface + subtle caustic pattern
    const oceanBed = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.12, 1.55),
      new THREE.MeshStandardMaterial({ color: 0x1e6f96, roughness: 0.8 })
    );
    oceanBed.position.set(-0.68, topY + 0.06, 0);
    parent.add(oceanBed);

    const oceanSurf = new THREE.Mesh(new THREE.PlaneGeometry(1.28, 1.52), waterSurfaceMat);
    oceanSurf.rotation.x = -Math.PI / 2;
    oceanSurf.position.set(-0.68, topY + 0.15, 0);
    parent.add(oceanSurf);

    const land = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.24, 1.55),
      new THREE.MeshStandardMaterial({ color: 0x629b50, roughness: 0.88 })
    );
    land.position.set(0.65, topY + 0.12, 0);
    parent.add(land);

    // Rocky vertex-displaced mountain + snow peak
    const mtnGeo = displaceRockyGeometry(new THREE.ConeGeometry(0.62, 1.05, 9, 4), 0.04, 5.5, 6.1);
    const mtn = new THREE.Mesh(mtnGeo, rockMat);
    mtn.position.set(0.88, topY + 0.72, -0.2);
    mtn.castShadow = true;
    parent.add(mtn);

    const snow = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.36, 8),
      new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.65 })
    );
    snow.position.set(0.88, topY + 1.09, -0.2);
    parent.add(snow);

    const river = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.22), waterSurfaceMat);
    river.position.set(0.32, topY + 0.26, 0.25);
    river.rotation.y = 0.28;
    parent.add(river);

    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf7fbff, roughness: 0.92 });
    const cloud = new THREE.Group();
    cloud.position.set(0.15, topY + 1.55, 0);
    for (const [cx, cy, r] of [[-0.28, 0, 0.22], [0, 0.1, 0.28], [0.28, 0.02, 0.22], [0.55, -0.02, 0.2]]) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), cloudMat);
      puff.position.set(cx, cy, 0);
      cloud.add(puff);
    }
    parent.add(cloud);

    const drops = [];
    const dropMat = new THREE.MeshBasicMaterial({ color: 0x6ad1ff });
    const mistMat = new THREE.MeshBasicMaterial({ color: 0xd9f5ff });
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), i < 3 ? mistMat : dropMat);
      parent.add(m);
      drops.push({ mesh: m, rising: i < 3, phase: (i % 3) / 3, x: i < 3 ? -0.82 + i * 0.22 : 0.35 + (i - 3) * 0.22 });
    }

    animatedHooks.push((t) => {
      cloud.position.x = 0.12 + Math.sin(t * 0.9) * 0.12;
      for (const d of drops) {
        const p = (t * 0.45 + d.phase) % 1;
        d.mesh.position.set(
          d.x,
          d.rising ? topY + 0.25 + p * 1.15 : topY + 1.42 - p * 1.0,
          0.1
        );
      }
    });

    addDisplayBoard(parent, ex, new THREE.Vector3(0, 0, -1.42), Math.PI, '#1f7ba3');
    addHotspotBeacon(parent, ex.id, 2.85);
  }

  function buildS4Weather(parent, ex) {
    const topY = addStandardPedestal(parent, 2.4, 0.68, 1.85, false, 0, true);

    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.42), woodPedestalMat);
    legs.position.set(-0.62, topY + 0.25, 0);
    parent.add(legs);
    const screenBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.56, 0.56),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62 })
    );
    screenBox.position.set(-0.62, topY + 0.76, 0);
    screenBox.castShadow = true;
    parent.add(screenBox);
    const screenRoof = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, 0.08, 0.68),
      new THREE.MeshStandardMaterial({ color: 0xdce7ef, roughness: 0.45 })
    );
    screenRoof.position.set(-0.62, topY + 1.07, 0);
    parent.add(screenRoof);

    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.055, 1.55, 8),
      new THREE.MeshStandardMaterial({ color: 0x7a8d9c, roughness: 0.35, metalness: 0.55 })
    );
    mast.position.set(0.32, topY + 0.78, -0.1);
    mast.castShadow = true;
    parent.add(mast);

    const spinner = new THREE.Group();
    spinner.position.set(0.32, topY + 1.54, -0.1);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.03, 0.03), brassMat);
      arm.position.set(Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22);
      arm.rotation.y = -a;
      spinner.add(arm);
      const cup = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 8, 6),
        new THREE.MeshStandardMaterial({ color: 0xe35b44, roughness: 0.35, metalness: 0.15 })
      );
      cup.position.set(Math.cos(a) * 0.44, 0, Math.sin(a) * 0.44);
      spinner.add(cup);
    }
    parent.add(spinner);
    animatedHooks.push((t) => {
      spinner.rotation.y = t * 3.2;
    });

    const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.62, 12), glassMat);
    gauge.position.set(0.86, topY + 0.31, 0.35);
    parent.add(gauge);
    const waterLvl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.28, 12), waterSurfaceMat);
    waterLvl.position.set(0.86, topY + 0.16, 0.35);
    parent.add(waterLvl);

    addDisplayBoard(parent, ex, new THREE.Vector3(-1.5, 0, -1.2), -Math.PI * 0.75, '#2b6d9c');
    addHotspotBeacon(parent, ex.id, 2.8);
  }

  function buildS5Gardener(parent, ex) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.82, 1.55), woodPedestalMat);
    bench.position.y = 0.41;
    bench.castShadow = true;
    bench.receiveShadow = true;
    parent.add(bench);
    addShadowDisc(parent, 1.6, 1.6, true);

    const pebbleLayer = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.16, 1.38), rockMat);
    pebbleLayer.position.y = 0.68;
    const soilLayer = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 0.22, 1.38),
      new THREE.MeshStandardMaterial({ color: 0x523724, map: stoneTex.map, roughness: 0.94 })
    );
    soilLayer.position.y = 0.86;
    parent.add(pebbleLayer, soilLayer);

    // Thriving veined seedlings in progressive growth stages
    const miniLeafGeo = new THREE.PlaneGeometry(0.2, 0.26);
    for (let i = -2; i <= 2; i++) {
      const sx = i * 0.42;
      const h = 0.28 + (i + 2) * 0.09;
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.036, h, 7),
        new THREE.MeshStandardMaterial({ color: 0x3b8f48, roughness: 0.65 })
      );
      stem.position.set(sx, 0.97 + h / 2, -0.15);
      parent.add(stem);
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + i;
        const lf = new THREE.Mesh(miniLeafGeo, leafMat);
        lf.position.set(sx + Math.cos(a) * 0.09, 0.97 + h, -0.15 + Math.sin(a) * 0.09);
        lf.rotation.set(-0.75, -a, 0);
        parent.add(lf);
      }
    }

    const canMat = new THREE.MeshStandardMaterial({ color: 0x329270, roughness: 0.36, metalness: 0.28 });
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.28, 10), canMat);
    can.position.set(-0.85, 1.11, 0.38);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.34, 8), canMat);
    spout.position.set(-0.66, 1.18, 0.38);
    spout.rotation.z = -0.85;
    parent.add(can, spout);

    addDisplayBoard(parent, ex, new THREE.Vector3(-1.55, 0, 1.15), -Math.PI * 0.25, '#2f824a');
    addHotspotBeacon(parent, ex.id, 2.45);
  }

  function buildX5Prism(parent, ex) {
    const topY = addStandardPedestal(parent, 2.2, 0.92, 1.4, false, 0, true);

    const emitter = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.28, 0.28),
      new THREE.MeshStandardMaterial({ color: 0x2f3b40, roughness: 0.4, metalness: 0.45 })
    );
    emitter.position.set(-0.78, topY + 0.22, 0);
    parent.add(emitter);

    const whiteBeam = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    whiteBeam.position.set(-0.34, topY + 0.24, 0);
    parent.add(whiteBeam);

    const prism = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.44, 3),
      new THREE.MeshPhysicalMaterial({
        color: 0xe6fbff,
        transparent: true,
        opacity: 0.62,
        roughness: 0.04,
        metalness: 0.08,
        reflectivity: 1.0,
        clearcoat: 1.0
      })
    );
    prism.position.set(0.05, topY + 0.26, 0);
    parent.add(prism);

    const rainbow = [0xe83b3b, 0xf28c28, 0xf7d631, 0x3db558, 0x2c94d9, 0x4d56c4, 0x8f4ac7];
    rainbow.forEach((col, i) => {
      const spread = (i - 3) * 0.085;
      const ray = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.045, 0.055), new THREE.MeshBasicMaterial({ color: col }));
      ray.position.set(0.56, topY + 0.26, spread * 1.45);
      ray.rotation.y = -spread * 0.95;
      parent.add(ray);
    });

    animatedHooks.push((t) => {
      prism.rotation.y = Math.sin(t * 0.8) * 0.15;
    });

    addDisplayBoard(parent, ex, new THREE.Vector3(1.4, 0, 1.1), Math.PI * 0.25, '#594aa8');
    addHotspotBeacon(parent, ex.id, 2.25);
  }

  function buildX8Reporter(parent, ex) {
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.05, 0.95), greenTrimMat);
    desk.position.y = 0.525;
    desk.castShadow = true;
    desk.receiveShadow = true;
    parent.add(desk);
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.1, 1.08), woodPedestalMat);
    deskTop.position.y = 1.08;
    deskTop.receiveShadow = true;
    parent.add(deskTop);
    addShadowDisc(parent, 1.35, 0.95);

    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x2c363e, roughness: 0.35, metalness: 0.6 });
    const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.05, 10), darkMetal);
    micBase.position.set(0, 1.15, 0.18);
    const micStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.36, 8), brassMat);
    micStem.position.set(0, 1.32, 0.18);
    const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), darkMetal);
    micHead.position.set(0, 1.52, 0.18);
    parent.add(micBase, micStem, micHead);

    const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.42), darkMetal);
    camBody.position.set(-0.78, 1.48, 0.12);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.18, 10), new THREE.MeshStandardMaterial({ color: 0x151a1f, roughness: 0.18, metalness: 0.7 }));
    lens.rotation.x = Math.PI / 2;
    lens.position.set(-0.78, 1.48, 0.38);
    const recLight = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
    recLight.position.set(-0.68, 1.56, 0.34);
    parent.add(camBody, lens, recLight);

    animatedHooks.push((t) => {
      recLight.visible = Math.sin(t * 4.5) > 0;
    });

    addDisplayBoard(parent, ex, new THREE.Vector3(-1.4, 0, 1.1), -Math.PI * 0.25, '#2b6b53');
    addHotspotBeacon(parent, ex.id, 2.35);
  }

  const BUILDERS = {
    brachiosaurus: buildBrachiosaurus,
    triceratops: buildTriceratops,
    ammonite: buildAmmonite,
    ichthyosaur: buildIchthyosaur,
    dino_egg: buildDinoEgg,
    dino_claw: buildDinoClaw,
    turtle_skull: buildTurtleSkull,
    sea_turtle: buildSeaTurtle,
    ocean_guard: buildOceanGuard,
    insects: buildInsects,
    taxonomy: buildTaxonomy,
    hibiscus_leaf: buildHibiscusLeaf,
    hibiscus_flower: buildHibiscusFlower,
    pinecone: buildPinecone,
    s1_energy: buildS1Energy,
    s2_insulation: buildS2Insulation,
    s3_water: buildS3Water,
    s4_weather: buildS4Weather,
    s5_gardener: buildS5Gardener,
    x5_prism: buildX5Prism,
    x8_reporter: buildX8Reporter
  };

  for (const ex of EXHIBITS) {
    const group = new THREE.Group();
    group.position.set(ex.pos.x, ex.pos.y, ex.pos.z);
    const builder = BUILDERS[ex.modelType];
    if (builder) builder(group, ex);
    tagExhibitTree(group, ex.id);
    scene.add(group);
    group.updateMatrixWorld(true);

    // Compute real world-space Box3 separately for:
    //  - exhibitBoxes (whole exhibit + pedestal, excluding board/shadow/beacon)
    //  - coreBoxes (ONLY the core specimen/fossil/animal/plant, excluding pedestal/rock slab/board)
    //  - boardBoxes (lectern sign board only)
    const exBox = new THREE.Box3();
    const coreBox = new THREE.Box3();
    const bdBox = new THREE.Box3();
    const cMeshes = [];
    const fallbackMeshes = [];
    group.traverse((child) => {
      if (!child.isMesh || child.userData.isShadow || child.userData.isHitProxy) return;
      let isBoard = false;
      let isBeacon = false;
      let isPedestal = false;
      let cur = child;
      while (cur && cur !== group) {
        if (cur.userData.isBoard) isBoard = true;
        if (cur.userData.isBeacon) isBeacon = true;
        if (cur.userData.isPedestal) isPedestal = true;
        cur = cur.parent;
      }
      if (isBeacon) return;
      if (child.geometry && !child.geometry.boundingBox) child.geometry.computeBoundingBox();
      let meshBox;
      if (child.userData.isHighPolyScan && child.geometry?.attributes?.position) {
        // Compute tight world-space vertex box so rotated Sketchfab sub-meshes do not inflate coreBox
        meshBox = new THREE.Box3();
        const pos = child.geometry.attributes.position;
        const stride = Math.max(1, Math.floor(pos.count / 1200));
        const tv = new THREE.Vector3();
        for (let i = 0; i < pos.count; i += stride) {
          tv.fromBufferAttribute(pos, i).applyMatrix4(child.matrixWorld);
          meshBox.expandByPoint(tv);
        }
      } else {
        meshBox = new THREE.Box3().setFromObject(child);
      }
      if (isBoard) {
        bdBox.union(meshBox);
      } else {
        exBox.union(meshBox);
        fallbackMeshes.push(child);
        if (!isPedestal) {
          coreBox.union(meshBox);
          cMeshes.push(child);
        }
      }
    });
    if (!exBox.isEmpty()) exhibitBoxes.set(ex.id, exBox);
    if (!coreBox.isEmpty()) coreBoxes.set(ex.id, coreBox);
    else if (!exBox.isEmpty()) coreBoxes.set(ex.id, exBox.clone());
    coreMeshes.set(ex.id, cMeshes.length > 0 ? cMeshes : fallbackMeshes);
    if (!bdBox.isEmpty()) boardBoxes.set(ex.id, bdBox);

    colliders.push({
      minX: ex.pos.x - ex.collider.halfX,
      maxX: ex.pos.x + ex.collider.halfX,
      minZ: ex.pos.z - ex.collider.halfZ,
      maxZ: ex.pos.z + ex.collider.halfZ,
      tag: `exhibit:${ex.id}`,
      enabled: true
    });
  }

  function setExhibitCollectedVisual(exhibitId, collected) {
    const b = beacons.get(exhibitId);
    if (!b) return;
    const col = collected ? 0x35c97a : 0xf4b942;
    b.mat.color.setHex(col);
    b.ringMat.color.setHex(col);
  }

  function update(elapsed) {
    for (const fn of animatedHooks) fn(elapsed);
  }

  return {
    interactables,
    boardPositions,
    exhibitBoxes,
    coreBoxes,
    coreMeshes,
    boardBoxes,
    update,
    setExhibitCollectedVisual
  };
}
