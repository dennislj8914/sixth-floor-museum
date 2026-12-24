import * as THREE from '../vendor/three.module.min.js';
import { EXHIBIT_MAP } from './data.js';
import { resolveCollision, findWaypointPath, PLAYER_RADIUS } from './navigation.js';

const MAX_PITCH = 0.96; // ~55 degrees (safely within ±60 degrees)

export class MuseumControls {
  constructor({
    canvas,
    camera,
    scene,
    playerState,
    colliders,
    floorMeshes,
    wallMeshes = [],
    interactables,
    interactableDoors,
    woodenDoorState,
    joystickEl,
    joystickKnobEl,
    onManualInput,
    onExhibitSelected,
    onTogglePause
  }) {
    this.canvas = canvas;
    this.camera = camera;
    this.scene = scene;
    this.playerState = playerState;
    this.colliders = colliders;
    this.floorMeshes = floorMeshes;
    this.wallMeshes = wallMeshes;
    this.interactables = interactables;
    this.interactableDoors = interactableDoors;
    this.woodenDoorState = woodenDoorState;
    this.onManualInput = onManualInput || (() => {});
    this.onExhibitSelected = onExhibitSelected || (() => {});
    this.onTogglePause = onTogglePause || (() => {});

    this.keys = new Set();
    this.paused = false;
    this.sensitivity = 1.0;
    this.moveSpeedScale = 1.0;

    // Click-to-walk state
    this.walkPath = [];
    this.pendingExhibitId = null;
    this.stuckTimer = 0;

    // Floor click target marker ring
    this.marker = this._createFloorMarker();
    this.marker.visible = false;
    this.scene.add(this.marker);

    // Pointer drag / click state
    this.activeLookPointerId = null;
    this.downX = 0;
    this.downY = 0;
    this.lastX = 0;
    this.lastY = 0;
    this.dragDistance = 0;

    // Mobile virtual joystick state
    this.joyEl = joystickEl;
    this.joyKnob = joystickKnobEl;
    this.joyPointerId = null;
    this.joyX = 0;
    this.joyY = 0;

    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();

    this._bindEvents();
  }

  _createFloorMarker() {
    const g = new THREE.Group();
    const ring1 = new THREE.Mesh(
      new THREE.RingGeometry(0.24, 0.34, 24),
      new THREE.MeshBasicMaterial({ color: 0x2b8a64, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
    );
    ring1.rotation.x = -Math.PI / 2;
    ring1.position.y = 0.03;

    const ring2 = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.48, 24),
      new THREE.MeshBasicMaterial({ color: 0xf4c45c, side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
    );
    ring2.rotation.x = -Math.PI / 2;
    ring2.position.y = 0.032;

    g.add(ring1, ring2);
    this.markerOuter = ring2;
    return g;
  }

  cancelAutoWalk() {
    this.walkPath = [];
    this.pendingExhibitId = null;
    this.marker.visible = false;
  }

  walkToPoint(x, z, exhibitId = null) {
    this.walkPath = findWaypointPath(this.playerState.pos.x, this.playerState.pos.z, x, z, this.colliders);
    this.pendingExhibitId = exhibitId;
    this.stuckTimer = 0;
    this.marker.position.set(x, 0, z);
    this.marker.visible = true;
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        this.onTogglePause();
        return;
      }
      if (this.paused) return;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      this.keys.add(e.code);

      if (
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
          e.code
        )
      ) {
        this.cancelAutoWalk();
        this.onManualInput();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.activeLookPointerId = null;
      this._resetJoystick();
    });

