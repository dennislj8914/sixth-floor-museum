import * as THREE from '../vendor/three.module.min.js';
import { NAV_NODES, NAV_EDGES, EXHIBIT_MAP, getRoomForPoint } from './data.js';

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
  if (colliders && !segmentBlocked(startX, startZ, endX, endZ, colliders, 0.42)) {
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
export class PaperPlaneTour {
  constructor(scene, colliders, callbacks) {
    this.scene = scene;
    this.colliders = colliders;
    this.callbacks = callbacks || {};

    this.activeTour = null;
    this.stopIndex = 0;
    this.state = 'idle'; // 'idle' | 'flying' | 'arrived'
    this.waypoints = [];
    this.targetExhibit = null;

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
    this.waypoints = findWaypointPath(playerPos.x, playerPos.z, ex.viewPos.x, ex.viewPos.z, this.colliders);
    this.state = 'flying';

    // Place paper plane slightly ahead of player
    this.planePos.set(playerPos.x, 1.95, playerPos.z);
    if (this.waypoints.length > 0) {
      const dx = this.waypoints[0].x - playerPos.x;
      const dz = this.waypoints[0].z - playerPos.z;
      const d = Math.hypot(dx, dz) || 1;
      this.planePos.x += (dx / d) * Math.min(2.2, d * 0.6);
      this.planePos.z += (dz / d) * Math.min(2.2, d * 0.6);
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
        resolveCollision(playerState.pos, 0.42, this.colliders);
      }

      // Compute paper plane lead position (~2.4m ahead along the remaining polyline)
      let leadX = targetPt.x;
      let leadZ = targetPt.z;
      let remLead = 2.4;
      let curX = playerState.pos.x;
      let curZ = playerState.pos.z;
      for (const wp of this.waypoints) {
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

      const targetPlaneY = 1.92 + Math.sin(elapsed * 3.4) * 0.14;
      const prevPlaneX = this.planePos.x;
      const prevPlaneZ = this.planePos.z;
      this.planePos.x += (leadX - this.planePos.x) * Math.min(1, dt * 6.0);
      this.planePos.z += (leadZ - this.planePos.z) * Math.min(1, dt * 6.0);
      this.planePos.y += (targetPlaneY - this.planePos.y) * Math.min(1, dt * 5.0);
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
        this.planeGroup.rotation.x = Math.sin(elapsed * 3.4) * 0.08;
      }

      // Smoothly turn player camera toward the paper plane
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

      // Advance waypoint when reached
      const isLast = this.waypoints.length === 1;
      const reachThresh = isLast ? 0.55 : 0.75;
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

      const remDist = computePathLength(playerState.pos.x, playerState.pos.z, this.waypoints);
      this._emitUpdate(remDist);
    } else if (this.state === 'arrived' && this.targetExhibit) {
      // Gently circle paper plane above the exhibit & aim camera smoothly at the exhibit
      const ex = this.targetExhibit;
      const orbitA = elapsed * 1.4;
      this.planePos.set(
        ex.pos.x + Math.cos(orbitA) * 0.85,
        2.55 + Math.sin(elapsed * 2.8) * 0.14,
        ex.pos.z + Math.sin(orbitA) * 0.85
      );
      this.planeGroup.position.copy(this.planePos);
      this.planeGroup.rotation.y = -orbitA;
      this.planeGroup.rotation.z = 0.2;
      this.planeGroup.rotation.x = 0.04;

      // Turn player toward exhibit
      const edx = ex.pos.x - playerState.pos.x;
      const edz = ex.pos.z - playerState.pos.z;
      const desiredYaw = Math.atan2(-edx, -edz);
      let yDiff = desiredYaw - playerState.yaw;
      while (yDiff > Math.PI) yDiff -= Math.PI * 2;
      while (yDiff < -Math.PI) yDiff += Math.PI * 2;
      playerState.yaw += yDiff * Math.min(1, dt * 4.8);
      playerState.pitch += (-0.06 - playerState.pitch) * Math.min(1, dt * 4.0);
    }
  }

  _arrive(playerState) {
    this.state = 'arrived';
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
