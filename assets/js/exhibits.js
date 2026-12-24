import * as THREE from '../vendor/three.module.min.js';
import { EXHIBITS } from './data.js';
import { makeExhibitBoardTexture } from './textures.js';

export function buildExhibits(scene, colliders, shadowTex) {
  const interactables = [];
  const animatedHooks = [];
  const beacons = new Map();
  const boardPositions = new Map();
  const exhibitBoxes = new Map();
  const boardBoxes = new Map();

  // Shared materials for crisp low-poly storybook aesthetics
  const boneMat = new THREE.MeshLambertMaterial({ color: 0xf0e6d2 });
  const boneDarkMat = new THREE.MeshLambertMaterial({ color: 0xd9cbb0 });
  const rockMat = new THREE.MeshLambertMaterial({ color: 0xa89b88 });
  const woodPedestalMat = new THREE.MeshLambertMaterial({ color: 0xb78452 });
  const creamPedestalMat = new THREE.MeshLambertMaterial({ color: 0xf4eee0 });
  const greenTrimMat = new THREE.MeshLambertMaterial({ color: 0x2b6b53 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xdab460, metalness: 0.55, roughness: 0.35 });
  const glassMat = new THREE.MeshLambertMaterial({
    color: 0xe2f6fa,
    transparent: true,
    opacity: 0.28,
    depthWrite: false
  });

  function tagExhibitTree(obj, exhibitId) {
    obj.traverse((child) => {
      if (child.isMesh) {
        child.userData.exhibitId = exhibitId;
        interactables.push(child);
      }
    });
  }

  function addShadowDisc(parent, rx, rz = rx) {
    const disc = new THREE.Mesh(
      new THREE.PlaneGeometry(rx * 2, rz * 2),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.015;
    disc.userData.isShadow = true;
    parent.add(disc);
  }

  function addStandardPedestal(parent, w = 1.6, h = 0.95, d = 1.4, withGlass = false, glassH = 1.05) {
    const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.14, d + 0.14), greenTrimMat);
    base.position.y = 0.07;
    parent.add(base);

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h - 0.18, d), creamPedestalMat);
    body.position.y = 0.14 + (h - 0.18) / 2;
    parent.add(body);

    const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, 0.08, d + 0.08), woodPedestalMat);
    top.position.y = h;
    parent.add(top);

    if (withGlass) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, glassH, d - 0.12), glassMat);
      box.position.y = h + glassH / 2 + 0.04;
      parent.add(box);
    }
    addShadowDisc(parent, Math.max(w, d) * 0.72);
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

    // Stand post
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.05, 8), greenTrimMat);
    post.position.y = 0.525;
    boardGroup.add(post);

    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.07, 10), greenTrimMat);
    foot.position.y = 0.035;
    boardGroup.add(foot);

    // Angled lectern board
    const holder = new THREE.Group();
    holder.position.set(0, 1.12, 0);
    holder.rotation.x = -0.45;

    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.8, 0.06), greenTrimMat);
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
    const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mat);
    g.add(diamond);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf4b942,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.21, 0.27, 16), ringMat);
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

  // -------------------------------------------------------------------------
  // Individual Low-Poly 3D Sculptures
  // -------------------------------------------------------------------------

  function buildBrachiosaurus(parent, ex) {
    // Grand circular pedestal in Central Hall
    const ped1 = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.7, 0.34, 24), greenTrimMat);
    ped1.position.y = 0.17;
    parent.add(ped1);
    const ped2 = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.38, 0.42, 24), creamPedestalMat);
    ped2.position.y = 0.55;
    parent.add(ped2);
    const pedTop = new THREE.Mesh(new THREE.CylinderGeometry(2.22, 2.22, 0.06, 24), woodPedestalMat);
    pedTop.position.y = 0.78;
    parent.add(pedTop);
    addShadowDisc(parent, 2.95);

    // Brass stanchion posts around pedestal
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.72, 6), brassMat);
      post.position.set(Math.cos(a) * 2.48, 0.7, Math.sin(a) * 2.48);
      parent.add(post);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), brassMat);
      knob.position.set(Math.cos(a) * 2.48, 1.08, Math.sin(a) * 2.48);
      parent.add(knob);
    }

    // Articulated Low-Poly Brachiosaurus Skeleton facing South (+Z slightly rotated)
    const dino = new THREE.Group();
    dino.position.set(0, 0.81, 0);
    dino.rotation.y = -0.35;

    // 4 pillar legs (front taller than hind, true to Brachiosaurus!)
    const legSpecs = [
      { x: -0.48, z: 0.65, h: 1.85 },
      { x: 0.48, z: 0.65, h: 1.85 },
      { x: -0.44, z: -0.72, h: 1.5 },
      { x: 0.44, z: -0.72, h: 1.5 }
    ];
    for (const l of legSpecs) {
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, l.h * 0.52, 7), boneMat);
      upper.position.set(l.x, l.h * 0.72, l.z);
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, l.h * 0.5, 7), boneMat);
      lower.position.set(l.x, l.h * 0.25, l.z);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.14, 7), boneDarkMat);
      foot.position.set(l.x, 0.07, l.z + 0.04);
      dino.add(upper, lower, foot);
    }

    // Spine & ribcage
    for (let i = 0; i < 8; i++) {
      const t = i / 7;
      const z = -0.82 + t * 1.65;
      const y = 1.52 + t * 0.36;
      const vert = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.2), boneMat);
      vert.position.set(0, y, z);
      dino.add(vert);

      if (i >= 1 && i <= 6) {
        const ribR = 0.46 + Math.sin(((i - 1) / 5) * Math.PI) * 0.24;
        for (const side of [-1, 1]) {
          const rib = new THREE.Mesh(new THREE.TorusGeometry(ribR, 0.042, 5, 10, Math.PI * 0.85), boneMat);
          rib.position.set(side * 0.05, y - ribR * 0.68, z);
          rib.rotation.y = side > 0 ? 0 : Math.PI;
          rib.rotation.z = side > 0 ? -0.45 : 0.45;
          dino.add(rib);
        }
      }
    }

    // Pelvis & shoulder blades
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.36, 0.45), boneDarkMat);
    pelvis.position.set(0, 1.48, -0.72);
    dino.add(pelvis);

    const shoulder = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.42, 0.42), boneDarkMat);
    shoulder.position.set(0, 1.84, 0.68);
    dino.add(shoulder);

    // Tall graceful curved neck (11 vertebrae rising up to y ~ 4.4m!)
    let nx = 0, ny = 1.96, nz = 0.86;
    for (let i = 0; i < 11; i++) {
      const s = 1 - i * 0.045;
      const v = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * s, 0.14 * s, 0.26, 7), boneMat);
      v.position.set(nx, ny, nz);
      v.rotation.x = 0.48 - i * 0.025;
      dino.add(v);
      ny += 0.22;
      nz += 0.11 - i * 0.004;
    }

    // Iconic Brachiosaurus crested skull
    const skull = new THREE.Group();
    skull.position.set(nx, ny + 0.04, nz + 0.12);
    const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.42), boneMat);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.22), boneDarkMat);
    crest.position.set(0, 0.16, 0.06);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.34), boneMat);
    snout.position.set(0, -0.04, 0.28);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.46), boneDarkMat);
    jaw.position.set(0, -0.15, 0.15);
    skull.add(cranium, crest, snout, jaw);
    dino.add(skull);

    // Sweeping tail
    for (let i = 0; i < 9; i++) {
      const s = 1 - i * 0.09;
      const tv = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * s, 0.13 * s, 0.24, 6), boneMat);
      tv.position.set(Math.sin(i * 0.22) * 0.22, 1.44 - i * 0.08, -1.02 - i * 0.22);
      tv.rotation.x = Math.PI / 2 - 0.25;
      dino.add(tv);
    }

    parent.add(dino);
    addDisplayBoard(parent, ex, new THREE.Vector3(0, 0, 2.85), 0, '#7c5330');
    addHotspotBeacon(parent, ex.id, 5.25);
  }

  function buildTriceratops(parent, ex) {
    const topY = addStandardPedestal(parent, 3.0, 0.62, 2.2, false);
    const g = new THREE.Group();
    g.position.set(0, topY, 0);
    g.rotation.y = 0.52;

    // Legs
    for (const [lx, lz] of [[-0.42, 0.48], [0.42, 0.48], [-0.42, -0.58], [0.42, -0.58]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.82, 7), boneMat);
      leg.position.set(lx, 0.41, lz);
      g.add(leg);
    }
    // Ribcage torso
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.56, 8, 7), boneMat);
    torso.scale.set(0.95, 0.85, 1.45);
    torso.position.set(0, 0.96, -0.05);
    g.add(torso);
    for (let i = -2; i <= 2; i++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.04, 5, 10), boneDarkMat);
      rib.position.set(0, 0.96, i * 0.22);
      g.add(rib);
    }
    // Tail
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.15, 6), boneMat);
    tail.rotation.x = -Math.PI / 2 + 0.18;
    tail.position.set(0, 0.82, -1.15);
    g.add(tail);

    // Iconic Triceratops Skull + Frill + 3 Horns!
    const head = new THREE.Group();
    head.position.set(0, 1.12, 0.92);
    const frill = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.62, 0.12, 10), boneMat);
    frill.rotation.x = Math.PI / 2 - 0.35;
    frill.position.set(0, 0.28, -0.15);
    head.add(frill);

    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.65), boneMat);
    skull.position.set(0, 0.04, 0.18);
    head.add(skull);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.35, 5), boneDarkMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, -0.04, 0.62);
    head.add(beak);

    // Two long brow horns
    for (const side of [-0.18, 0.18]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.72, 6), boneDarkMat);
      horn.position.set(side, 0.25, 0.45);
      horn.rotation.x = Math.PI / 2 - 0.32;
      horn.rotation.z = side > 0 ? -0.14 : 0.14;
      head.add(horn);
    }
    // Nose horn
    const noseHorn = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.3, 6), boneDarkMat);
    noseHorn.position.set(0, 0.22, 0.56);
    noseHorn.rotation.x = 0.25;
    head.add(noseHorn);

    g.add(head);
    parent.add(g);
    addDisplayBoard(parent, ex, new THREE.Vector3(1.8, 0, 1.0), 0.7, '#8c5a2b');
    addHotspotBeacon(parent, ex.id, 2.75);
  }

  function buildAmmonite(parent, ex) {
    const topY = addStandardPedestal(parent, 1.75, 0.95, 1.4, true, 1.15);
    // Stone slab + spiral ammonite shell
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.22, 0.85), rockMat);
    slab.position.set(0, topY + 0.12, 0);
    slab.rotation.x = 0.25;
    parent.add(slab);

    const spiralGroup = new THREE.Group();
    spiralGroup.position.set(0, topY + 0.58, 0.02);
    const shellMat = new THREE.MeshLambertMaterial({ color: 0xc99c5e });
    const ribMat = new THREE.MeshLambertMaterial({ color: 0x9c723e });
    // Logarithmic spiral of low-poly shell segments
    const steps = 28;
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const angle = t * Math.PI * 5.2;
      const radius = 0.06 + t * 0.36;
      const tubeR = 0.03 + t * 0.095;
      const seg = new THREE.Mesh(
        new THREE.DodecahedronGeometry(tubeR, 0),
        i % 2 === 0 ? shellMat : ribMat
      );
      seg.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, 0);
      spiralGroup.add(seg);
    }
    parent.add(spiralGroup);
    animatedHooks.push((t) => {
      spiralGroup.rotation.z = Math.sin(t * 0.7) * 0.08;
    });

    addDisplayBoard(parent, ex, new THREE.Vector3(0, 0, 1.25), 0, '#9a6830');
    addHotspotBeacon(parent, ex.id, 2.45);
  }

  function buildIchthyosaur(parent, ex) {
    const topY = addStandardPedestal(parent, 3.0, 0.78, 1.9, false);
    const g = new THREE.Group();
    g.position.set(0, topY + 0.45, 0);
    g.rotation.y = -0.45;

    // Rock fossil matrix bed
    const matrix = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.24, 1.35), rockMat);
    matrix.position.y = -0.32;
    g.add(matrix);

    // Streamlined spine & ribs
    for (let i = 0; i < 12; i++) {
      const t = i / 11;
      const x = -1.05 + t * 2.05;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.16), boneMat);
      seg.position.set(x, 0.06 + Math.sin(t * Math.PI) * 0.08, 0);
      g.add(seg);
      if (i >= 3 && i <= 8) {
        const r = 0.22 + Math.sin(((i - 3) / 5) * Math.PI) * 0.16;
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, r * 2), boneDarkMat);
        rib.position.set(x, 0.0, 0);
        g.add(rib);
      }
    }
    // Long pointed marine snout + big orbital eye ring
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.92, 6), boneMat);
    head.rotation.z = -Math.PI / 2;
    head.position.set(1.22, 0.05, 0);
    g.add(head);
    const eyeRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 6, 12), boneDarkMat);
    eyeRing.position.set(0.95, 0.12, 0.12);
    g.add(eyeRing);

    // Paddle flippers
    for (const side of [-1, 1]) {
      const flipper = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.62), boneMat);
      flipper.position.set(0.32, -0.05, side * 0.45);
      flipper.rotation.y = side * 0.4;
      g.add(flipper);
    }
    // Crescent tail fin
    const tailUp = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.48, 5), boneMat);
    tailUp.position.set(-1.18, 0.22, 0);
    tailUp.rotation.z = 0.35;
    const tailDn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.48, 5), boneMat);
    tailDn.position.set(-1.18, -0.18, 0);
    tailDn.rotation.z = Math.PI - 0.35;
    g.add(tailUp, tailDn);

    parent.add(g);
    addDisplayBoard(parent, ex, new THREE.Vector3(-1.75, 0, 1.0), -0.65, '#3b6d8c');
    addHotspotBeacon(parent, ex.id, 2.25);
  }

  function buildDinoEgg(parent, ex) {
    const topY = addStandardPedestal(parent, 1.65, 0.9, 1.65, true, 0.95);
    // Sandy fossil nest
    const nest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.64, 0.72, 0.18, 12),
      new THREE.MeshLambertMaterial({ color: 0xc2aa82 })
    );
    nest.position.y = topY + 0.09;
    parent.add(nest);

    const eggMat = new THREE.MeshLambertMaterial({ color: 0x9b866d });
    const eggMat2 = new THREE.MeshLambertMaterial({ color: 0xb19c81 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const egg = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 7), i % 2 === 0 ? eggMat : eggMat2);
      egg.scale.set(0.85, 0.85, 1.45);
      egg.position.set(Math.cos(a) * 0.32, topY + 0.24, Math.sin(a) * 0.32);
      egg.rotation.y = a + 0.4;
      parent.add(egg);
    }
    const centerEgg = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 7), eggMat2);
    centerEgg.scale.set(0.85, 0.9, 1.4);
    centerEgg.position.set(0, topY + 0.28, 0);
    parent.add(centerEgg);

    addDisplayBoard(parent, ex, new THREE.Vector3(1.35, 0, 0), Math.PI / 2, '#8a6239');
    addHotspotBeacon(parent, ex.id, 2.25);
  }

  function buildDinoClaw(parent, ex) {
    const topY = addStandardPedestal(parent, 1.65, 0.9, 1.65, true, 1.05);
    // Curved articulated fossil claw mounted on brass stand
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.08, 0.32, 8), brassMat);
    stand.position.set(0, topY + 0.16, 0);
    parent.add(stand);

    const clawGroup = new THREE.Group();
    clawGroup.position.set(0, topY + 0.42, 0);
    const clawMat = new THREE.MeshLambertMaterial({ color: 0x8e7256 });
    const segCount = 7;
    for (let i = 0; i < segCount; i++) {
      const t = i / (segCount - 1);
      const r = 0.13 * (1 - t * 0.82);
      const ang = t * 1.45;
      const seg = new THREE.Mesh(new THREE.ConeGeometry(r, 0.18, 6), clawMat);
      seg.position.set(Math.sin(ang) * 0.44 - 0.18, Math.cos(ang) * 0.36 - 0.05, 0);
      seg.rotation.z = -ang - Math.PI / 2;
      clawGroup.add(seg);
    }
    parent.add(clawGroup);

    addDisplayBoard(parent, ex, new THREE.Vector3(-1.35, 0, 0), -Math.PI / 2, '#7d5634');
    addHotspotBeacon(parent, ex.id, 2.35);
  }

  function buildTurtleSkull(parent, ex) {
    const topY = addStandardPedestal(parent, 1.55, 0.95, 1.45, true, 0.95);
    const skull = new THREE.Group();
    skull.position.set(0, topY + 0.38, 0);

    const dome = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), boneMat);
    dome.scale.set(1.15, 0.85, 1.25);
    skull.add(dome);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.36, 6), boneDarkMat);
    beak.rotation.x = Math.PI / 2 + 0.25;
    beak.position.set(0, -0.06, 0.36);
    skull.add(beak);

    // Eye sockets
    const socketMat = new THREE.MeshLambertMaterial({ color: 0x3b352d });
    for (const side of [-0.22, 0.22]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.095, 7, 6), socketMat);
      eye.position.set(side, 0.05, 0.22);
      skull.add(eye);
    }
    parent.add(skull);

    addDisplayBoard(parent, ex, new THREE.Vector3(0, 0, 1.25), 0, '#1e768a');
    addHotspotBeacon(parent, ex.id, 2.25);
  }

  function buildSeaTurtle(parent, ex) {
    // Circular coral & ocean habitat diorama
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 0.52, 16), new THREE.MeshLambertMaterial({ color: 0x1d7588 }));
    base.position.y = 0.26;
    parent.add(base);
    const sand = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.1, 16), new THREE.MeshLambertMaterial({ color: 0xe6d2a2 }));
    sand.position.y = 0.54;
    parent.add(sand);
    addShadowDisc(parent, 1.75);

    // Coral decorations
    const coralColors = [0xe86c5d, 0xf29f58, 0x4ca678];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3;
      const coral = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.42, 5),
        new THREE.MeshLambertMaterial({ color: coralColors[i % coralColors.length] })
      );
      coral.position.set(Math.cos(a) * 0.95, 0.78, Math.sin(a) * 0.95);
      parent.add(coral);
    }

    // Swimming Loggerhead Sea Turtle (蠵龜) gently gliding above diorama!
    const turtle = new THREE.Group();
    turtle.position.set(0, 1.48, 0);
    turtle.rotation.y = Math.PI / 2;

    const shellMat = new THREE.MeshLambertMaterial({ color: 0x9c4b2c });
    const shellRimMat = new THREE.MeshLambertMaterial({ color: 0xc97b4b });
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xba8d58 });

    const carapace = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), shellMat);
    carapace.scale.set(0.95, 0.45, 1.22);
    turtle.add(carapace);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.08, 6, 12), shellRimMat);
    rim.rotation.x = Math.PI / 2;
    rim.scale.set(0.95, 1.22, 1);
    rim.position.y = -0.05;
    turtle.add(rim);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 7), skinMat);
    head.scale.set(0.95, 0.85, 1.15);
    head.position.set(0, -0.02, 0.84);
    turtle.add(head);

    // Eyes
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1b1b1b });
    for (const s of [-0.14, 0.14]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), eyeMat);
      eye.position.set(s, 0.04, 0.98);
      turtle.add(eye);
    }

    // Long paddle front flippers
    const flippers = [];
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(s * 0.48, -0.04, 0.36);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.08, 0.28), skinMat);
      fin.position.set(s * 0.38, 0, -0.06);
      fin.rotation.y = -s * 0.35;
      pivot.add(fin);
      turtle.add(pivot);
      flippers.push({ pivot, side: s });
    }
    // Hind flippers
    for (const s of [-1, 1]) {
      const hind = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.22), skinMat);
      hind.position.set(s * 0.36, -0.08, -0.68);
      hind.rotation.y = s * 0.5;
      turtle.add(hind);
    }
    parent.add(turtle);

    animatedHooks.push((t) => {
      turtle.position.y = 1.48 + Math.sin(t * 1.8) * 0.09;
      turtle.rotation.x = Math.sin(t * 1.8) * 0.06;
      for (const f of flippers) {
        f.pivot.rotation.z = f.side * Math.sin(t * 2.4) * 0.22;
      }
    });

    addDisplayBoard(parent, ex, new THREE.Vector3(1.85, 0, 0), Math.PI / 2, '#1d7588');
    addHotspotBeacon(parent, ex.id, 2.45);
  }

  function buildOceanGuard(parent, ex) {
    // Large standing exhibition wall panel for 海洋守護展板
    const standL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.4, 0.28), greenTrimMat);
    standL.position.set(-1.35, 1.2, 0);
    const standR = standL.clone();
    standR.position.x = 1.35;
    parent.add(standL, standR);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.85, 1.9, 0.14), new THREE.MeshLambertMaterial({ color: 0x1b6d82 }));
    frame.position.set(0, 1.62, 0);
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
    // Magnified Butterfly + Rhinoceros Beetle low-poly specimens
    const bfly = new THREE.Group();
    bfly.position.set(-0.42, topY + 0.45, 0);
    const bBody = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.42, 6), new THREE.MeshLambertMaterial({ color: 0x2c2a29 }));
    bBody.rotation.x = Math.PI / 2;
    bfly.add(bBody);
    const wingMat = new THREE.MeshLambertMaterial({ color: 0xf08c2e, side: THREE.DoubleSide });
    const wingMat2 = new THREE.MeshLambertMaterial({ color: 0xffc84d, side: THREE.DoubleSide });
    for (const s of [-1, 1]) {
      const upperW = new THREE.Mesh(new THREE.CircleGeometry(0.26, 6), wingMat);
      upperW.position.set(s * 0.24, 0.06, 0.06);
      upperW.rotation.x = -Math.PI / 2 + 0.3;
      upperW.rotation.y = s * 0.35;
      const lowerW = new THREE.Mesh(new THREE.CircleGeometry(0.18, 6), wingMat2);
      lowerW.position.set(s * 0.18, 0.04, -0.14);
      lowerW.rotation.x = -Math.PI / 2 + 0.3;
      bfly.add(upperW, lowerW);
    }
    parent.add(bfly);

    // Rhinoceros Beetle (獨角仙)
    const beetle = new THREE.Group();
    beetle.position.set(0.42, topY + 0.24, 0);
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 7), new THREE.MeshLambertMaterial({ color: 0x4e2d1f }));
    shell.scale.set(0.85, 0.72, 1.35);
    beetle.add(shell);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.28, 5), new THREE.MeshLambertMaterial({ color: 0x361d13 }));
    horn.position.set(0, 0.12, 0.34);
    horn.rotation.x = 0.65;
    beetle.add(horn);
    // 6 legs!
    const legMat = new THREE.MeshLambertMaterial({ color: 0x301b12 });
    for (const s of [-1, 1]) {
      for (const lz of [-0.16, 0, 0.16]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.03), legMat);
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
    // 4-tier specimen cabinet showing Fish, Bird, Reptile, Mammal mini low-poly figures
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.0, 1.7), woodPedestalMat);
    cab.position.y = 1.0;
    parent.add(cab);
    const inner = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.72, 1.56), creamPedestalMat);
    inner.position.set(0.1, 1.02, 0);
    parent.add(inner);

    const figs = [
      { y: 1.48, z: -0.38, color: 0x2f90b8 }, // Fish
      { y: 1.48, z: 0.38, color: 0xe69f3a },  // Bird
      { y: 0.76, z: -0.38, color: 0x4b9454 }, // Reptile
      { y: 0.76, z: 0.38, color: 0x9c6d49 }   // Mammal
    ];
    for (const f of figs) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), new THREE.MeshLambertMaterial({ color: f.color }));
      m.position.set(0.65, f.y, f.z);
      parent.add(m);
    }
    addShadowDisc(parent, 1.2);
    addDisplayBoard(parent, ex, new THREE.Vector3(1.5, 0, -0.5), Math.PI / 2, '#3b6d54');
    addHotspotBeacon(parent, ex.id, 2.45);
  }

  function buildHibiscusLeaf(parent, ex) {
    const topY = addStandardPedestal(parent, 1.65, 0.9, 1.45, false);
    const leafGroup = new THREE.Group();
    leafGroup.position.set(0, topY + 0.55, 0);

    // Stem + large sculpted green serrated hibiscus leaf with visible veins
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.6, 6), new THREE.MeshLambertMaterial({ color: 0x3b7a40 }));
    stem.position.y = -0.32;
    leafGroup.add(stem);

    const leafMat = new THREE.MeshLambertMaterial({ color: 0x3c9449, side: THREE.DoubleSide });
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, -0.45);
    leafShape.quadraticCurveTo(0.45, -0.2, 0.38, 0.15);
    leafShape.lineTo(0.44, 0.24);
    leafShape.lineTo(0.32, 0.32);
    leafShape.lineTo(0.34, 0.42);
    leafShape.lineTo(0, 0.62);
    leafShape.lineTo(-0.34, 0.42);
    leafShape.lineTo(-0.32, 0.32);
    leafShape.lineTo(-0.44, 0.24);
    leafShape.lineTo(-0.38, 0.15);
    leafShape.quadraticCurveTo(-0.45, -0.2, 0, -0.45);

    const blade = new THREE.Mesh(
      new THREE.ExtrudeGeometry(leafShape, { depth: 0.05, bevelEnabled: false }),
      leafMat
    );
    blade.position.set(0, 0.15, -0.025);
    blade.rotation.x = -0.28;
    leafGroup.add(blade);

    // Lighter green central & side veins
    const veinMat = new THREE.MeshLambertMaterial({ color: 0x8fd67c });
    const midVein = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.92, 0.07), veinMat);
    midVein.position.set(0, 0.18, 0.01);
    midVein.rotation.x = -0.28;
    leafGroup.add(midVein);

    parent.add(leafGroup);
    addDisplayBoard(parent, ex, new THREE.Vector3(0, 0, 1.3), 0, '#2e7d47');
    addHotspotBeacon(parent, ex.id, 2.35);
  }

  function buildHibiscusFlower(parent, ex) {
    // Circular greenhouse planter plinth
    const planter = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.42, 0.68, 16), new THREE.MeshLambertMaterial({ color: 0xb96c48 }));
    planter.position.y = 0.34;
    parent.add(planter);
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.22, 0.08, 16), new THREE.MeshLambertMaterial({ color: 0x523b29 }));
    soil.position.y = 0.68;
    parent.add(soil);
    addShadowDisc(parent, 1.55);

    // Bushy leaves + giant vivid red-pink Hibiscus blossom with long golden stamen!
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 1.15, 7), new THREE.MeshLambertMaterial({ color: 0x38783e }));
    stem.position.y = 1.22;
    parent.add(stem);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const lf = new THREE.Mesh(new THREE.SphereGeometry(0.32, 6, 5), new THREE.MeshLambertMaterial({ color: 0x3b8c4a }));
      lf.scale.set(1.2, 0.25, 0.75);
      lf.position.set(Math.cos(a) * 0.56, 1.12, Math.sin(a) * 0.56);
      lf.rotation.y = -a;
      parent.add(lf);
    }

    const blossom = new THREE.Group();
    blossom.position.set(-0.08, 1.88, 0);
    blossom.rotation.z = 0.42;
    const petalMat = new THREE.MeshLambertMaterial({ color: 0xe33b56 });
    const petalDark = new THREE.MeshLambertMaterial({ color: 0xc22742 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 6), i % 2 === 0 ? petalMat : petalDark);
      p.scale.set(1.05, 0.16, 0.9);
      p.position.set(Math.cos(a) * 0.38, 0.06, Math.sin(a) * 0.38);
      p.rotation.y = -a;
      p.rotation.z = 0.22;
      blossom.add(p);
    }
    // Iconic protruding stamen column with golden pollen dots
    const stamen = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.048, 0.85, 7), new THREE.MeshLambertMaterial({ color: 0xf5d656 }));
    stamen.position.y = 0.42;
    blossom.add(stamen);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pollen = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 6), new THREE.MeshLambertMaterial({ color: 0xffbf24 }));
      pollen.position.set(Math.cos(a) * 0.08, 0.72 + (i % 2) * 0.09, Math.sin(a) * 0.08);
      blossom.add(pollen);
    }
    parent.add(blossom);

    animatedHooks.push((t) => {
      blossom.rotation.y = Math.sin(t * 1.1) * 0.1;
    });

    addDisplayBoard(parent, ex, new THREE.Vector3(-1.85, 0, 0), -Math.PI / 2, '#c7364e');
    addHotspotBeacon(parent, ex.id, 2.9);
  }

  function buildPinecone(parent, ex) {
    const topY = addStandardPedestal(parent, 1.55, 0.92, 1.45, false);
    const cone = new THREE.Group();
    cone.position.set(0, topY + 0.52, 0);

    const scaleMat1 = new THREE.MeshLambertMaterial({ color: 0x8a5632 });
    const scaleMat2 = new THREE.MeshLambertMaterial({ color: 0x734525 });
    // Layered spiral wooden pinecone scales
    const layers = 6;
    for (let ly = 0; ly < layers; ly++) {
      const t = ly / (layers - 1);
      const radius = Math.sin(t * Math.PI * 0.82 + 0.28) * 0.32;
      const count = Math.max(5, Math.round(9 - Math.abs(ly - 2.5) * 1.4));
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + ly * 0.55;
        const sc = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 5), ly % 2 === 0 ? scaleMat1 : scaleMat2);
        sc.position.set(Math.cos(a) * radius, -0.34 + t * 0.72, Math.sin(a) * radius);
        sc.rotation.z = -Math.cos(a) * 0.85;
        sc.rotation.x = Math.sin(a) * 0.85;
        cone.add(sc);
      }
    }
    parent.add(cone);

    addDisplayBoard(parent, ex, new THREE.Vector3(0, 0, -1.28), Math.PI, '#7a4f2b');
    addHotspotBeacon(parent, ex.id, 2.25);
  }

  function buildS1Energy(parent, ex) {
    const topY = addStandardPedestal(parent, 2.5, 0.72, 1.85, false);

    // Low-poly Wind Turbine (with spinning blades!)
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 1.65, 8), new THREE.MeshLambertMaterial({ color: 0xf4f7fa }));
    tower.position.set(-0.62, topY + 0.82, -0.15);
    parent.add(tower);

    const hub = new THREE.Group();
    hub.position.set(-0.62, topY + 1.64, -0.02);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 7), new THREE.MeshLambertMaterial({ color: 0x3b8c66 }));
    hub.add(nose);
    const bladeMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    for (let i = 0; i < 3; i++) {
      const bPivot = new THREE.Group();
      bPivot.rotation.z = (i * Math.PI * 2) / 3;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.72, 0.03), bladeMat);
      blade.position.y = 0.38;
      bPivot.add(blade);
      hub.add(bPivot);
    }
    parent.add(hub);
    animatedHooks.push((t) => {
      hub.rotation.z = -t * 2.4;
    });

    // Tilted Solar Panel Array
    const panelStand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.14), greenTrimMat);
    panelStand.position.set(0.56, topY + 0.21, 0.05);
    parent.add(panelStand);
    const solarFrame = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.72), new THREE.MeshLambertMaterial({ color: 0xd0d8e0 }));
    solarFrame.position.set(0.56, topY + 0.46, 0.05);
    solarFrame.rotation.x = 0.45;
    parent.add(solarFrame);
    const solarCell = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.64), new THREE.MeshLambertMaterial({ color: 0x1e4c8a }));
    solarCell.position.set(0.56, topY + 0.5, 0.07);
    solarCell.rotation.x = -Math.PI / 2 + 0.45;
    parent.add(solarCell);

    addDisplayBoard(parent, ex, new THREE.Vector3(1.55, 0, -1.15), Math.PI * 0.75, '#2b7a53');
    addHotspotBeacon(parent, ex.id, 3.05);
  }

  function buildS2Insulation(parent, ex) {
    const topY = addStandardPedestal(parent, 2.5, 0.72, 1.85, false);

    // Three-material mini test house (Wood / Foam / Metal-Glass) + warm heat lamp
    const mats = [
      { x: -0.68, color: 0xb67b48, tempH: 0.42, tempCol: 0x4ca862 }, // Wood
      { x: 0.0, color: 0xf4e3b8, tempH: 0.28, tempCol: 0x2f9ac4 },   // Insulation foam (coolest!)
      { x: 0.68, color: 0x8ea4b5, tempH: 0.75, tempCol: 0xe0523c }   // Metal (hottest!)
    ];
    for (const m of mats) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.62), new THREE.MeshLambertMaterial({ color: m.color }));
      box.position.set(m.x, topY + 0.31, 0.15);
      parent.add(box);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.32, 4), new THREE.MeshLambertMaterial({ color: 0x8c4734 }));
      roof.position.set(m.x, topY + 0.78, 0.15);
      roof.rotation.y = Math.PI / 4;
      parent.add(roof);

      // Thermometer indicator bar on front
      const therm = new THREE.Mesh(new THREE.BoxGeometry(0.08, m.tempH, 0.08), new THREE.MeshBasicMaterial({ color: m.tempCol }));
      therm.position.set(m.x, topY + m.tempH / 2 + 0.05, 0.56);
      parent.add(therm);
    }

    // Glowing overhead test sun lamp
    const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.55, 6), brassMat);
    lampPost.position.set(0, topY + 0.78, -0.58);
    parent.add(lampPost);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd25a }));
    bulb.position.set(0, topY + 1.5, -0.15);
    parent.add(bulb);

    addDisplayBoard(parent, ex, new THREE.Vector3(-1.55, 0, -1.15), -Math.PI * 0.75, '#b86a28');
    addHotspotBeacon(parent, ex.id, 2.85);
  }

  function buildS3Water(parent, ex) {
    const topY = addStandardPedestal(parent, 2.9, 0.74, 1.9, false);

    // Water Cycle Diorama: Ocean -> Evaporation -> Cloud -> Mountain -> River!
    const ocean = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 1.55), new THREE.MeshLambertMaterial({ color: 0x2689b8 }));
    ocean.position.set(-0.68, topY + 0.07, 0);
    parent.add(ocean);

    const land = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.24, 1.55), new THREE.MeshLambertMaterial({ color: 0x6ba656 }));
    land.position.set(0.65, topY + 0.12, 0);
    parent.add(land);

    // Mountain peak + snow cap
    const mtn = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.05, 6), new THREE.MeshLambertMaterial({ color: 0x6f7f6d }));
    mtn.position.set(0.88, topY + 0.72, -0.2);
    parent.add(mtn);
    const snow = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.36, 6), new THREE.MeshLambertMaterial({ color: 0xffffff }));
    snow.position.set(0.88, topY + 1.09, -0.2);
    parent.add(snow);

    // Winding blue river flowing back to ocean
    const river = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.05, 0.22), new THREE.MeshLambertMaterial({ color: 0x45b4e6 }));
    river.position.set(0.32, topY + 0.26, 0.25);
    river.rotation.y = 0.28;
    parent.add(river);

    // Fluffy low-poly clouds hovering above!
    const cloudMat = new THREE.MeshLambertMaterial({ color: 0xf7fbff });
    const cloud = new THREE.Group();
    cloud.position.set(0.15, topY + 1.55, 0);
    for (const [cx, cy, r] of [[-0.28, 0, 0.22], [0, 0.1, 0.28], [0.28, 0.02, 0.22], [0.55, -0.02, 0.2]]) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), cloudMat);
      puff.position.set(cx, cy, 0);
      cloud.add(puff);
    }
    parent.add(cloud);

    // Animated rising evaporation dots (left) & falling rain droplets (right)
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
    const topY = addStandardPedestal(parent, 2.4, 0.68, 1.85, false);

    // White Stevenson Screen (百葉箱)
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 0.42), woodPedestalMat);
    legs.position.set(-0.62, topY + 0.25, 0);
    parent.add(legs);
    const screenBox = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.56), new THREE.MeshLambertMaterial({ color: 0xffffff }));
    screenBox.position.set(-0.62, topY + 0.76, 0);
    parent.add(screenBox);
    const screenRoof = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.08, 0.68), new THREE.MeshLambertMaterial({ color: 0xdce7ef }));
    screenRoof.position.set(-0.62, topY + 1.07, 0);
    parent.add(screenRoof);

    // Spinning 3-Cup Anemometer (風速計)
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 1.55, 8), new THREE.MeshLambertMaterial({ color: 0x708290 }));
    mast.position.set(0.32, topY + 0.78, -0.1);
    parent.add(mast);

    const spinner = new THREE.Group();
    spinner.position.set(0.32, topY + 1.54, -0.1);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.03, 0.03), brassMat);
      arm.position.set(Math.cos(a) * 0.22, 0, Math.sin(a) * 0.22);
      arm.rotation.y = -a;
      spinner.add(arm);
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.085, 7, 6), new THREE.MeshLambertMaterial({ color: 0xe35b44 }));
      cup.position.set(Math.cos(a) * 0.44, 0, Math.sin(a) * 0.44);
      spinner.add(cup);
    }
    parent.add(spinner);
    animatedHooks.push((t) => {
      spinner.rotation.y = t * 3.2;
    });

    // Rain Gauge (雨量筒)
    const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.62, 10), glassMat);
    gauge.position.set(0.86, topY + 0.31, 0.35);
    parent.add(gauge);
    const waterLvl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.28, 10), new THREE.MeshLambertMaterial({ color: 0x4fb5e6 }));
    waterLvl.position.set(0.86, topY + 0.16, 0.35);
    parent.add(waterLvl);

    addDisplayBoard(parent, ex, new THREE.Vector3(-1.5, 0, -1.2), -Math.PI * 0.75, '#2b6d9c');
    addHotspotBeacon(parent, ex.id, 2.8);
  }

  function buildS5Gardener(parent, ex) {
    // Raised greenhouse planter bench with soil cutaway layers + seedlings + watering can
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.82, 1.55), woodPedestalMat);
    bench.position.y = 0.41;
    parent.add(bench);
    addShadowDisc(parent, 1.6);

    // Cutaway soil strata on front face
    const pebbleLayer = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.16, 1.38), new THREE.MeshLambertMaterial({ color: 0x9c988e }));
    pebbleLayer.position.y = 0.68;
    const soilLayer = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.22, 1.38), new THREE.MeshLambertMaterial({ color: 0x5c402c }));
    soilLayer.position.y = 0.86;
    parent.add(pebbleLayer, soilLayer);

    // Row of thriving seedlings
    for (let i = -2; i <= 2; i++) {
      const sx = i * 0.42;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.35 + (i + 2) * 0.07, 6), new THREE.MeshLambertMaterial({ color: 0x3b8f48 }));
      stem.position.set(sx, 1.12 + (i + 2) * 0.035, -0.15);
      parent.add(stem);
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16 + (i + 2) * 0.02, 0), new THREE.MeshLambertMaterial({ color: 0x50b35e }));
      crown.position.set(sx, 1.34 + (i + 2) * 0.07, -0.15);
      parent.add(crown);
    }

    // Cute green watering can on corner
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.28, 8), new THREE.MeshLambertMaterial({ color: 0x389c78 }));
    can.position.set(-0.85, 1.11, 0.38);
    parent.add(can);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.34, 6), new THREE.MeshLambertMaterial({ color: 0x389c78 }));
    spout.position.set(-0.66, 1.18, 0.38);
    spout.rotation.z = -0.85;
    parent.add(spout);

    addDisplayBoard(parent, ex, new THREE.Vector3(-1.55, 0, 1.15), -Math.PI * 0.25, '#2f824a');
    addHotspotBeacon(parent, ex.id, 2.45);
  }

  function buildX5Prism(parent, ex) {
    const topY = addStandardPedestal(parent, 2.2, 0.92, 1.4, false);

    // White light emitter box on left
    const emitter = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.28), new THREE.MeshLambertMaterial({ color: 0x2f3b40 }));
    emitter.position.set(-0.78, topY + 0.22, 0);
    parent.add(emitter);

    // Incoming white beam
    const whiteBeam = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    whiteBeam.position.set(-0.34, topY + 0.24, 0);
    parent.add(whiteBeam);

    // Triangular Glass Prism in center
    const prism = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.44, 3),
      new THREE.MeshLambertMaterial({ color: 0xdff8ff, transparent: true, opacity: 0.72 })
    );
    prism.position.set(0.05, topY + 0.26, 0);
    parent.add(prism);

    // Seven-color Rainbow Spectrum fanning out to the right!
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
    // News anchor desk / podium for X8 科學小記者
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.05, 0.95), greenTrimMat);
    desk.position.y = 0.525;
    parent.add(desk);
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.1, 1.08), woodPedestalMat);
    deskTop.position.y = 1.08;
    parent.add(deskTop);
    addShadowDisc(parent, 1.35, 0.95);

    // Microphone on stand
    const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.05, 8), new THREE.MeshLambertMaterial({ color: 0x2e363b }));
    micBase.position.set(0, 1.15, 0.18);
    const micStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.36, 6), brassMat);
    micStem.position.set(0, 1.32, 0.18);
    const micHead = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), new THREE.MeshLambertMaterial({ color: 0x3b4852 }));
    micHead.position.set(0, 1.52, 0.18);
    parent.add(micBase, micStem, micHead);

    // Studio camera on tripod beside desk
    const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.42), new THREE.MeshLambertMaterial({ color: 0x2f3b44 }));
    camBody.position.set(-0.78, 1.48, 0.12);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.18, 8), new THREE.MeshLambertMaterial({ color: 0x151a1f }));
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

    // Compute real world-space Box3 for the exhibit (sculpture + pedestal) and its sign board separately
    const exBox = new THREE.Box3();
    const bdBox = new THREE.Box3();
    group.traverse((child) => {
      if (!child.isMesh || child.userData.isShadow) return;
      let isBoard = false;
      let isBeacon = false;
      let cur = child;
      while (cur && cur !== group) {
        if (cur.userData.isBoard) isBoard = true;
        if (cur.userData.isBeacon) isBeacon = true;
        cur = cur.parent;
      }
      if (isBeacon) return;
      const meshBox = new THREE.Box3().setFromObject(child);
      if (isBoard) {
        bdBox.union(meshBox);
      } else {
        exBox.union(meshBox);
      }
    });
    if (!exBox.isEmpty()) exhibitBoxes.set(ex.id, exBox);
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
    boardBoxes,
    update,
    setExhibitCollectedVisual
  };
}
