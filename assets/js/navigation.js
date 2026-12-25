import * as THREE from '../vendor/three.module.min.js';
import { NAV_NODES, NAV_EDGES, EXHIBIT_MAP, getRoomForPoint } from './data.js';

export const PLAYER_RADIUS = 0.58;

// Circle vs AABB iterative sliding collision resolution
export function resolveCollision(pos, radius, colliders) {
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (!c.enabled) continue;
      const closestX = Math.max(c.minX, Math.min(pos.x, c.maxX));
      const closestZ = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          pos.x += (dx / dist) * overlap;
          pos.z += (dz / dist) * overlap;
        } else {
          // Center inside AABB: push out along smallest penetration axis
          const left = pos.x - c.minX;
          const right = c.maxX - pos.x;
          const top = pos.z - c.minZ;
          const bottom = c.maxZ - pos.z;
          const minPen = Math.min(left, right, top, bottom);
          if (minPen === left) pos.x = c.minX - radius;
          else if (minPen === right) pos.x = c.maxX + radius;
          else if (minPen === top) pos.z = c.minZ - radius;
          else pos.z = c.maxZ + radius;
        }
      }
    }
  }
}

// Build adjacency list once from NAV_NODES & NAV_EDGES
const ADJ = {};
for (const key of Object.keys(NAV_NODES)) ADJ[key] = [];
for (const [a, b] of NAV_EDGES) {
  const na = NAV_NODES[a];
  const nb = NAV_NODES[b];
  const w = Math.hypot(na.x - nb.x, na.z - nb.z);
  ADJ[a].push({ id: b, w });
  ADJ[b].push({ id: a, w });
}

function segmentBlocked(x1, z1, x2, z2, colliders, pad = 0.5) {
  const dist = Math.hypot(x2 - x1, z2 - z1);
  const steps = Math.max(2, Math.ceil(dist / 0.5));
  for (let s = 1; s < steps; s++) {
    const t = s / steps;
    const x = x1 + (x2 - x1) * t;
    const z = z1 + (z2 - z1) * t;
    for (const c of colliders) {
      if (!c.enabled) continue;
      if (x >= c.minX - pad && x <= c.maxX + pad && z >= c.minZ - pad && z <= c.maxZ + pad) {
        return true;
      }
    }
  }
  return false;
}

function nearestNode(x, z, colliders) {
  const room = getRoomForPoint(x, z).id;
  let bestUnblocked = null;
  let bestUnblockedDist = Infinity;
  let bestAny = null;
  let bestAnyDist = Infinity;

  for (const [id, n] of Object.entries(NAV_NODES)) {
    const d = Math.hypot(n.x - x, n.z - z);
    const sameRoomBonus = getRoomForPoint(n.x, n.z).id === room ? 0 : 12;
    if (d + sameRoomBonus < bestAnyDist) {
      bestAnyDist = d + sameRoomBonus;
      bestAny = id;
    }
    if (colliders && !segmentBlocked(x, z, n.x, n.z, colliders, 0.32) && d < bestUnblockedDist) {
      bestUnblockedDist = d;
      bestUnblocked = id;
    }
  }
  return bestUnblocked || bestAny;
}

export function findWaypointPath(startX, startZ, endX, endZ, colliders) {
  // Fast direct path if unobstructed
  if (colliders && !segmentBlocked(startX, startZ, endX, endZ, colliders, PLAYER_RADIUS)) {
    return [{ x: endX, z: endZ }];
  }

  const startId = nearestNode(startX, startZ, colliders);
  const endId = nearestNode(endX, endZ, colliders);
  if (!startId || !endId) return [{ x: endX, z: endZ }];

  // Dijkstra shortest path
  const dist = {};
  const prev = {};
  const unvisited = new Set(Object.keys(NAV_NODES));
  for (const k of unvisited) dist[k] = Infinity;
  dist[startId] = 0;

  while (unvisited.size > 0) {
    let u = null;
    let best = Infinity;
    for (const k of unvisited) {
      if (dist[k] < best) {
        best = dist[k];
        u = k;
      }
    }
    if (!u || best === Infinity) break;
    unvisited.delete(u);
    if (u === endId) break;
    for (const edge of ADJ[u]) {
      if (!unvisited.has(edge.id)) continue;
      const alt = dist[u] + edge.w;
      if (alt < dist[edge.id]) {
        dist[edge.id] = alt;
        prev[edge.id] = u;
      }
    }
  }

  const nodeIds = [];
  let cur = endId;
  while (cur) {
    nodeIds.unshift(cur);
    if (cur === startId) break;
    cur = prev[cur];
  }

  const pts = nodeIds.map((id) => ({ x: NAV_NODES[id].x, z: NAV_NODES[id].z }));
  pts.push({ x: endX, z: endZ });

  // Trim redundant first point if already very close
  while (pts.length > 1 && Math.hypot(pts[0].x - startX, pts[0].z - startZ) < 0.7) {
    pts.shift();
  }
  return pts;
}

export function computePathLength(fromX, fromZ, waypoints) {
  let total = 0;
  let cx = fromX;
  let cz = fromZ;
  for (const pt of waypoints) {
    total += Math.hypot(pt.x - cx, pt.z - cz);
    cx = pt.x;
    cz = pt.z;
  }
  return total;
}

// ============================================================================
// White Origami Paper Plane (白色摺紙燕) Guided Tour Controller
// ============================================================================
const ARRIVAL_EYE_Y = 1.9; // Elevated showcase eye height (>= 1.8m)

function projectBoxToNDC(box, cam) {
  const xs = [box.min.x, box.max.x];
  const ys = [box.min.y, box.max.y];
  const zs = [box.min.z, box.max.z];
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  let allInFront = true;
  const v = new THREE.Vector3();

  for (const x of xs) {
    for (const y of ys) {
      for (const z of zs) {
        v.set(x, y, z);
        // Check camera-space Z (in Three.js, visible points have camSpace.z < -near)
        const camSpace = v.clone().applyMatrix4(cam.matrixWorldInverse);
        if (camSpace.z > -cam.near) allInFront = false;
        v.project(cam);
        if (v.x < minX) minX = v.x;
        if (v.x > maxX) maxX = v.x;
        if (v.y < minY) minY = v.y;
        if (v.y > maxY) maxY = v.y;
        if (v.z < minZ) minZ = v.z;
        if (v.z > maxZ) maxZ = v.z;
      }
    }
  }

  const c = box.getCenter(new THREE.Vector3());
  const cCam = c.clone().applyMatrix4(cam.matrixWorldInverse);
  const centerInFront = cCam.z < -cam.near;
  c.project(cam);

  return {
    minX, maxX, minY, maxY, minZ, maxZ,
    allInFront,
    centerInFront,
    centerX: c.x,
    centerY: c.y
  };
}

