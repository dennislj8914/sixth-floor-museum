import * as THREE from '../vendor/three.module.min.js';
import {
  makeWoodFloorTexture,
  makeWoodRoughnessMap,
  makeStoneTileTexture,
  makeWallPlasterTexture,
  makeRedCarpetTexture,
  makeElevatorDoorTexture,
  makeSignTexture,
  makeContactShadowTexture,
  makeSpotlightPoolTexture
} from './textures.js';

export function buildArchitecture(scene) {
  const colliders = [];
  const floorMeshes = [];
  const wallMeshes = [];
  const stationSignMeshes = [];
  const interactableDoors = [];

  const woodTex = makeWoodFloorTexture('#d8ae7a', '#ca9b64', '#b6844f');
  const woodRoughMap = makeWoodRoughnessMap();
  const dragonWoodTex = makeWoodFloorTexture('#ceb18d', '#bfa07a', '#a88761');
  const lobbyTileTex = makeStoneTileTexture('#efe9dc', '#e5decb', '#cfc6b1');
  const greenhouseTileTex = makeStoneTileTexture('#e8efe6', '#dce8db', '#c0d1bf');
  const plasterTex = makeWallPlasterTexture('#f8f2e4');
  const carpetTex = makeRedCarpetTexture();
  const liftDoorTex = makeElevatorDoorTexture();
  const shadowTex = makeContactShadowTexture();
  const spotPoolTex = makeSpotlightPoolTexture();

  const wallMat = new THREE.MeshStandardMaterial({ map: plasterTex, roughness: 0.9, metalness: 0.02 });
  const greenTrimMat = new THREE.MeshStandardMaterial({ color: 0x2b6b53, roughness: 0.52, metalness: 0.06 });
  const darkGreenMat = new THREE.MeshStandardMaterial({ color: 0x1e4f3d, roughness: 0.48, metalness: 0.08 });
  const oakMat = new THREE.MeshStandardMaterial({ color: 0x8f5b34, roughness: 0.46, metalness: 0.06 });
  const lightOakMat = new THREE.MeshStandardMaterial({ color: 0xb57b4a, roughness: 0.48, metalness: 0.05 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9b25f, metalness: 0.62, roughness: 0.28 });
  const ceilMat = new THREE.MeshLambertMaterial({ color: 0xfbf8f0 });
  const skylightMat = new THREE.MeshBasicMaterial({ color: 0xfffdf2 });
  const glassRoofMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff5f7,
    transparent: true,
    opacity: 0.46,
    roughness: 0.08,
    metalness: 0.05,
    reflectivity: 0.7
  });
  const oceanBandMat = new THREE.MeshStandardMaterial({ color: 0x2d7f93, roughness: 0.58 });
  const leafBandMat = new THREE.MeshStandardMaterial({ color: 0x4b8f5a, roughness: 0.6 });

  const polishedWoodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughnessMap: woodRoughMap,
    bumpMap: woodRoughMap,
    bumpScale: 0.012,
    roughness: 0.52,
    metalness: 0.08
  });
  const dragonPolishedWoodMat = new THREE.MeshStandardMaterial({
    map: dragonWoodTex,
    roughnessMap: woodRoughMap,
    bumpMap: woodRoughMap,
    bumpScale: 0.014,
    roughness: 0.54,
    metalness: 0.08
  });
  const lobbyTileMat = new THREE.MeshStandardMaterial({
    map: lobbyTileTex,
    roughness: 0.42,
    metalness: 0.06
  });
  const greenhouseTileMat = new THREE.MeshStandardMaterial({
    map: greenhouseTileTex,
    roughness: 0.5,
    metalness: 0.04
  });

  function addBoxCollider(cx, cz, sx, sz, tag = 'wall') {
    colliders.push({
      minX: cx - sx / 2,
      maxX: cx + sx / 2,
      minZ: cz - sz / 2,
      maxZ: cz + sz / 2,
      tag,
      enabled: true
    });
    return colliders[colliders.length - 1];
  }

  function addFloor(cx, cz, sx, sz, mat) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(cx, 0, cz);
    mesh.receiveShadow = true;
    mesh.userData.isFloor = true;
    scene.add(mesh);
    floorMeshes.push(mesh);
    return mesh;
  }

  function addWall(cx, cz, sx, sy, sz, { mat = wallMat, trim = true, bandMat = null, collide = true } = {}) {
    const g = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    wall.position.set(cx, sy / 2, cz);
    wall.receiveShadow = true;
    g.add(wall);

    if (trim) {
      // Green baseboard on both faces
      const baseH = 0.28;
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(sx + 0.04, baseH, sz + 0.04),
        greenTrimMat
      );
      base.position.set(cx, baseH / 2, cz);
      g.add(base);

      // Crown molding
      const crown = new THREE.Mesh(
        new THREE.BoxGeometry(sx + 0.06, 0.16, sz + 0.06),
        greenTrimMat
      );
      crown.position.set(cx, sy - 0.08, cz);
      g.add(crown);
    }

    if (bandMat) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(sx + 0.03, 0.22, sz + 0.03), bandMat);
      band.position.set(cx, 1.15, cz);
      g.add(band);
    }

    scene.add(g);
    wallMeshes.push(wall);
    if (collide) addBoxCollider(cx, cz, sx + 0.2, sz + 0.2, 'wall');
    return g;
  }

  function addCeiling(cx, cz, sx, sz, y, mat = ceilMat) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), mat);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(cx, y, cz);
    scene.add(mesh);
    return mesh;
  }

  function addSkylightPanel(cx, cz, sx, sz, y) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(sx + 0.24, 0.16, sz + 0.24), greenTrimMat);
    frame.position.set(cx, y - 0.06, cz);
    scene.add(frame);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), skylightMat);
    pane.rotation.x = Math.PI / 2;
    pane.position.set(cx, y - 0.15, cz);
    scene.add(pane);
  }

  function addArchedDoorFrame(x, z, rotY, width, height, title, subtitle = '') {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const pillarW = 0.42;
    const pillarD = 0.56;
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(pillarW, height, pillarD), greenTrimMat);
    leftPillar.position.set(-width / 2 - pillarW / 2, height / 2, 0);
    g.add(leftPillar);

    const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(pillarW, height, pillarD), greenTrimMat);
    rightPillar.position.set(width / 2 + pillarW / 2, height / 2, 0);
    g.add(rightPillar);

    // Decorative arched header beam + subtle arch curves
    const header = new THREE.Mesh(new THREE.BoxGeometry(width + pillarW * 2 + 0.2, 0.65, pillarD + 0.08), greenTrimMat);
    header.position.set(0, height + 0.3, 0);
    g.add(header);

    const archRadius = width / 2;
    const archSegments = 10;
    for (let i = 0; i < archSegments; i++) {
      const a0 = (i / archSegments) * Math.PI;
      const a1 = ((i + 1) / archSegments) * Math.PI;
      const am = (a0 + a1) / 2;
      const segW = (archRadius * Math.PI) / archSegments + 0.08;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(segW, 0.22, pillarD + 0.04), darkGreenMat);
      seg.position.set(Math.cos(am) * archRadius * 0.96, height - 0.5 + Math.sin(am) * 0.72, 0);
      seg.rotation.z = am - Math.PI / 2;
      g.add(seg);
    }

    // Double-sided hall sign plaque above archway
    if (title) {
      const signTex = makeSignTexture({
        title,
        subtitle,
        bg: '#235a45',
        fg: '#fffaf0',
        accent: '#f4cb6e',
        width: 768,
        height: 192
      });
      const signMat = new THREE.MeshBasicMaterial({ map: signTex });
      const frontSign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), signMat);
      frontSign.position.set(0, height + 0.55, pillarD / 2 + 0.06);
      g.add(frontSign);

      const backSign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.85), signMat);
      backSign.position.set(0, height + 0.55, -(pillarD / 2 + 0.06));
      backSign.rotation.y = Math.PI;
      g.add(backSign);
    }

    scene.add(g);

    // Add padded colliders for both archway pillars in world space
    const cosR = Math.cos(rotY);
    const sinR = Math.sin(rotY);
    const localOffset = width / 2 + pillarW / 2;
    const worldSX = Math.abs(cosR) * (pillarW + 0.22) + Math.abs(sinR) * (pillarD + 0.26);
    const worldSZ = Math.abs(sinR) * (pillarW + 0.22) + Math.abs(cosR) * (pillarD + 0.26);
    for (const side of [-1, 1]) {
      const lx = side * localOffset;
      const wx = x + lx * cosR;
      const wz = z - lx * sinR;
      addBoxCollider(wx, wz, worldSX, worldSZ, 'doorframe');
    }
    return g;
  }

  function addPottedPlant(x, z, scale = 1) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);

    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.24, 0.52, 8),
      new THREE.MeshLambertMaterial({ color: 0xb96844 })
    );
    pot.position.y = 0.26;
    g.add(pot);

    const soil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.08, 8),
      new THREE.MeshLambertMaterial({ color: 0x4f3a29 })
    );
    soil.position.y = 0.5;
    g.add(soil);

    const leafColors = [0x3b8c52, 0x4ca362, 0x2e7544];
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2;
      const leaf = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.65, 5),
        new THREE.MeshLambertMaterial({ color: leafColors[i % leafColors.length] })
      );
      leaf.position.set(Math.cos(ang) * 0.16, 0.78 + (i % 2) * 0.14, Math.sin(ang) * 0.16);
      leaf.rotation.z = -Math.cos(ang) * 0.45;
      leaf.rotation.x = Math.sin(ang) * 0.45;
      g.add(leaf);
    }

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.95),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.01;
    g.add(shadow);

    scene.add(g);
    addBoxCollider(x, z, 0.65 * scale, 0.65 * scale, 'plant');
    return g;
  }

  // =========================================================================
  // 1. SIXTH FLOOR LIFT LOBBY (x: -6..6, z: 10..19, H: 4.8)
  // =========================================================================
  const lobbyH = 4.8;
  addFloor(0, 14.5, 12.2, 9.2, lobbyTileMat);
  addCeiling(0, 14.5, 12.2, 9.2, lobbyH);
  addSkylightPanel(0, 14.5, 4.4, 3.4, lobbyH);

  // Red carpet runner from lift doors to wooden museum entrance
  const carpet = new THREE.Mesh(
    new THREE.PlaneGeometry(3.1, 8.3),
    new THREE.MeshLambertMaterial({ map: carpetTex })
  );
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.012, 14.3);
  carpet.userData.isFloor = true;
  scene.add(carpet);
  floorMeshes.push(carpet);

  // Lobby outer walls
  addWall(0, 19.1, 12.4, lobbyH, 0.35); // South wall behind lifts
  addWall(-6.1, 14.5, 0.35, lobbyH, 9.2); // West lobby wall
  addWall(6.1, 14.5, 0.35, lobbyH, 9.2); // East lobby wall

  // Two elevator bays on South wall (z = 18.85)
  [-2.2, 2.2].forEach((ex, idx) => {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.85, 0.25), brassMat);
    frame.position.set(ex, 1.425, 18.82);
    scene.add(frame);

    const door = new THREE.Mesh(
      new THREE.PlaneGeometry(2.15, 2.55),
      new THREE.MeshStandardMaterial({ map: liftDoorTex, metalness: 0.45, roughness: 0.32 })
    );
    door.position.set(ex, 1.28, 18.68);
    door.rotation.y = Math.PI;
    scene.add(door);

    // Glowing 6F digital floor indicator above each lift
    const indTex = makeSignTexture({
      title: '6F ▲',
      bg: '#182420',
      fg: '#ffcf66',
      accent: '#d9b25f',
      width: 256,
      height: 128
    });
    const ind = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.44),
      new THREE.MeshBasicMaterial({ map: indTex })
    );
    ind.position.set(ex, 3.18, 18.88);
    ind.rotation.y = Math.PI;
    scene.add(ind);

    // Lift number plaque
    const numTex = makeSignTexture({
      title: idx === 0 ? '一號升降機' : '二號升降機',
      bg: '#235a45',
      fg: '#fffaf0',
      accent: '#f4cb6e',
      width: 384,
      height: 96
    });
    const numSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.3, 0.32),
      new THREE.MeshBasicMaterial({ map: numTex })
    );
    numSign.position.set(ex, 3.68, 18.88);
    numSign.rotation.y = Math.PI;
    scene.add(numSign);
  });

  // Call button panel between lifts
  const callPanel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.65, 0.08), brassMat);
  callPanel.position.set(0, 1.35, 18.88);
  scene.add(callPanel);
  const upBtn = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), new THREE.MeshBasicMaterial({ color: 0xffd773 }));
  upBtn.position.set(0, 1.48, 18.83);
  upBtn.rotation.y = Math.PI;
  scene.add(upBtn);
  const dnBtn = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), new THREE.MeshBasicMaterial({ color: 0xe6ece9 }));
  dnBtn.position.set(0, 1.24, 18.83);
  dnBtn.rotation.y = Math.PI;
  scene.add(dnBtn);

  // Prominent 6F wall signs on left & right lobby walls
  const lobbyLeftTex = makeSignTexture({
    badge: '大埔舊墟公立學校',
    title: '6F 六樓童話科學館',
    subtitle: '推開前方木門，展開科學探險旅程',
    bg: '#225944',
    fg: '#fffaf0',
    accent: '#f5cc70',
    width: 1024,
    height: 360
  });
  const lobbyLeftSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 1.55),
    new THREE.MeshBasicMaterial({ map: lobbyLeftTex })
  );
  lobbyLeftSign.position.set(-5.88, 2.35, 14.5);
  lobbyLeftSign.rotation.y = Math.PI / 2;
  scene.add(lobbyLeftSign);

  const lobbyRightTex = makeSignTexture({
    badge: '6F 展館指南',
    title: '三大展廳 · 五大科學站 · 八項探索',
    subtitle: '巨龍骨架廳 · 動物生態廳 · 植物溫室廳',
    bg: '#225944',
    fg: '#fffaf0',
    accent: '#f5cc70',
    width: 1024,
    height: 360
  });
  const lobbyRightSign = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 1.55),
    new THREE.MeshBasicMaterial({ map: lobbyRightTex })
  );
  lobbyRightSign.position.set(5.88, 2.35, 14.5);
  lobbyRightSign.rotation.y = -Math.PI / 2;
  scene.add(lobbyRightSign);

  // Decorative plants flanking the wooden museum door
  addPottedPlant(-4.3, 11.2, 1.05);
  addPottedPlant(4.3, 11.2, 1.05);

  // Wall separating Lift Lobby (z=10) and Central Science Hall, with doorway x: -2.2..2.2
  addWall(-7.1, 10.0, 9.8, 6.8, 0.4); // West side of south wall (x: -12 to -2.2)
  addWall(7.1, 10.0, 9.8, 6.8, 0.4); // East side of south wall (x: 2.2 to 12)
  // Upper wall above wooden door (y: 3.4 to 6.8)
  const aboveDoor = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.4, 0.4), wallMat);
  aboveDoor.position.set(0, 5.1, 10.0);
  scene.add(aboveDoor);

  // Wooden double entrance door (interactive + auto-opening as player approaches!)
  const doorFrame = new THREE.Group();
  doorFrame.position.set(0, 0, 10.0);
  const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.45, 0.52), greenTrimMat);
  frameL.position.set(-2.22, 1.725, 0);
  const frameR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.45, 0.52), greenTrimMat);
  frameR.position.set(2.22, 1.725, 0);
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.36, 0.56), greenTrimMat);
  frameTop.position.set(0, 3.45, 0);
  doorFrame.add(frameL, frameR, frameTop);

  const entranceSignTex = makeSignTexture({
    badge: '大埔舊墟公立學校 · 6F',
    title: '六樓童話科學館',
    subtitle: '歡迎進入中央科學大堂',
    bg: '#235a45',
    fg: '#fffaf0',
    accent: '#f5cc70',
    width: 896,
    height: 256
  });
  const entranceSignF = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 1.08),
    new THREE.MeshBasicMaterial({ map: entranceSignTex })
  );
  entranceSignF.position.set(0, 4.18, 0.25);
  doorFrame.add(entranceSignF);

  // Left & Right swinging wooden door panels
  function makeWoodenDoorLeaf(side) {
    // pivot at outer jamb x = side * 2.1
    const pivot = new THREE.Group();
    pivot.position.set(side * 2.1, 0, 0);

    const leafW = 2.06;
    const leafH = 3.25;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(leafW, leafH, 0.12), oakMat);
    panel.position.set(-side * (leafW / 2), leafH / 2, 0);
    panel.userData.isWoodenDoor = true;
    pivot.add(panel);

    // Decorative inset trim & storybook window pane
    const lowerInset = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.4, 1.1, 0.15), lightOakMat);
    lowerInset.position.set(-side * (leafW / 2), 0.82, 0);
    pivot.add(lowerInset);

    const glassWindow = new THREE.Mesh(
      new THREE.BoxGeometry(leafW - 0.52, 1.25, 0.14),
      new THREE.MeshLambertMaterial({ color: 0xfff5d6, transparent: true, opacity: 0.65 })
    );
    glassWindow.position.set(-side * (leafW / 2), 2.25, 0);
    pivot.add(glassWindow);

    // Brass handles both sides
    const handleF = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.36, 8), brassMat);
    handleF.position.set(-side * (leafW - 0.22), 1.25, 0.11);
    const handleB = handleF.clone();
    handleB.position.z = -0.11;
    pivot.add(handleF, handleB);

    doorFrame.add(pivot);
    interactableDoors.push(panel);
    return pivot;
  }

  const leftDoorPivot = makeWoodenDoorLeaf(-1);
  const rightDoorPivot = makeWoodenDoorLeaf(1);
  scene.add(doorFrame);

  // Explicit padded colliders for the wooden door frame jambs so the camera can never clip
  // into the wall or doorframe when walking off-centre toward the wooden door.
  addBoxCollider(-2.26, 9.85, 0.58, 1.16, 'doorframe');
  addBoxCollider(2.26, 9.85, 0.58, 1.16, 'doorframe');

  const woodenDoorState = {
    openAmount: 0,
    targetOpen: 0,
    manualPinned: false,
    leftPivot: leftDoorPivot,
    rightPivot: rightDoorPivot,
    update(dt, playerPos, paperPlanePos) {
      const distPlayer = Math.hypot(playerPos.x - 0, playerPos.z - 10.0);
      const distPlane = paperPlanePos ? Math.hypot(paperPlanePos.x - 0, paperPlanePos.z - 10.0) : 99;
      const shouldOpen = this.manualPinned || distPlayer < 4.2 || distPlane < 4.8;
      this.targetOpen = shouldOpen ? 1 : 0;
      const speed = 2.8;
      this.openAmount += (this.targetOpen - this.openAmount) * Math.min(1, dt * speed);
      const angle = this.openAmount * 1.48; // swings smoothly into Central Hall (~85 deg)
      this.leftPivot.rotation.y = angle;
      this.rightPivot.rotation.y = -angle;
    }
  };

  // =========================================================================
  // 2. CENTRAL SCIENCE HALL (x: -12..12, z: -14..10, H: 6.8)
  // =========================================================================
  const centralH = 6.8;
  addFloor(0, -2, 24.4, 24.4, polishedWoodMat);
  addCeiling(0, -2, 24.4, 24.4, centralH);

  // Central vaulted skylight grid
  addSkylightPanel(0, -2, 8.6, 8.6, centralH);
  addSkylightPanel(-7.2, -2, 3.2, 6.0, centralH);
  addSkylightPanel(7.2, -2, 3.2, 6.0, centralH);

  // Decorative ceiling wooden beams
  for (const bz of [-8, 4]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.34, 0.36), lightOakMat);
    beam.position.set(0, centralH - 0.18, bz);
    scene.add(beam);
  }

  // North wall of Central Hall (z = -14), opening x: -3..3 to Dragon Skeleton Hall
  addWall(-7.5, -14.0, 9.0, centralH, 0.4); // x: -12 to -3
  addWall(7.5, -14.0, 9.0, centralH, 0.4); // x: 3 to 12
  const northArchHeader = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.4, 0.4), wallMat);
  northArchHeader.position.set(0, 5.6, -14.0);
  scene.add(northArchHeader);
  addArchedDoorFrame(0, -14.0, 0, 5.8, 4.2, '巨龍骨架廳', '三角龍 · 菊石 · 魚龍 · 龍蛋與龍爪');

  // West wall of Central Hall (x = -12), opening z: -4..2 to Animal Ecology Hall
  addWall(-12.0, -9.0, 0.4, centralH, 10.0); // z: -14 to -4
  addWall(-12.0, 6.0, 0.4, centralH, 8.0); // z: 2 to 10
  const westArchHeader = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.8, 6.2), wallMat);
  westArchHeader.position.set(-12.0, 5.4, -1.0);
  scene.add(westArchHeader);
  addArchedDoorFrame(-12.0, -1.0, Math.PI / 2, 5.8, 4.0, '動物生態廳', '海龜救援 · 昆蟲 · 生物分類 · S3 水循環');

  // East wall of Central Hall (x = 12), opening z: -4..2 to Botanical Greenhouse Hall
  addWall(12.0, -9.0, 0.4, centralH, 10.0); // z: -14 to -4
  addWall(12.0, 6.0, 0.4, centralH, 8.0); // z: 2 to 10
  const eastArchHeader = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.8, 6.2), wallMat);
  eastArchHeader.position.set(12.0, 5.4, -1.0);
  scene.add(eastArchHeader);
  addArchedDoorFrame(12.0, -1.0, -Math.PI / 2, 5.8, 4.0, '植物溫室廳', '扶桑與松果 · S4 氣象 · S5 植物小園丁');

  // Overhead hanging directional signpost in Central Hall (z = 5.4)
  {
    const hangGroup = new THREE.Group();
    hangGroup.position.set(0, 4.75, 5.4);
    for (const rx of [-2.4, 2.4]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.1, 6), brassMat);
      rod.position.set(rx, 1.05, 0);
      hangGroup.add(rod);
    }
    const dirTex = makeSignTexture({
      badge: '展館方向指示',
      title: '← 動物生態廳 ｜ ↑ 巨龍骨架廳 ｜ 植物溫室廳 →',
      subtitle: '左下 S1 能源小偵探 · 右下 S2 隔熱小專家 · 前方中央：泰坦巨龍（無畏龍）',
      bg: '#215541',
      fg: '#fffaf0',
      accent: '#f5cc70',
      width: 1280,
      height: 280
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.32, 0.14), darkGreenMat);
    hangGroup.add(board);
    const faceF = new THREE.Mesh(new THREE.PlaneGeometry(6.1, 1.26), new THREE.MeshBasicMaterial({ map: dirTex }));
    faceF.position.z = 0.08;
    const faceB = faceF.clone();
    faceB.position.z = -0.08;
    faceB.rotation.y = Math.PI;
    hangGroup.add(faceF, faceB);
    scene.add(hangGroup);
  }

  // Themed zone mats + overhead station signs for S1-S5
  function addZoneAlcove(x, z, w, d, colorHex, title, subtitle, signRotY = 0, exhibitId = null) {
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshLambertMaterial({ color: colorHex })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(x, 0.012, z);
    rug.userData.isFloor = true;
    scene.add(rug);
    floorMeshes.push(rug);

    // Subtle colored border frame on floor
    const signTex = makeSignTexture({
      title,
      subtitle,
      bg: '#1f5340',
      fg: '#fffaf0',
      accent: '#f5cc70',
      width: 768,
      height: 192
    });
    const signG = new THREE.Group();
    signG.position.set(x, 3.65, z);
    signG.rotation.y = signRotY;
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.78, 0.1), darkGreenMat);
    signG.add(plaque);
    const pf = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.72), new THREE.MeshBasicMaterial({ map: signTex }));
    pf.position.z = 0.06;
    const pb = pf.clone();
    pb.position.z = -0.06;
    pb.rotation.y = Math.PI;
    signG.add(pf, pb);
    if (exhibitId) {
      [plaque, pf, pb].forEach((m) => {
        m.userData.exhibitId = exhibitId;
        stationSignMeshes.push(m);
      });
    }
    scene.add(signG);
  }

  addZoneAlcove(-8.8, 6.2, 5.2, 5.0, 0xdcebd8, 'S1 能源小偵探', '再生能源科學站', Math.PI / 4, 's1_energy');
  addZoneAlcove(8.8, 6.2, 5.2, 5.0, 0xf2e2cc, 'S2 隔熱小專家', '綠色建築科學站', -Math.PI / 4, 's2_insulation');
  addZoneAlcove(-20.6, 7.2, 5.6, 4.6, 0xd4eaf0, 'S3 水循環小工程師', '地球水循環科學站', 0, 's3_water');
  addZoneAlcove(26.0, 6.5, 5.2, 4.8, 0xdceaf2, 'S4 氣象小預報員', '校園氣象科學站', -Math.PI / 4, 's4_weather');
  addZoneAlcove(26.0, -8.2, 5.4, 4.8, 0xd8edd9, 'S5 植物小園丁', '溫室栽培科學站', -Math.PI * 0.75, 's5_gardener');

  // Decorative plants in Central Hall corners
  addPottedPlant(-4.4, -12.6, 1.0);
  addPottedPlant(4.4, -12.6, 1.0);
  addPottedPlant(-10.8, 2.8, 0.9);
  addPottedPlant(10.8, 2.8, 0.9);

  // =========================================================================
  // 3. DRAGON SKELETON HALL (x: -14..14, z: -32..-14, H: 6.4)
  // =========================================================================
  const dragonH = 6.4;
  addFloor(0, -23.0, 28.4, 18.4, dragonPolishedWoodMat);
  addCeiling(0, -23.0, 28.4, 18.4, dragonH);
  addSkylightPanel(0, -23.0, 14.0, 5.0, dragonH);

  // Timber ceiling arches
  for (const bx of [-8, 0, 8]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 18.0), oakMat);
    beam.position.set(bx, dragonH - 0.2, -23.0);
    scene.add(beam);
  }

  addWall(0, -32.1, 28.4, dragonH, 0.4); // North wall
  addWall(-14.1, -23.0, 0.4, dragonH, 18.4); // West wall
  addWall(14.1, -23.0, 0.4, dragonH, 18.4); // East wall
  // Short wing connectors on z = -14 for x: -14..-12 and 12..14
  addWall(-13.1, -14.0, 2.2, dragonH, 0.4);
  addWall(13.1, -14.0, 2.2, dragonH, 0.4);

  // Grand gallery banner on North wall
  const dragonBannerTex = makeSignTexture({
    badge: '六樓童話科學館 · 遠古化石展區',
    title: '巨龍骨架廳',
    subtitle: '探索恐龍與遠古海洋生物的化石證據',
    bg: '#5c3c24',
    fg: '#fff8ea',
    accent: '#f4c76a',
    width: 1024,
    height: 256
  });
  const dragonBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.8),
    new THREE.MeshBasicMaterial({ map: dragonBannerTex })
  );
  dragonBanner.position.set(0, 4.45, -31.85);
  scene.add(dragonBanner);

  // =========================================================================
  // 4. ANIMAL ECOLOGY HALL (x: -30..-12, z: -12..10, H: 5.8)
  // =========================================================================
  const animalH = 5.8;
  addFloor(-21.0, -1.0, 18.4, 22.4, polishedWoodMat);
  addCeiling(-21.0, -1.0, 18.4, 22.4, animalH);
  addSkylightPanel(-21.0, -1.0, 7.0, 10.0, animalH);

  addWall(-30.1, -1.0, 0.4, animalH, 22.4, { bandMat: oceanBandMat }); // West wall
  addWall(-21.0, -12.1, 18.4, animalH, 0.4, { bandMat: oceanBandMat }); // North wall
  addWall(-21.0, 10.1, 18.4, animalH, 0.4, { bandMat: oceanBandMat }); // South wall

  // Ocean mural header on West wall
  const animalBannerTex = makeSignTexture({
    badge: '六樓童話科學館 · 生態與水資源展區',
    title: '動物生態廳',
    subtitle: '守護海龜家園 · 認識昆蟲、生物分類與水循環',
    bg: '#1c6578',
    fg: '#f7feff',
    accent: '#f5d276',
    width: 1024,
    height: 256
  });
  const animalBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(7.0, 1.75),
    new THREE.MeshBasicMaterial({ map: animalBannerTex })
  );
  animalBanner.position.set(-29.85, 4.1, -1.0);
  animalBanner.rotation.y = Math.PI / 2;
  scene.add(animalBanner);

  // =========================================================================
  // 5. BOTANICAL GREENHOUSE HALL (x: 12..30, z: -12..10, H: 6.0)
  // =========================================================================
  const botH = 6.0;
  addFloor(21.0, -1.0, 18.4, 22.4, greenhouseTileMat);
  // Translucent sunlit glass greenhouse ceiling!
  addCeiling(21.0, -1.0, 18.4, 22.4, botH, glassRoofMat);

  // White & green greenhouse roof trusses
  const trussMat = new THREE.MeshLambertMaterial({ color: 0x3b7a57 });
  for (let tz = -10; tz <= 8; tz += 4.5) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.16, 0.18), trussMat);
    bar.position.set(21.0, botH - 0.12, tz);
    scene.add(bar);
  }
  for (let tx = 15; tx <= 27; tx += 4) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 22.0), trussMat);
    bar.position.set(tx, botH - 0.12, -1.0);
    scene.add(bar);
  }

  addWall(30.1, -1.0, 0.4, botH, 22.4, { bandMat: leafBandMat }); // East wall
  addWall(21.0, -12.1, 18.4, botH, 0.4, { bandMat: leafBandMat }); // North wall
  addWall(21.0, 10.1, 18.4, botH, 0.4, { bandMat: leafBandMat }); // South wall

  // Greenhouse bright side windows (visual daylight accent on East wall)
  for (const wz of [-6.5, -1.0, 4.5]) {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.6, 3.4), greenTrimMat);
    winFrame.position.set(29.88, 2.9, wz);
    scene.add(winFrame);
    const winPane = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 2.3), skylightMat);
    winPane.position.set(29.78, 2.9, wz);
    winPane.rotation.y = -Math.PI / 2;
    scene.add(winPane);
  }

  const botBannerTex = makeSignTexture({
    badge: '六樓童話科學館 · 陽光溫室與氣象區',
    title: '植物溫室廳',
    subtitle: '觀察扶桑、松果 · 體驗 S4 氣象與 S5 園丁站',
    bg: '#2a6f47',
    fg: '#f9fff9',
    accent: '#f5d276',
    width: 1024,
    height: 256
  });
  const botBanner = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 1.7),
    new THREE.MeshBasicMaterial({ map: botBannerTex })
  );
  botBanner.position.set(29.85, 4.75, -1.0);
  botBanner.rotation.y = -Math.PI / 2;
  scene.add(botBanner);

  // Decorative lush greenhouse pots
  addPottedPlant(13.6, -10.5, 1.15);
  addPottedPlant(13.6, 8.5, 1.15);
  addPottedPlant(28.5, -10.6, 1.0);
  addPottedPlant(28.5, 8.8, 1.0);

  return {
    colliders,
    floorMeshes,
    wallMeshes,
    stationSignMeshes,
    woodenDoorState,
    interactableDoors,
    shadowTex,
    spotPoolTex
  };
}