    // Canvas pointer drag-to-look & click-to-walk / click-exhibit
    this.canvas.addEventListener('pointerdown', (e) => {
      if (this.paused) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (this.activeLookPointerId !== null) return;
      this.activeLookPointerId = e.pointerId;
      this.downX = this.lastX = e.clientX;
      this.downY = this.lastY = e.clientY;
      this.dragDistance = 0;
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch (_) {}
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.paused) return;
      if (e.pointerId !== this.activeLookPointerId) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.dragDistance += Math.hypot(dx, dy);

      if (this.dragDistance > 4) {
        this.onManualInput();
      }

      const yawFactor = 0.0016 * this.sensitivity;
      const pitchFactor = 0.0011 * this.sensitivity;
      this.playerState.yaw -= dx * yawFactor;
      this.playerState.pitch = THREE.MathUtils.clamp(
        this.playerState.pitch - dy * pitchFactor,
        -MAX_PITCH,
        MAX_PITCH
      );
    });

    const endLook = (e) => {
      if (e.pointerId !== this.activeLookPointerId) return;
      this.activeLookPointerId = null;
      try {
        this.canvas.releasePointerCapture(e.pointerId);
      } catch (_) {}

      if (!this.paused && this.dragDistance < 8) {
        this._handleCanvasClick(e.clientX, e.clientY);
      }
    };
    this.canvas.addEventListener('pointerup', endLook);
    this.canvas.addEventListener('pointercancel', endLook);

    // Virtual joystick events (mobile / touch)
    if (this.joyEl && this.joyKnob) {
      const updateJoyFromEvent = (e) => {
        const rect = this.joyEl.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const maxR = rect.width * 0.36;
        let dx = e.clientX - cx;
        let dy = e.clientY - cy;
        const len = Math.hypot(dx, dy);
        if (len > maxR) {
          dx = (dx / len) * maxR;
          dy = (dy / len) * maxR;
        }
        this.joyX = dx / maxR;
        this.joyY = dy / maxR;
        this.joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
        if (Math.hypot(this.joyX, this.joyY) > 0.08) {
          this.cancelAutoWalk();
          this.onManualInput();
        }
      };

      this.joyEl.addEventListener('pointerdown', (e) => {
        if (this.paused) return;
        e.stopPropagation();
        e.preventDefault();
        this.joyPointerId = e.pointerId;
        try {
          this.joyEl.setPointerCapture(e.pointerId);
        } catch (_) {}
        updateJoyFromEvent(e);
      });

      this.joyEl.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.joyPointerId) return;
        e.stopPropagation();
        e.preventDefault();
        updateJoyFromEvent(e);
      });

      const endJoy = (e) => {
        if (e.pointerId !== this.joyPointerId) return;
        e.stopPropagation();
        this._resetJoystick();
      };
      this.joyEl.addEventListener('pointerup', endJoy);
      this.joyEl.addEventListener('pointercancel', endJoy);
    }
  }

  _resetJoystick() {
    this.joyPointerId = null;
    this.joyX = 0;
    this.joyY = 0;
    if (this.joyKnob) this.joyKnob.style.transform = 'translate(0px, 0px)';
  }

  _handleCanvasClick(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.camera);

    // Determine nearest wall distance so clicks never pass through walls into other halls
    let wallDist = Infinity;
    if (this.wallMeshes.length > 0) {
      const wallHits = this.raycaster.intersectObjects(this.wallMeshes, false);
      if (wallHits.length > 0) wallDist = wallHits[0].distance;
    }

    // 1. Check exhibit or exhibit sign/board click FIRST (prioritized over floor movement)
    const exHits = this.raycaster.intersectObjects(this.interactables, false);
    const validExHit = exHits.find((h) => h.distance < 34 && h.distance <= wallDist + 0.25);
    if (validExHit) {
      const exId = validExHit.object.userData.exhibitId;
      const ex = EXHIBIT_MAP[exId];
      if (ex) {
        this.onManualInput();
        const dist = Math.hypot(ex.pos.x - this.playerState.pos.x, ex.pos.z - this.playerState.pos.z);
        if (dist <= 8.5 || validExHit.distance <= 8.5) {
          this.cancelAutoWalk();
          // Face the clicked exhibit cleanly before opening its observation panel
          const edx = ex.pos.x - this.playerState.pos.x;
          const edz = ex.pos.z - this.playerState.pos.z;
          this.playerState.yaw = Math.atan2(-edx, -edz);
          this.onExhibitSelected(exId);
        } else {
          // Walk smoothly to viewing position and automatically open observation panel on arrival
          this.walkToPoint(ex.viewPos.x, ex.viewPos.z, exId);
        }
        return;
      }
    }

    // 2. Check wooden entrance door click
    const doorHits = this.raycaster.intersectObjects(this.interactableDoors, false);
    if (doorHits.length > 0 && doorHits[0].distance < 10 && doorHits[0].distance <= wallDist + 0.25) {
      this.woodenDoorState.manualPinned = !this.woodenDoorState.manualPinned;
      return;
    }

    // 3. Click floor to walk (raycast)
    const floorHits = this.raycaster.intersectObjects(this.floorMeshes, false);
    const validFloorHit = floorHits.find((h) => h.distance < 34 && h.distance <= wallDist + 0.15);
    if (validFloorHit) {
      const p = validFloorHit.point;
      this.onManualInput();
      this.walkToPoint(p.x, p.z, null);
    }
  }

  update(dt, elapsed) {
    if (this.paused) return;

    // Q / E keyboard turning
    const turnSpeed = 1.45 * this.sensitivity;
    if (this.keys.has('KeyQ')) this.playerState.yaw += turnSpeed * dt;
    if (this.keys.has('KeyE')) this.playerState.yaw -= turnSpeed * dt;

    // Movement input (WASD + Arrows + Virtual Joystick)
    let forward = 0;
    let strafe = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafe += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafe -= 1;

    if (Math.hypot(this.joyX, this.joyY) > 0.08) {
      strafe += this.joyX;
      forward -= this.joyY;
    }

    const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 1.72 : 1.0;
    const baseSpeed = 4.35 * this.moveSpeedScale * sprint;

    if (Math.abs(forward) > 0.01 || Math.abs(strafe) > 0.01) {
      const len = Math.hypot(forward, strafe);
      if (len > 1) {
        forward /= len;
        strafe /= len;
      }
      const sinY = Math.sin(this.playerState.yaw);
      const cosY = Math.cos(this.playerState.yaw);
      // Forward vector in Three.js camera yaw convention: (-sinY, -cosY)
      // Right vector: (cosY, -sinY)
      const vx = (-sinY * forward + cosY * strafe) * baseSpeed * dt;
      const vz = (-cosY * forward - sinY * strafe) * baseSpeed * dt;

      this.playerState.pos.x += vx;
      this.playerState.pos.z += vz;
      resolveCollision(this.playerState.pos, PLAYER_RADIUS, this.colliders);
    } else if (this.walkPath.length > 0) {
      // Click-floor / click-exhibit auto-walk
      const target = this.walkPath[0];
      const dx = target.x - this.playerState.pos.x;
      const dz = target.z - this.playerState.pos.z;
      const dist = Math.hypot(dx, dz);

      const walkSpeed = 4.4 * this.moveSpeedScale;
      const prevX = this.playerState.pos.x;
      const prevZ = this.playerState.pos.z;
      if (dist > 0.001) {
        const step = Math.min(dist, walkSpeed * dt);
        this.playerState.pos.x += (dx / dist) * step;
        this.playerState.pos.z += (dz / dist) * step;
        resolveCollision(this.playerState.pos, PLAYER_RADIUS, this.colliders);
      }

      // Gently turn toward walking direction if user is not dragging camera
      if (this.activeLookPointerId === null && dist > 0.35) {
        const desiredYaw = Math.atan2(-dx, -dz);
        let yDiff = desiredYaw - this.playerState.yaw;
        while (yDiff > Math.PI) yDiff -= Math.PI * 2;
        while (yDiff < -Math.PI) yDiff += Math.PI * 2;
        this.playerState.yaw += yDiff * Math.min(1, dt * 3.8);
      }

      const moved = Math.hypot(this.playerState.pos.x - prevX, this.playerState.pos.z - prevZ);
      if (moved < 0.004 && dist > 0.45) {
        this.stuckTimer += dt;
        if (this.stuckTimer > 0.7) {
          const exToOpen = this.pendingExhibitId;
          this.cancelAutoWalk();
          if (exToOpen) {
            const ex = EXHIBIT_MAP[exToOpen];
            if (ex && Math.hypot(ex.pos.x - this.playerState.pos.x, ex.pos.z - this.playerState.pos.z) <= 7.5) {
              this.onExhibitSelected(exToOpen);
            }
          }
          return;
        }
      } else {
        this.stuckTimer = 0;
      }

      const isFinalWp = this.walkPath.length === 1;
      const reachDist = isFinalWp && this.pendingExhibitId ? 0.65 : 0.48;
      if (Math.hypot(target.x - this.playerState.pos.x, target.z - this.playerState.pos.z) < reachDist) {
        this.walkPath.shift();
        if (this.walkPath.length === 0) {
          const exToOpen = this.pendingExhibitId;
          this.cancelAutoWalk();
          if (exToOpen) {
            const ex = EXHIBIT_MAP[exToOpen];
            if (ex) {
              const edx = ex.pos.x - this.playerState.pos.x;
              const edz = ex.pos.z - this.playerState.pos.z;
              this.playerState.yaw = Math.atan2(-edx, -edz);
            }
            this.onExhibitSelected(exToOpen);
          }
        }
      }
    }

    // Animate floor click marker
    if (this.marker.visible) {
      const pulse = 1 + Math.sin(elapsed * 5.2) * 0.14;
      this.markerOuter.scale.setScalar(pulse);
    }
  }
}