// Accurate per-mesh OBB projection (eliminates phantom empty-air corners from rotated world AABBs!)
function projectMeshesToNDC(meshes, cam) {
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  let allInFront = true;
  let count = 0;
  const v = new THREE.Vector3();
  const camSpace = new THREE.Vector3();
  const instMat = new THREE.Matrix4();
  const worldMat = new THREE.Matrix4();

  for (let mIdx = 0; mIdx < meshes.length; mIdx++) {
    const mesh = meshes[mIdx];
    if (!mesh.visible || !mesh.geometry) continue;
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    const bb = mesh.geometry.boundingBox;
    if (!bb || bb.isEmpty()) continue;

    const xs = [bb.min.x, bb.max.x];
    const ys = [bb.min.y, bb.max.y];
    const zs = [bb.min.z, bb.max.z];

    if (mesh.isInstancedMesh) {
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, instMat);
        worldMat.multiplyMatrices(mesh.matrixWorld, instMat);
        for (const x of xs) {
          for (const y of ys) {
            for (const z of zs) {
              v.set(x, y, z).applyMatrix4(worldMat);
              camSpace.copy(v).applyMatrix4(cam.matrixWorldInverse);
              if (camSpace.z > -cam.near) allInFront = false;
              v.project(cam);
              if (v.x < minX) minX = v.x;
              if (v.x > maxX) maxX = v.x;
              if (v.y < minY) minY = v.y;
              if (v.y > maxY) maxY = v.y;
              if (v.z < minZ) minZ = v.z;
              if (v.z > maxZ) maxZ = v.z;
              count++;
            }
          }
        }
      }
    } else if (mesh.userData.isHighPolyScan && mesh.geometry.attributes.position) {
      // Sample actual mesh vertices for high-poly scans so rotated sub-mesh AABBs never bloat NDC bounds
      const posAttr = mesh.geometry.attributes.position;
      const stride = Math.max(1, Math.floor(posAttr.count / 160));
      for (let i = 0; i < posAttr.count; i += stride) {
        v.fromBufferAttribute(posAttr, i).applyMatrix4(mesh.matrixWorld);
        camSpace.copy(v).applyMatrix4(cam.matrixWorldInverse);
        if (camSpace.z > -cam.near) allInFront = false;
        v.project(cam);
        if (v.x < minX) minX = v.x;
        if (v.x > maxX) maxX = v.x;
        if (v.y < minY) minY = v.y;
        if (v.y > maxY) maxY = v.y;
        if (v.z < minZ) minZ = v.z;
        if (v.z > maxZ) maxZ = v.z;
        count++;
      }
    } else {
      for (const x of xs) {
        for (const y of ys) {
          for (const z of zs) {
            v.set(x, y, z).applyMatrix4(mesh.matrixWorld);
            camSpace.copy(v).applyMatrix4(cam.matrixWorldInverse);
            if (camSpace.z > -cam.near) allInFront = false;
            v.project(cam);
            if (v.x < minX) minX = v.x;
            if (v.x > maxX) maxX = v.x;
            if (v.y < minY) minY = v.y;
            if (v.y > maxY) maxY = v.y;
            if (v.z < minZ) minZ = v.z;
            if (v.z > maxZ) maxZ = v.z;
            count++;
          }
        }
      }
    }
  }

  if (count === 0) return null;
  return {
    minX, maxX, minY, maxY, minZ, maxZ,
    allInFront,
    centerInFront: allInFront,
    centerX: (minX + maxX) * 0.5,
    centerY: (minY + maxY) * 0.5
  };
}

export class PaperPlaneTour {
  constructor(scene, colliders, callbacks, options = null) {
    this.scene = scene;
    this.colliders = colliders;
    this.callbacks = callbacks || {};
    // Support either options object { camera, boardPositions, exhibitBoxes, boardBoxes } or legacy Map
    if (options instanceof Map) {
      this.camera = null;
      this.boardPositions = options;
      this.exhibitBoxes = new Map();
      this.coreBoxes = new Map();
      this.coreMeshes = new Map();
      this.boardBoxes = new Map();
    } else {
      const opts = options || {};
      this.camera = opts.camera || null;
      this.boardPositions = opts.boardPositions || new Map();
      this.exhibitBoxes = opts.exhibitBoxes || new Map();
      this.coreBoxes = opts.coreBoxes || new Map();
      this.coreMeshes = opts.coreMeshes || new Map();
      this.boardBoxes = opts.boardBoxes || new Map();
    }

    this.activeTour = null;
    this.stopIndex = 0;
    this.state = 'idle'; // 'idle' | 'flying' | 'arrived'
    this.waypoints = [];
    this.targetExhibit = null;
    this.arrivalSpot = null;

    this.planeGroup = this._createOrigamiPlaneMesh();
    this.planeGroup.visible = false;
    this.scene.add(this.planeGroup);

    // Subtle sparkle trail dots behind paper plane
    this.trailDots = [];
    const dotGeo = new THREE.SphereGeometry(0.036, 6, 6);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc, transparent: true, opacity: 0.75 });
    for (let i = 0; i < 10; i++) {
      const m = new THREE.Mesh(dotGeo, dotMat.clone());
      m.visible = false;
      this.scene.add(m);
      this.trailDots.push({ mesh: m, age: i * 0.12 });
    }
    this.trailTimer = 0;
    this.trailCursor = 0;
    this.planePos = new THREE.Vector3();
    this.planeHeading = 0;
    this.planeScale = 0.62;
  }

  _getExhibitFocusY(ex) {
    if (!ex) return 1.35;
    if (ex.id === 'brachiosaurus') return 2.55;
    if (ex.id === 'ocean_guard') return 1.65;
    if (ex.id === 'triceratops' || ex.id === 'hibiscus_flower' || ex.id === 's1_energy') return 1.48;
    return 1.35;
  }

  _isSpotClear(x, z, radius = PLAYER_RADIUS + 0.1) {
    const p = new THREE.Vector3(x, 1.65, z);
    resolveCollision(p, radius, this.colliders);
    return Math.hypot(p.x - x, p.z - z) < 0.01;
  }

  _isSightlineClear(fromX, fromZ, ex) {
    // Check that no wall or OTHER exhibit blocks the view from (fromX, fromZ) to ex.pos
    const dx = ex.pos.x - fromX;
    const dz = ex.pos.z - fromZ;
    const dist = Math.hypot(dx, dz);
    const steps = Math.max(4, Math.ceil(dist / 0.45));
    const selfTag = `exhibit:${ex.id}`;
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      const x = fromX + dx * t;
      const z = fromZ + dz * t;
      for (const c of this.colliders) {
        if (!c.enabled || c.tag === selfTag) continue;
        if (x >= c.minX - 0.15 && x <= c.maxX + 0.15 && z >= c.minZ - 0.15 && z <= c.maxZ + 0.15) {
          return false;
        }
      }
    }
    return true;
  }

  _projectExhibitCore(exId, cam, fallbackBox) {
    const meshes = this.coreMeshes.get(exId);
    if (meshes && meshes.length > 0) {
      const p = projectMeshesToNDC(meshes, cam);
      if (p) return p;
    }
    return projectBoxToNDC(fallbackBox, cam);
  }

  _getShowcaseEyeY(ex, coreCenter, hDist) {
    // Elevated high three-quarter viewpoint (~32.5 deg depression) for Sea Turtle
    if (ex.id === 'sea_turtle') {
      const depRad = THREE.MathUtils.degToRad(32.5);
      return THREE.MathUtils.clamp(coreCenter.y + hDist * Math.tan(depRad), 2.5, 3.65);
    }
    // Elevated specimen-table viewpoint (~35 deg depression) for the flat disarticulated Triceratops table!
    if (ex.id === 'triceratops') {
      const depRad = THREE.MathUtils.degToRad(35.0);
      return THREE.MathUtils.clamp(coreCenter.y + hDist * Math.tan(depRad), 2.8, 4.4);
    }
    return ARRIVAL_EYE_Y;
  }

  _getTargetFillSpec(ex) {
    // Ichthyosaur: pull back so whole fossil slab + tilted museum stand fit cleanly (~0.72 coreW)
    if (ex.id === 'ichthyosaur') return { minFill: 0.68, peakFill: 0.72, liveMin: 0.68, maxNdcBound: 0.78, tightPeak: true };
    // Triceratops specimen table: whole flat fossil table cleanly framed from above (~0.80 coreW)
    if (ex.id === 'triceratops') return { minFill: 0.75, peakFill: 0.8, liveMin: 0.76, maxNdcBound: 0.82, tightPeak: true };
    return { minFill: 0.95, peakFill: 1.08, liveMin: 0.9, maxNdcBound: 0.88, tightPeak: false };
  }

  _computeShowcaseSpot(ex) {
    // Closed-loop render-level showcase camera solver using:
    //  1. Per-exhibit designated showcaseDir (front-side 3/4 diagonal for skeletons/long exhibits)
    //  2. Accurate per-mesh OBB projection (no phantom rotated-AABB inflation!) + board Box3
    //  3. Strict ZERO 2D NDC overlap (<= 0.02 NDC) between board and core specimen
    const exRoomId = getRoomForPoint(ex.pos.x, ex.pos.z).id;
    const exBox =
      this.exhibitBoxes.get(ex.id) ||
      new THREE.Box3(
        new THREE.Vector3(ex.pos.x - ex.collider.halfX, 0, ex.pos.z - ex.collider.halfZ),
        new THREE.Vector3(ex.pos.x + ex.collider.halfX, 2.4, ex.pos.z + ex.collider.halfZ)
      );
    // CORE specimen box (the actual fossil/animal/plant excluding pedestal, rock slab, and board!)
    const coreBox = this.coreBoxes.get(ex.id) || exBox;
    const bdBox = this.boardBoxes.get(ex.id) || null;
    const coreCenter = coreBox.getCenter(new THREE.Vector3());
    const coreSize = coreBox.getSize(new THREE.Vector3());

    // Normalize exhibit's anatomical front axis & designated showcase direction
    const rawFrontX = ex.frontDir ? ex.frontDir.x : ex.viewPos.x - ex.pos.x;
    const rawFrontZ = ex.frontDir ? ex.frontDir.z : ex.viewPos.z - ex.pos.z;
    const frontLen = Math.hypot(rawFrontX, rawFrontZ) || 1;
    const frontX = rawFrontX / frontLen;
    const frontZ = rawFrontZ / frontLen;

    const rawShowX = ex.showcaseDir ? ex.showcaseDir.x : rawFrontX;
    const rawShowZ = ex.showcaseDir ? ex.showcaseDir.z : rawFrontZ;
    const showLen = Math.hypot(rawShowX, rawShowZ) || 1;
    const showX = rawShowX / showLen;
    const showZ = rawShowZ / showLen;
    const showRightX = -showZ;
    const showRightZ = showX;

    const fovDeg = this.camera ? this.camera.fov : 62;
    const aspect = this.camera ? this.camera.aspect : 1280 / 800;
    const fovRad = THREE.MathUtils.degToRad(fovDeg);
    const testCam = new THREE.PerspectiveCamera(fovDeg, aspect, 0.08, 90);
    testCam.rotation.order = 'YXZ';

    // Allow stepping right up close (staying collision-free!) so the CORE specimen itself fills ~half screen width (>= 0.95 NDC)!
    const minFitDist = Math.max(
      1.05,
      (coreSize.y * 0.38) / Math.tan(fovRad / 2) + Math.min(coreSize.x, coreSize.z) * 0.25
    );
    const maxDist = Math.max(minFitDist + 4.4, ex.id === 'brachiosaurus' ? 11.4 : 7.0);

    // Search cone centred on ex.showcaseDir first (broad enough for long fossils to open their profile cleanly)
    const coneOffsetsDeg = [0, -5, 5, -10, 10, -15, 15, -20, 20, -25, 25, -30, 30];
    const panAnglesDeg = [0, 3, -3, 6, -6, 10, -10];

    let best = null;
    let bestScore = -Infinity;

    for (const offDeg of coneOffsetsDeg) {
      const offRad = THREE.MathUtils.degToRad(offDeg);
      const cosO = Math.cos(offRad);
      const sinO = Math.sin(offRad);
      const ux = showX * cosO + showRightX * sinO;
      const uz = showZ * cosO + showRightZ * sinO;

      // Angle relative to anatomical front axis: never behind (>75°), and for skeletons/long
      // exhibits never head-on (<20°; target 30–55° front-side 3/4 profile).
      const frontDot = THREE.MathUtils.clamp(ux * frontX + uz * frontZ, -1, 1);
      const angleFromFrontDeg = (Math.acos(frontDot) * 180) / Math.PI;
      if (angleFromFrontDeg > 75) continue;
      if (ex.isLongProfile && angleFromFrontDeg < 20) continue;

      for (let d = maxDist; d >= minFitDist; d -= 0.15) {
        const cx = coreCenter.x + ux * d;
        const cz = coreCenter.z + uz * d;
        if (getRoomForPoint(cx, cz).id !== exRoomId) continue;
        if (!this._isSpotClear(cx, cz, PLAYER_RADIUS + 0.04)) continue;
        if (!this._isSightlineClear(cx, cz, ex)) continue;

        const isWideClear = this._isSpotClear(cx, cz, 1.15);
        const edx = coreCenter.x - cx;
        const edz = coreCenter.z - cz;
        const hDist = Math.hypot(edx, edz) || 1;
        const spotEyeY = this._getShowcaseEyeY(ex, coreCenter, hDist);
        const baseYaw = Math.atan2(-edx, -edz);
        const targetY =
          ex.id === 'sea_turtle'
            ? coreCenter.y + 0.04
            : ex.id === 'triceratops'
            ? coreCenter.y
            : coreCenter.y + Math.min(0.18, coreSize.y * 0.06);
        const basePitch = THREE.MathUtils.clamp(Math.atan2(targetY - spotEyeY, hDist), -0.72, 0.38);
        const fillSpec = this._getTargetFillSpec(ex);

        for (const panDeg of panAnglesDeg) {
          const yaw = baseYaw + THREE.MathUtils.degToRad(panDeg);
          const pitch = basePitch;

          testCam.position.set(cx, spotEyeY, cz);
          testCam.rotation.set(pitch, yaw, 0, 'YXZ');
          testCam.updateMatrixWorld(true);
          testCam.updateProjectionMatrix();

          const coreProj = this._projectExhibitCore(ex.id, testCam, coreBox);
          if (!coreProj.allInFront) continue;
          // Hard constraint: ALL core exhibit geometry within [-bound, +bound] NDC
          const nb = fillSpec.maxNdcBound;
          if (
            coreProj.minX < -nb ||
            coreProj.maxX > nb ||
            coreProj.minY < -nb ||
            coreProj.maxY > nb
          ) {
            continue;
          }

          let bdProj = null;
          let overlapNDC = 0;
          if (bdBox) {
            bdProj = projectBoxToNDC(bdBox, testCam);
            if (bdProj.allInFront || bdProj.centerInFront) {
              const ox = Math.max(0, Math.min(coreProj.maxX, bdProj.maxX) - Math.max(coreProj.minX, bdProj.minX));
              const oy = Math.max(0, Math.min(coreProj.maxY, bdProj.maxY) - Math.max(coreProj.minY, bdProj.minY));
              overlapNDC = Math.min(ox, oy);
              // Strict ZERO OVERLAP between CORE specimen and sign board (at most 0.02 NDC!)
              if (overlapNDC > 0.02) continue;
            }
          }

          const coreWidthNDC = coreProj.maxX - coreProj.minX;
          const coreHeightNDC = coreProj.maxY - coreProj.minY;
          const fillBonus =
            coreWidthNDC >= fillSpec.minFill
              ? 165.0 - Math.abs(coreWidthNDC - fillSpec.peakFill) * (fillSpec.tightPeak ? 120.0 : 32.0)
              : coreWidthNDC * 155.0;
          const openBonus = coreWidthNDC >= fillSpec.minFill && isWideClear ? 5.0 : 0.0;
          const heightScore = 20.0 - Math.abs(coreHeightNDC - 0.85) * 16.0;
          const centerScore = 24.0 - Math.abs(coreProj.centerX) * 45.0;
          const hudClearBonus = coreProj.maxY <= 0.72 ? 6.0 : 0.0;
          const zeroOverlapBonus = overlapNDC === 0 ? 18.0 : 0.0;
          const dirScore = 22.0 - Math.abs(offDeg) * 0.7 - Math.abs(panDeg) * 0.9;
          const profileBonus =
            ex.isLongProfile && angleFromFrontDeg >= 30 && angleFromFrontDeg <= 55 ? 12.0 : 0.0;

          const score =
            openBonus +
            fillBonus +
            zeroOverlapBonus +
            heightScore +
            centerScore +
            hudClearBonus +
            dirScore +
            profileBonus;

          if (score > bestScore) {
            bestScore = score;
            best = {
              x: cx,
              z: cz,
              eyeY: spotEyeY,
              yaw,
              pitch,
              dist: hDist,
              angleFromFrontDeg,
              overlapNDC,
              coreProj,
              bdProj
            };
          }
        }
      }
    }

    if (best) return best;

    const fallbackDist = Math.hypot(ex.viewPos.x - coreCenter.x, ex.viewPos.z - coreCenter.z) || 1;
    const fallbackEyeY = this._getShowcaseEyeY(ex, coreCenter, fallbackDist);
    const fallbackPos = new THREE.Vector3(ex.viewPos.x, fallbackEyeY, ex.viewPos.z);
    const view = this._getExhibitViewingAngles(fallbackPos, ex);
    const fallbackPitch =
      ex.id === 'sea_turtle' || ex.id === 'triceratops'
        ? THREE.MathUtils.clamp(Math.atan2(coreCenter.y + 0.04 - fallbackEyeY, fallbackDist), -0.72, 0.38)
        : view.pitch;
    return {
      x: ex.viewPos.x,
      z: ex.viewPos.z,
      eyeY: fallbackEyeY,
      yaw: view.yaw,
      pitch: fallbackPitch,
      dist: fallbackDist,
      angleFromFrontDeg: 0,
      overlapNDC: 0
    };
  }

  _getExhibitViewingAngles(fromPos, ex) {
    const edx = ex.pos.x - fromPos.x;
    const edz = ex.pos.z - fromPos.z;
    const horizDist = Math.hypot(edx, edz) || 1;
    const focusY = this._getExhibitFocusY(ex);
    const yaw = Math.atan2(-edx, -edz);
    const pitch = THREE.MathUtils.clamp(Math.atan2(focusY - fromPos.y, horizDist), -0.45, 0.45);
    return { yaw, pitch, focusY };
  }

  _getParkedPlanePos(ex, elapsed = 0, viewOrigin = null) {
    // Park gracefully off to the upper side of the exhibit (never between camera & exhibit!)
    const origin = viewOrigin || this.arrivalSpot || ex.viewPos;
    const vx = ex.pos.x - origin.x;
    const vz = ex.pos.z - origin.z;
    const vLen = Math.hypot(vx, vz) || 1;
    const dirX = vx / vLen;
    const dirZ = vz / vLen;
    // Right perpendicular vector in XZ plane relative to camera->exhibit sightline
    let rightX = -dirZ;
    let rightZ = dirX;

    // If the sign board sits on the right side of the sightline, park the paper plane on the
    // opposite upper-left side so framing stays balanced and uncluttered!
    const board = this.boardPositions.get(ex.id);
    if (board) {
      const bSide = (board.x - ex.pos.x) * rightX + (board.z - ex.pos.z) * rightZ;
      if (bSide > 0.2) {
        rightX = -rightX;
        rightZ = -rightZ;
      }
    }

    const focusY = this._getExhibitFocusY(ex);
    const sideOffset = ex.id === 'brachiosaurus' ? 2.4 : 1.55;
    const bob = Math.sin(elapsed * 2.4) * 0.08;
    return new THREE.Vector3(
      ex.pos.x + rightX * sideOffset + dirX * 0.25,
      Math.min(3.8, focusY + 1.25) + bob,
      ex.pos.z + rightZ * sideOffset + dirZ * 0.25
    );
  }

  _createOrigamiPlaneMesh() {
    const g = new THREE.Group();

    const whiteMat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    const shadeMat = new THREE.MeshLambertMaterial({ color: 0xe3eef5, side: THREE.DoubleSide });
    const accentMat = new THREE.MeshBasicMaterial({ color: 0xf5c85c, side: THREE.DoubleSide });

    // Origami Swallow / Paper Plane (pointed nose along -Z)
    const wingGeoL = new THREE.BufferGeometry();
    wingGeoL.setAttribute(
      'position',
      new THREE.BufferAttribute(
        new Float32Array([
          0, 0, -0.44,      // nose
          -0.46, 0.05, 0.28, // left wingtip
          -0.06, 0.02, 0.24  // inner left tail
        ]),
        3
      )
    );
    wingGeoL.computeVertexNormals();

    const wingGeoR = new THREE.BufferGeometry();
    wingGeoR.setAttribute(
      'position',
      new THREE.BufferAttribute(
        new Float32Array([
          0, 0, -0.44,
          0.06, 0.02, 0.24,
          0.46, 0.05, 0.28
        ]),
        3
      )
    );
    wingGeoR.computeVertexNormals();

    // Central folded keel (V-hull underneath)
    const keelL = new THREE.BufferGeometry();
    keelL.setAttribute(
      'position',
      new THREE.BufferAttribute(
        new Float32Array([
          0, 0, -0.44,
          -0.06, 0.02, 0.24,
          0, -0.14, 0.18
        ]),
        3
      )
    );
    keelL.computeVertexNormals();

    const keelR = new THREE.BufferGeometry();
    keelR.setAttribute(
      'position',
      new THREE.BufferAttribute(
        new Float32Array([
          0, 0, -0.44,
          0, -0.14, 0.18,
          0.06, 0.02, 0.24
        ]),
        3
      )
    );
    keelR.computeVertexNormals();

    const leftWing = new THREE.Mesh(wingGeoL, whiteMat);
    const rightWing = new THREE.Mesh(wingGeoR, whiteMat);
    const leftKeel = new THREE.Mesh(keelL, shadeMat);
    const rightKeel = new THREE.Mesh(keelR, shadeMat);

    // Subtle golden stripe along nose spine so it pops clearly against bright cream walls
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.012, 0.56), accentMat);
    spine.position.set(0, 0.02, -0.08);

    // Gentle glowing halo aura under plane
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.24, 16),
      new THREE.MeshBasicMaterial({ color: 0xffe082, side: THREE.DoubleSide, transparent: true, opacity: 0.45 })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.y = -0.16;

    this.leftWingMesh = leftWing;
    this.rightWingMesh = rightWing;

    g.add(leftWing, rightWing, leftKeel, rightKeel, spine, halo);
    return g;
  }

  get isActive() {
    return this.state !== 'idle';
  }

  getPlanePosition() {
    return this.planeGroup.visible ? this.planePos : null;
  }

  startTour(tour, playerPos) {
    this.activeTour = tour;
    this.stopIndex = 0;
    this._beginCurrentStop(playerPos);
  }

  nextStop(playerPos) {
    if (!this.activeTour) return;
    if (this.stopIndex + 1 < this.activeTour.stops.length) {
      this.stopIndex += 1;
      this._beginCurrentStop(playerPos);
    } else {
      const completedTour = this.activeTour;
      this.stop('completed');
      if (this.callbacks.onComplete) this.callbacks.onComplete(completedTour);
    }
  }

  _beginCurrentStop(playerPos) {
    const stop = this.activeTour.stops[this.stopIndex];
    const ex = EXHIBIT_MAP[stop.exhibitId];
    this.targetExhibit = ex;
    this.arrivalSpot = this._computeShowcaseSpot(ex);
    this.waypoints = findWaypointPath(
      playerPos.x,
      playerPos.z,
      this.arrivalSpot.x,
      this.arrivalSpot.z,
      this.colliders
    );
    this.state = 'flying';

    // Place paper plane comfortably ahead of player along the route (at least 2.4m ahead)
    this.planeScale = 0.62;
    this.planeGroup.scale.setScalar(this.planeScale);
    this.planePos.set(playerPos.x, 2.02, playerPos.z);
    if (this.waypoints.length > 0) {
      const dx = this.waypoints[0].x - playerPos.x;
      const dz = this.waypoints[0].z - playerPos.z;
      const d = Math.hypot(dx, dz) || 1;
      const initialLead = Math.min(2.8, Math.max(1.8, d * 0.65));
      this.planePos.x += (dx / d) * initialLead;
      this.planePos.z += (dz / d) * initialLead;
      this.planeHeading = Math.atan2(-dx, -dz);
    }
    this.planeGroup.position.copy(this.planePos);
    this.planeGroup.visible = true;

    this._emitUpdate(computePathLength(playerPos.x, playerPos.z, this.waypoints));
  }

  stop(reason = 'manual') {
    if (this.state === 'idle') return;
    this.state = 'idle';
    this.activeTour = null;
    this.targetExhibit = null;
    this.arrivalSpot = null;
    this.waypoints = [];
    this.planeGroup.visible = false;
    for (const d of this.trailDots) d.mesh.visible = false;
    if (this.callbacks.onStop) this.callbacks.onStop(reason);
  }

  _emitUpdate(distanceMeters) {
    if (!this.activeTour || !this.callbacks.onUpdate) return;
    const stop = this.activeTour.stops[this.stopIndex];
    this.callbacks.onUpdate({
      tour: this.activeTour,
      stop,
      stopIndex: this.stopIndex,
      totalStops: this.activeTour.stops.length,
      exhibit: this.targetExhibit,
      state: this.state,
      distanceMeters: Math.max(0, distanceMeters)
    });
  }

  update(dt, elapsed, playerState) {
    if (this.state === 'idle' || !this.activeTour) return;

    // Wing flutter animation
    const flap = Math.sin(elapsed * 7.5) * 0.08;
    this.leftWingMesh.rotation.z = flap;
    this.rightWingMesh.rotation.z = -flap;

    if (this.state === 'flying') {
      const targetPt = this.waypoints[0];
      if (!targetPt) {
        this._arrive(playerState);
        return;
      }

      const dx = targetPt.x - playerState.pos.x;
      const dz = targetPt.z - playerState.pos.z;
      const distToWp = Math.hypot(dx, dz);

      const walkSpeed = 4.6;
      const step = Math.min(distToWp, walkSpeed * dt);
      if (distToWp > 0.001) {
        playerState.pos.x += (dx / distToWp) * step;
        playerState.pos.z += (dz / distToWp) * step;
        resolveCollision(playerState.pos, PLAYER_RADIUS, this.colliders);
      }

      // Compute paper plane lead position (~2.8m ahead along the remaining polyline,
      // seamlessly transitioning to the exhibit side-perch during final approach so the
      // plane never sits right in front of the player's camera!).
      const parkedPos = this._getParkedPlanePos(this.targetExhibit, elapsed);
      const extendedWaypoints = [...this.waypoints, { x: parkedPos.x, z: parkedPos.z }];
      let leadX = parkedPos.x;
      let leadZ = parkedPos.z;
      let remLead = 2.8;
      let curX = playerState.pos.x;
      let curZ = playerState.pos.z;
      for (const wp of extendedWaypoints) {
        const segX = wp.x - curX;
        const segZ = wp.z - curZ;
        const segLen = Math.hypot(segX, segZ);
        if (segLen >= remLead && segLen > 0.001) {
          leadX = curX + (segX / segLen) * remLead;
          leadZ = curZ + (segZ / segLen) * remLead;
          remLead = 0;
          break;
        }
        remLead -= segLen;
        curX = wp.x;
        curZ = wp.z;
        leadX = wp.x;
        leadZ = wp.z;
      }

      const remToStop = computePathLength(playerState.pos.x, playerState.pos.z, this.waypoints);
      // Smoothly lift eye height to showcase height during final 2.5m approach
      const desiredArrivalEyeY = (this.arrivalSpot && this.arrivalSpot.eyeY) || ARRIVAL_EYE_Y;
      const targetEyeY = remToStop < 2.5 ? THREE.MathUtils.lerp(desiredArrivalEyeY, 1.65, remToStop / 2.5) : 1.65;
      playerState.pos.y += (targetEyeY - playerState.pos.y) * Math.min(1, dt * 5.0);
      const targetScale = remToStop < 2.2 ? THREE.MathUtils.lerp(0.32, 0.62, remToStop / 2.2) : 0.62;
      this.planeScale += (targetScale - this.planeScale) * Math.min(1, dt * 6.0);
      this.planeGroup.scale.setScalar(this.planeScale);

      const targetPlaneY =
        remToStop < 2.4
          ? THREE.MathUtils.lerp(parkedPos.y, 2.02, remToStop / 2.4)
          : 2.02 + Math.sin(elapsed * 3.4) * 0.12;
      const prevPlaneX = this.planePos.x;
      const prevPlaneZ = this.planePos.z;
      this.planePos.x += (leadX - this.planePos.x) * Math.min(1, dt * 9.5);
      this.planePos.z += (leadZ - this.planePos.z) * Math.min(1, dt * 9.5);
      this.planePos.y += (targetPlaneY - this.planePos.y) * Math.min(1, dt * 6.5);

      // Guarantee the paper plane never dips too close to the camera around sharp corners
      const pDx = this.planePos.x - playerState.pos.x;
      const pDz = this.planePos.z - playerState.pos.z;
      const pDist = Math.hypot(pDx, pDz);
      const minClearance = 2.0;
      if (pDist < minClearance) {
        const dirX = pDist > 0.01 ? pDx / pDist : leadX - playerState.pos.x;
        const dirZ = pDist > 0.01 ? pDz / pDist : leadZ - playerState.pos.z;
        const dLen = Math.hypot(dirX, dirZ) || 1;
        this.planePos.x = playerState.pos.x + (dirX / dLen) * minClearance;
        this.planePos.z = playerState.pos.z + (dirZ / dLen) * minClearance;
      }
      this.planeGroup.position.copy(this.planePos);

      // Plane orientation & banking
      const mvX = this.planePos.x - prevPlaneX;
      const mvZ = this.planePos.z - prevPlaneZ;
      if (Math.hypot(mvX, mvZ) > 0.001) {
        const desiredHeading = Math.atan2(-mvX, -mvZ);
        let diff = desiredHeading - this.planeHeading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.planeHeading += diff * Math.min(1, dt * 7);
        this.planeGroup.rotation.y = this.planeHeading;
        this.planeGroup.rotation.z = THREE.MathUtils.clamp(-diff * 1.4, -0.45, 0.45);
        this.planeGroup.rotation.x = Math.sin(elapsed * 3.4) * 0.06;
      }

      // Smoothly turn player camera toward the paper plane while flying, and smoothly
      // blend toward the solved showcase framing (yaw & pitch) during the last 2.4m.
      if (remToStop < 2.4 && this.arrivalSpot) {
        let yDiff = this.arrivalSpot.yaw - playerState.yaw;
        while (yDiff > Math.PI) yDiff -= Math.PI * 2;
        while (yDiff < -Math.PI) yDiff += Math.PI * 2;
        playerState.yaw += yDiff * Math.min(1, dt * 6.0);
        playerState.pitch += (this.arrivalSpot.pitch - playerState.pitch) * Math.min(1, dt * 5.0);
      } else {
        const lookDx = this.planePos.x - playerState.pos.x;
        const lookDz = this.planePos.z - playerState.pos.z;
        if (Math.hypot(lookDx, lookDz) > 0.25) {
          const desiredYaw = Math.atan2(-lookDx, -lookDz);
          let yDiff = desiredYaw - playerState.yaw;
          while (yDiff > Math.PI) yDiff -= Math.PI * 2;
          while (yDiff < -Math.PI) yDiff += Math.PI * 2;
          playerState.yaw += yDiff * Math.min(1, dt * 4.2);
        }
        playerState.pitch += (-0.04 - playerState.pitch) * Math.min(1, dt * 3.5);
      }

      // Advance waypoint when reached
      const isLast = this.waypoints.length === 1;
      const reachThresh = isLast ? 0.35 : 0.72;
      if (Math.hypot(targetPt.x - playerState.pos.x, targetPt.z - playerState.pos.z) < reachThresh) {
        this.waypoints.shift();
        if (this.waypoints.length === 0) {
          this._arrive(playerState);
          return;
        }
      }

      // Update sparkle trail
      this.trailTimer += dt;
      if (this.trailTimer > 0.08) {
        this.trailTimer = 0;
        const dot = this.trailDots[this.trailCursor];
        dot.mesh.position.copy(this.planePos);
        dot.mesh.visible = true;
        dot.age = 0;
        this.trailCursor = (this.trailCursor + 1) % this.trailDots.length;
      }
      for (const dot of this.trailDots) {
        if (!dot.mesh.visible) continue;
        dot.age += dt;
        const life = Math.max(0, 1 - dot.age / 0.85);
        dot.mesh.scale.setScalar(0.3 + life * 0.85);
        dot.mesh.material.opacity = life * 0.7;
        if (life <= 0) dot.mesh.visible = false;
      }

      this._emitUpdate(remToStop);
    } else if (this.state === 'arrived' && this.targetExhibit) {
      // Keep paper plane scaled down and parked gently off to the upper side of the exhibit
      // so it never blocks the camera view of the exhibit!
      const ex = this.targetExhibit;
      const parked = this._getParkedPlanePos(ex, elapsed, this.arrivalSpot);
      this.planeScale += (0.32 - this.planeScale) * Math.min(1, dt * 6.0);
      this.planeGroup.scale.setScalar(this.planeScale);
      this.planePos.lerp(parked, Math.min(1, dt * 6.0));
      this.planeGroup.position.copy(this.planePos);
      // Face gently toward the player from the side perch
      const toPlayerYaw = Math.atan2(-(playerState.pos.x - this.planePos.x), -(playerState.pos.z - this.planePos.z));
      this.planeGroup.rotation.y = toPlayerYaw;
      this.planeGroup.rotation.z = Math.sin(elapsed * 2.2) * 0.08;
      this.planeGroup.rotation.x = 0.04;

      // Maintain showcase eye height and solved showcase yaw/pitch (so board stays off-centre!)
      const spot = this.arrivalSpot;
      const targetArrEyeY = (spot && spot.eyeY) || ARRIVAL_EYE_Y;
      playerState.pos.y += (targetArrEyeY - playerState.pos.y) * Math.min(1, dt * 6.0);
      if (spot) {
        let yDiff = spot.yaw - playerState.yaw;
        while (yDiff > Math.PI) yDiff -= Math.PI * 2;
        while (yDiff < -Math.PI) yDiff += Math.PI * 2;
        playerState.yaw += yDiff * Math.min(1, dt * 6.5);
        playerState.pitch += (spot.pitch - playerState.pitch) * Math.min(1, dt * 5.5);
      }
    }
  }

  _refineArrivalLive(playerState, ex) {
    // Runtime self-correction using the ACTUAL live camera:
    // Measure true rendered NDC width of the exhibit core; if < 0.90 NDC, step forward along the
    // camera view direction in small collision-safe increments (keeping the info board outside the
    // central zone and overlap <= 0.02) until width >= 0.90 or movement is blocked.
    const cam = this.camera;
    if (!cam || !ex) return;

    const exRoomId = getRoomForPoint(ex.pos.x, ex.pos.z).id;
    const exBox =
      this.exhibitBoxes.get(ex.id) ||
      new THREE.Box3(
        new THREE.Vector3(ex.pos.x - ex.collider.halfX, 0, ex.pos.z - ex.collider.halfZ),
        new THREE.Vector3(ex.pos.x + ex.collider.halfX, 2.4, ex.pos.z + ex.collider.halfZ)
      );
    const coreBox = this.coreBoxes.get(ex.id) || exBox;
    const bdBox = this.boardBoxes.get(ex.id) || null;
    const coreCenter = coreBox.getCenter(new THREE.Vector3());
    const coreSize = coreBox.getSize(new THREE.Vector3());

    const evaluateAt = (cx, cy, cz, yaw, pitch) => {
      cam.position.set(cx, cy, cz);
      cam.rotation.set(pitch, yaw, 0, 'YXZ');
      cam.updateMatrixWorld(true);
      cam.updateProjectionMatrix();

      const cp = this._projectExhibitCore(ex.id, cam, coreBox);
      if (!cp.allInFront) return null;
      if (cp.minX < -0.90 || cp.maxX > 0.90 || cp.minY < -0.90 || cp.maxY > 0.90) return null;

      let ov = 0;
      let boardInCenter = false;
      if (bdBox) {
        const bp = projectBoxToNDC(bdBox, cam);
        if (bp.allInFront || bp.centerInFront) {
          const ox = Math.max(0, Math.min(cp.maxX, bp.maxX) - Math.max(cp.minX, bp.minX));
          const oy = Math.max(0, Math.min(cp.maxY, bp.maxY) - Math.max(cp.minY, bp.minY));
          ov = Math.min(ox, oy);
          if (ov > 0.02) return null;
          // Keep info board out of the central zone when fully visible
          if (bp.allInFront && Math.abs(bp.centerX) <= 0.45 && bp.maxY >= -0.50) {
            boardInCenter = true;
          }
        }
      }
      if (boardInCenter) return null;
      return { coreW: cp.maxX - cp.minX, ov, cp };
    };

    // Sync live camera to current arrival pose and measure initial live NDC width
    cam.position.copy(playerState.pos);
    cam.rotation.set(playerState.pitch, playerState.yaw, 0, 'YXZ');
    cam.updateMatrixWorld(true);
    cam.updateProjectionMatrix();

    let curEval = evaluateAt(
      playerState.pos.x,
      playerState.pos.y,
      playerState.pos.z,
      playerState.yaw,
      playerState.pitch
    );
    let curCoreW = curEval
      ? curEval.coreW
      : (() => {
          const p = this._projectExhibitCore(ex.id, cam, coreBox);
          return p.maxX - p.minX;
        })();
    let curOv = curEval ? curEval.ov : 0;

    const fillSpec = this._getTargetFillSpec(ex);
    if (curCoreW < fillSpec.liveMin) {
      const fwdX = -Math.sin(playerState.yaw);
      const fwdZ = -Math.cos(playerState.yaw);
      const rightX = -fwdZ;
      const rightZ = fwdX;
      const stepDist = 0.08;
      const maxSteps = 55;
      const latOffsets = [0, 0.08, -0.08];
      const panTweaksDeg = [0, 2, -2, 4, -4];

      for (let step = 0; step < maxSteps && curCoreW < fillSpec.liveMin; step++) {
        let accepted = null;
        for (const lat of latOffsets) {
          const nx = playerState.pos.x + fwdX * stepDist + rightX * lat;
          const nz = playerState.pos.z + fwdZ * stepDist + rightZ * lat;
          if (getRoomForPoint(nx, nz).id !== exRoomId) continue;

          // Respect existing collision system & player radius strictly
          const colTest = new THREE.Vector3(nx, playerState.pos.y, nz);
          resolveCollision(colTest, PLAYER_RADIUS, this.colliders);
          if (Math.hypot(colTest.x - nx, colTest.z - nz) > 0.004) continue;
          if (!this._isSightlineClear(nx, nz, ex)) continue;

          const edx = coreCenter.x - nx;
          const edz = coreCenter.z - nz;
          const hDist = Math.hypot(edx, edz) || 1;
          const ny = this._getShowcaseEyeY(ex, coreCenter, hDist);
          const targetY =
            ex.id === 'sea_turtle'
              ? coreCenter.y + 0.04
              : ex.id === 'triceratops'
              ? coreCenter.y
              : coreCenter.y + Math.min(0.18, coreSize.y * 0.06);
          const baseYaw = Math.atan2(-edx, -edz);
          const pitch = THREE.MathUtils.clamp(Math.atan2(targetY - ny, hDist), -0.72, 0.38);

          for (const panDeg of panTweaksDeg) {
            const yaw = baseYaw + THREE.MathUtils.degToRad(panDeg);
            const ev = evaluateAt(nx, ny, nz, yaw, pitch);
            if (ev && ev.coreW > curCoreW + 0.002) {
              const nb = fillSpec.maxNdcBound;
              if (ev.cp.minX < -nb || ev.cp.maxX > nb || ev.cp.minY < -nb || ev.cp.maxY > nb) {
                continue;
              }
              if (!accepted || ev.coreW > accepted.ev.coreW) {
                accepted = { nx, ny, nz, yaw, pitch, hDist, ev };
              }
              break;
            }
          }
          if (accepted) break;
        }

        if (!accepted) break; // Movement blocked by collision, framing bounds, or board overlap
        playerState.pos.set(accepted.nx, accepted.ny, accepted.nz);
        playerState.yaw = accepted.yaw;
        playerState.pitch = accepted.pitch;
        curCoreW = accepted.ev.coreW;
        curOv = accepted.ev.ov;
        if (this.arrivalSpot) {
          this.arrivalSpot.x = accepted.nx;
          this.arrivalSpot.z = accepted.nz;
          this.arrivalSpot.eyeY = accepted.ny;
          this.arrivalSpot.yaw = accepted.yaw;
          this.arrivalSpot.pitch = accepted.pitch;
          this.arrivalSpot.dist = accepted.hDist;
          this.arrivalSpot.overlapNDC = curOv;
        }
      }
    }

    // Final live-camera sync & console telemetry
    cam.position.copy(playerState.pos);
    cam.rotation.set(playerState.pitch, playerState.yaw, 0, 'YXZ');
    cam.updateMatrixWorld(true);
    cam.updateProjectionMatrix();
    const finalDist = Math.hypot(coreCenter.x - playerState.pos.x, coreCenter.z - playerState.pos.z);
    const pitchDeg = THREE.MathUtils.radToDeg(playerState.pitch);
    console.log(
      `[showcase] ${ex.id} final coreW=${curCoreW.toFixed(3)} (${(curCoreW * 50).toFixed(1)}% screenW) dist=${finalDist.toFixed(2)}m eyeY=${playerState.pos.y.toFixed(2)}m pitch=${pitchDeg.toFixed(1)}deg ov=${curOv.toFixed(3)}`
    );
  }

  _arrive(playerState) {
    this.state = 'arrived';
    // Settle cleanly at the real-NDC-solved showcase viewing spot & orientation
    if (this.targetExhibit) {
      const spot = this.arrivalSpot || this._computeShowcaseSpot(this.targetExhibit);
      this.arrivalSpot = spot;
      playerState.pos.x = spot.x;
      playerState.pos.y = spot.eyeY || ARRIVAL_EYE_Y;
      playerState.pos.z = spot.z;
      resolveCollision(playerState.pos, PLAYER_RADIUS, this.colliders);

      playerState.yaw = spot.yaw;
      playerState.pitch = spot.pitch;

      // Runtime live-camera self-correction: step closer if actual live NDC width < 0.90
      this._refineArrivalLive(playerState, this.targetExhibit);

      // Sync live camera immediately & log verified camera pose for sea_turtle cross-check
      if (this.camera) {
        this.camera.position.copy(playerState.pos);
        this.camera.rotation.set(playerState.pitch, playerState.yaw, 0, 'YXZ');
        this.camera.updateMatrixWorld(true);
        if (this.targetExhibit.id === 'sea_turtle') {
          console.log(
            `[showcase] sea_turtle camPos=(${this.camera.position.x.toFixed(2)},${this.camera.position.y.toFixed(2)},${this.camera.position.z.toFixed(2)}) pitchDeg=${THREE.MathUtils.radToDeg(this.camera.rotation.x).toFixed(1)}`
          );
        }
      }

      const parked = this._getParkedPlanePos(this.targetExhibit, 0, this.arrivalSpot);
      this.planePos.copy(parked);
      this.planeScale = 0.28;
      this.planeGroup.scale.setScalar(this.planeScale);
      this.planeGroup.position.copy(this.planePos);
    }
    for (const d of this.trailDots) d.mesh.visible = false;

    this._emitUpdate(0);
    if (this.callbacks.onArrive) {
      this.callbacks.onArrive({
        tour: this.activeTour,
        stop: this.activeTour.stops[this.stopIndex],
        stopIndex: this.stopIndex,
        totalStops: this.activeTour.stops.length,
        exhibit: this.targetExhibit
      });
    }
  }
}
