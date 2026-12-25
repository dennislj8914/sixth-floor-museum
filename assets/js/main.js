import * as THREE from '../vendor/three.module.min.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import {
  MUSEUM_INFO,
  STATIONS,
  EXPLORATIONS,
  EXHIBITS,
  EXHIBIT_MAP,
  TOURS,
  getRoomForPoint
} from './data.js';
import { buildArchitecture } from './architecture.js';
import { buildExhibits } from './exhibits.js';
import { PaperPlaneTour } from './navigation.js';
import { MuseumControls } from './controls.js';

const STORAGE_KEY = 'tpomps_6f_museum_v1';

// ============================================================================
// Persistent Progress State
// ============================================================================
const progress = {
  collected: new Set(),
  completedTours: new Set()
};

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed.collected)) {
      parsed.collected.forEach((id) => {
        if (EXHIBIT_MAP[id]) progress.collected.add(id);
      });
    }
    if (Array.isArray(parsed.completedTours)) {
      parsed.completedTours.forEach((id) => progress.completedTours.add(id));
    }
  } catch (_) {}
}

function saveProgress() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        collected: [...progress.collected],
        completedTours: [...progress.completedTours]
      })
    );
  } catch (_) {}
}

// ============================================================================
// DOM References
// ============================================================================
const $ = (id) => document.getElementById(id);
const canvas = $('viewport');
const loadingScreen = $('loading-screen');
const loadingFill = $('loading-fill');
const loadingStatus = $('loading-status');
const locationLabel = $('location-label');
const badgeCompendium = $('badge-compendium');
const badgeNotebook = $('badge-notebook');
const nearbyPrompt = $('nearby-prompt');
const btnNearbyObserve = $('btn-nearby-observe');
const nearbyMission = $('nearby-mission');
const joystickZone = $('joystick-zone');
const joystickKnob = $('joystick-knob');
const toastEl = $('toast');

// Tour Card elements
const tourCard = $('tour-card');
const tourStepPill = $('tour-step-pill');
const tourRouteName = $('tour-route-name');
const tourTargetName = $('tour-target-name');
const tourDistance = $('tour-distance');
const tourFlyHint = $('tour-fly-hint');
const tourArrivalBox = $('tour-arrival-box');
const tourNarration = $('tour-narration');
const btnTourNext = $('btn-tour-next');
const btnTourObserve = $('btn-tour-observe');
const btnTourStop = $('btn-tour-stop');

// Modals
const modalIds = [
  'modal-observe',
  'modal-compendium',
  'modal-notebook',
  'modal-tours',
  'modal-congrats',
  'modal-pause'
];

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

function setLoadingProgress(pct, text) {
  loadingFill.style.width = `${pct}%`;
  loadingStatus.textContent = text;
}

// ============================================================================
// Three.js Scene Initialization
// ============================================================================
setLoadingProgress(18, '正在啟動 3D 繪圖引擎…');

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xefe8d8);
scene.fog = new THREE.Fog(0xefe8d8, 30, 60);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.08, 90);
camera.rotation.order = 'YXZ';

// Museum gallery lighting: warm ambient balance so real spotlight pools & soft shadows read clearly!
const hemiLight = new THREE.HemisphereLight(0xfff4de, 0x705840, 0.34);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff0d0, 0.78);
sunLight.position.set(16, 26, 14);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 1024;
sunLight.shadow.mapSize.height = 1024;
sunLight.shadow.camera.near = 6;
sunLight.shadow.camera.far = 68;
sunLight.shadow.camera.left = -30;
sunLight.shadow.camera.right = 30;
sunLight.shadow.camera.top = 20;
sunLight.shadow.camera.bottom = -34;
sunLight.shadow.bias = -0.0005;
sunLight.shadow.radius = 2.6;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0xd9ecff, 0.14);
fillLight.position.set(-16, 12, -14);
scene.add(fillLight);

// Dedicated warm museum SpotLight casting crisp soft shadows onto the Central Brachiosaurus centerpiece
const heroSpot = new THREE.SpotLight(0xffd78c, 26, 20, Math.PI / 5.0, 0.48, 1.0);
heroSpot.position.set(1.6, 6.45, 1.4);
heroSpot.target.position.set(0, 0.8, -2.0);
heroSpot.castShadow = true;
heroSpot.shadow.mapSize.width = 1024;
heroSpot.shadow.mapSize.height = 1024;
heroSpot.shadow.bias = -0.0004;
scene.add(heroSpot, heroSpot.target);

// Physically tuned gallery spotlights (decay=1.0, focused cone & penumbra) so warm pools visibly
// illuminate key exhibits and surrounding floors, with subtle volumetric gallery light cones!
const gallerySpots = [
  [0, 6.45, -2.0, 0xffd994, 0, 16, true],      // Brachiosaurus subtle volumetric cone (heroSpot lights it)
  [-8.2, 6.0, -25.8, 0xffd58e, 20, 14, true],  // Triceratops
  [0, 6.0, -28.6, 0xffd996, 18, 13, true],     // Ammonite
  [8.2, 6.0, -25.8, 0xffd58e, 20, 14, true],   // Ichthyosaur
  [-8.6, 5.9, -18.6, 0xffda98, 15, 12, false], // Dino Egg
  [8.6, 5.9, -18.6, 0xffda98, 15, 12, false],  // Dino Claw
  [-25.4, 5.4, -1.2, 0xbef0ff, 22, 14, true],  // Loggerhead Sea Turtle aquarium
  [-17.8, 5.4, -8.2, 0xffdca0, 15, 12, false], // Turtle Skull
  [25.4, 5.6, -1.0, 0xffe09c, 22, 14, true],   // Hibiscus Flower
  [18.0, 5.6, -7.8, 0xe2ffc2, 15, 12, false],  // Hibiscus Leaf
  [17.8, 5.6, 6.0, 0xffda98, 15, 12, false]    // Pine Cone
];
const spotCanGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.24, 10);
const spotCanMat = new THREE.MeshStandardMaterial({ color: 0x26322d, roughness: 0.4, metalness: 0.65 });
const spotLensGeo = new THREE.CircleGeometry(0.11, 10);
const spotLensMat = new THREE.MeshBasicMaterial({ color: 0xfff3c8 });
const beamConeGeo = new THREE.ConeGeometry(2.15, 5.2, 20, 1, true);
for (const [sx, sy, sz, col, inten, dist, withBeam] of gallerySpots) {
  if (inten > 0) {
    const sp = new THREE.SpotLight(col, inten, dist, Math.PI / 5.4, 0.48, 1.0);
    sp.position.set(sx, sy, sz + 0.35);
    sp.target.position.set(sx, 0.6, sz);
    scene.add(sp, sp.target);
  }

  // Ceiling track spotlight fixture
  const can = new THREE.Mesh(spotCanGeo, spotCanMat);
  can.position.set(sx, sy + 0.1, sz + 0.35);
  can.rotation.x = 0.08;
  const lens = new THREE.Mesh(spotLensGeo, spotLensMat);
  lens.position.set(sx, sy - 0.03, sz + 0.34);
  lens.rotation.x = Math.PI / 2 + 0.08;
  scene.add(can, lens);

  if (withBeam) {
    const beam = new THREE.Mesh(
      beamConeGeo,
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.055,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    beam.position.set(sx, sy - 2.6, sz + 0.12);
    scene.add(beam);
  }
}

// Gentle warm room fill lights (balanced so spotlight pools & shadows remain clearly readable!)
const wingLights = [
  [0, 5.4, -2, 0xffefd0, 2.6, 22],       // Central Hall
  [0, 5.2, -23, 0xffe4be, 2.4, 24],      // Dragon Skeleton Hall
  [-21, 4.8, -1, 0xd4eefc, 2.5, 24],     // Animal Ecology Hall
  [21, 5.0, -1, 0xecffde, 3.0, 26],      // Botanical Greenhouse Hall
  [0, 4.1, 14.5, 0xffefd0, 3.2, 14]      // 6F Lift Lobby
];
for (const [lx, ly, lz, col, inten, dist] of wingLights) {
  const pt = new THREE.PointLight(col, inten, dist, 1.5);
  pt.position.set(lx, ly, lz);
  scene.add(pt);
}

// ============================================================================
// Build Museum Architecture, Preload 5 Real Specimen GLBs & Build 21 Exhibits
// ============================================================================
setLoadingProgress(22, '正在建造升降機大堂、中央大堂與三個展廳…');
const arch = buildArchitecture(scene);

const SPECIMEN_GLBS = [
  { id: 'brachiosaurus', url: './assets/models/sauropod-skeleton.glb', bytes: 6595496, label: '泰坦巨龍（無畏龍）' },
  { id: 'triceratops', url: './assets/models/triceratops-skeleton.glb', bytes: 1664348, label: '三角龍骨架' },
  { id: 'ichthyosaur', url: './assets/models/ichthyosaur-fossil.glb', bytes: 3741284, label: '魚龍化石' },
  { id: 'ammonite', url: './assets/models/ammonite-fossil.glb', bytes: 906572, label: '菊石化石' },
  { id: 'sea_turtle', url: './assets/models/sea-turtle.glb', bytes: 3775304, label: '蠵龜標本' }
];

async function preloadSpecimenModels() {
  const loader = new GLTFLoader();
  const loadedMap = new Map();
  const totalBytes = SPECIMEN_GLBS.reduce((sum, m) => sum + m.bytes, 0);
  const progressBytes = new Map(SPECIMEN_GLBS.map((m) => [m.id, 0]));
  let completedCount = 0;

  const updateModelProgress = () => {
    let loaded = 0;
    for (const v of progressBytes.values()) loaded += v;
    const ratio = Math.min(1, loaded / totalBytes);
    const pct = Math.round(25 + ratio * 65);
    const modelPct = Math.round(ratio * 100);
    setLoadingProgress(pct, `正在載入展品模型（${completedCount}/${SPECIMEN_GLBS.length} · ${modelPct}%）…`);
  };

  updateModelProgress();

  await Promise.all(
    SPECIMEN_GLBS.map(
      (spec) =>
        new Promise((resolve) => {
          loader.load(
            spec.url,
            (gltf) => {
              loadedMap.set(spec.id, gltf.scene);
              progressBytes.set(spec.id, spec.bytes);
              completedCount += 1;
              updateModelProgress();
              resolve();
            },
            (xhr) => {
              const cur = xhr && xhr.lengthComputable && xhr.total > 0
                ? (xhr.loaded / xhr.total) * spec.bytes
                : Math.min(spec.bytes * 0.95, (xhr && xhr.loaded) || 0);
              progressBytes.set(spec.id, Math.max(progressBytes.get(spec.id) || 0, cur));
              updateModelProgress();
            },
            (err) => {
              console.warn(`[models] Failed to load ${spec.url}, falling back to procedural build:`, err);
              progressBytes.set(spec.id, spec.bytes);
              completedCount += 1;
              updateModelProgress();
              resolve();
            }
          );
        })
    )
  );
  return loadedMap;
}

const loadedModels = await preloadSpecimenModels();

setLoadingProgress(92, '正在擺放恐龍骨架、科學站 S1–S5 與探索點 X1–X8…');
const exhibitSystem = buildExhibits(scene, arch.colliders, arch.shadowTex, arch.spotPoolTex, loadedModels);

loadProgress();
for (const id of progress.collected) {
  exhibitSystem.setExhibitCollectedVisual(id, true);
}

// ============================================================================
// Player State, Guided Tours & Controls
// ============================================================================
const playerState = {
  pos: new THREE.Vector3(MUSEUM_INFO.spawn.x, MUSEUM_INFO.spawn.y, MUSEUM_INFO.spawn.z),
  yaw: MUSEUM_INFO.spawn.yaw,
  pitch: MUSEUM_INFO.spawn.pitch
};

let currentOpenModal = null;
let currentObservedId = null;
let currentTourExhibitId = null;
let nearestExhibit = null;
let compFilter = 'all';
let holdElevatedEyeY = null;

function anyModalOpen() {
  return currentOpenModal !== null;
}

function closeAllModals() {
  for (const id of modalIds) $(id).classList.add('hidden');
  currentOpenModal = null;
  controls.paused = false;
}

function openModal(id) {
  closeAllModals();
  $(id).classList.remove('hidden');
  currentOpenModal = id;
  controls.paused = true;
}

function updateHudBadges() {
  const totalEx = EXHIBITS.length;
  badgeCompendium.textContent = `${progress.collected.size}/${totalEx}`;

  const stationsDone = STATIONS.filter((s) => progress.collected.has(s.exhibitId)).length;
  const expsDone = EXPLORATIONS.filter((x) => progress.collected.has(x.exhibitId)).length;
  badgeNotebook.textContent = `${stationsDone + expsDone}/${STATIONS.length + EXPLORATIONS.length}`;
}

function collectExhibit(exhibitId) {
  const ex = EXHIBIT_MAP[exhibitId];
  if (!ex) return;
  if (!progress.collected.has(exhibitId)) {
    progress.collected.add(exhibitId);
    exhibitSystem.setExhibitCollectedVisual(exhibitId, true);
    saveProgress();
    updateHudBadges();
    showToast(`已收藏「${ex.name}」到手記！`);
  }
  if (currentObservedId === exhibitId) {
    renderObserveCollectButton(exhibitId);
  }
}

function renderObserveCollectButton(exhibitId) {
  const btn = $('btn-obs-collect');
  if (progress.collected.has(exhibitId)) {
    btn.textContent = '✓ 已收藏到手記';
    btn.className = 'btn btn-collected';
  } else {
    btn.textContent = '收藏到手記';
    btn.className = 'btn btn-gold';
  }
}

function openObservationPanel(exhibitId) {
  const ex = EXHIBIT_MAP[exhibitId];
  if (!ex) return;
  currentObservedId = exhibitId;

  const kickerParts = [ex.hall];
  if (ex.stationCode) kickerParts.push(`科學站 ${ex.stationCode}`);
  if (ex.explorationCode) kickerParts.push(`探索點 ${ex.explorationCode}`);

  $('obs-kicker').textContent = kickerParts.join(' · ');
  $('obs-title').textContent = ex.name;
  $('obs-desc').textContent = ex.description;

  const missionBox = $('obs-mission-box');
  if (ex.mission) {
    $('obs-mission-text').textContent = ex.mission;
    missionBox.classList.remove('hidden');
  } else {
    missionBox.classList.add('hidden');
  }

  const factBox = $('obs-fact-box');
  if (ex.funFact) {
    $('obs-fact-text').textContent = ex.funFact;
    factBox.classList.remove('hidden');
  } else {
    factBox.classList.add('hidden');
  }

  const tagsEl = $('obs-tags');
  tagsEl.innerHTML = '';
  for (const tag of ex.tags || []) {
    const span = document.createElement('span');
    span.className = 'tag-pill';
    span.textContent = `#${tag}`;
    tagsEl.appendChild(span);
  }

  renderObserveCollectButton(exhibitId);
  openModal('modal-observe');
}

function teleportToExhibit(exhibitId) {
  const ex = EXHIBIT_MAP[exhibitId];
  if (!ex) return;
  paperTour.stop('teleport');
  controls.cancelAutoWalk();
  if (ex.id === 'sea_turtle') {
    const spot = paperTour._computeShowcaseSpot(ex);
    playerState.pos.set(spot.x, spot.eyeY, spot.z);
    playerState.yaw = spot.yaw;
    playerState.pitch = spot.pitch;
    paperTour._refineArrivalLive(playerState, ex);
    holdElevatedEyeY = playerState.pos.y;
    camera.position.copy(playerState.pos);
    camera.rotation.set(playerState.pitch, playerState.yaw, 0, 'YXZ');
    camera.updateMatrixWorld(true);
    console.log(
      `[showcase] sea_turtle camPos=(${camera.position.x.toFixed(2)},${camera.position.y.toFixed(2)},${camera.position.z.toFixed(2)}) pitchDeg=${THREE.MathUtils.radToDeg(camera.rotation.x).toFixed(1)}`
    );
  } else {
    holdElevatedEyeY = null;
    playerState.pos.set(ex.viewPos.x, MUSEUM_INFO.spawn.y, ex.viewPos.z);
    const dx = ex.pos.x - ex.viewPos.x;
    const dz = ex.pos.z - ex.viewPos.z;
    playerState.yaw = Math.atan2(-dx, -dz);
    playerState.pitch = -0.06;
  }
  closeAllModals();
  showToast(`已前往「${ex.name}」`);
}

// ============================================================================
// Paper-Plane Guided Tour Integration
// ============================================================================
const paperTour = new PaperPlaneTour(scene, arch.colliders, {
  onUpdate(info) {
    tourCard.classList.remove('hidden');
    tourStepPill.textContent = `導賞 ${info.stopIndex + 1}/${info.totalStops}`;
    tourRouteName.textContent = `${info.tour.code} ${info.tour.name}`;
    tourTargetName.textContent = `目標：${info.stop.label}`;
    tourDistance.textContent =
      info.state === 'arrived' ? '已到達展品' : `距離：${info.distanceMeters.toFixed(1)} 米`;
    tourFlyHint.classList.toggle('hidden', info.state === 'arrived');
    if (info.state !== 'arrived') {
      tourArrivalBox.classList.add('hidden');
    }
  },
  onArrive(info) {
    currentTourExhibitId = info.exhibit.id;
    tourNarration.textContent = info.stop.narration;
    const isLast = info.stopIndex + 1 >= info.totalStops;
    btnTourNext.textContent = isLast ? '完成導覽 🎉' : '下一站 →';
    tourArrivalBox.classList.remove('hidden');
    // Auto-record arrival discovery cleanly or let user observe/collect
    collectExhibit(info.exhibit.id);
  },
  onStop(reason) {
    tourCard.classList.add('hidden');
    tourArrivalBox.classList.add('hidden');
    currentTourExhibitId = null;
    if (reason === 'manual') {
      showToast('已切換為自由漫遊，紙燕導覽已停止');
    }
  },
  onComplete(tour) {
    progress.completedTours.add(tour.id);
    saveProgress();
    $('congrats-title').textContent = `完成「${tour.code} ${tour.name}」！`;
    $('congrats-msg').textContent = tour.congrats;
    $('congrats-sub').textContent = `你已完成 ${progress.completedTours.size} / ${TOURS.length} 條主題導賞路線，歡迎繼續探索其他展廳！`;
    openModal('modal-congrats');
  }
}, {
  camera,
  boardPositions: exhibitSystem.boardPositions,
  exhibitBoxes: exhibitSystem.exhibitBoxes,
  coreBoxes: exhibitSystem.coreBoxes,
  coreMeshes: exhibitSystem.coreMeshes,
  boardBoxes: exhibitSystem.boardBoxes
});

// ============================================================================
// Controls Setup
// ============================================================================
const allInteractables = [...exhibitSystem.interactables, ...arch.stationSignMeshes];

const controls = new MuseumControls({
  canvas,
  camera,
  scene,
  playerState,
  colliders: arch.colliders,
  floorMeshes: arch.floorMeshes,
  wallMeshes: arch.wallMeshes,
  interactables: allInteractables,
  interactableDoors: arch.interactableDoors,
  woodenDoorState: arch.woodenDoorState,
  joystickEl: joystickZone,
  joystickKnobEl: joystickKnob,
  onManualInput() {
    if (paperTour.isActive) {
      paperTour.stop('manual');
    }
  },
  onExhibitSelected(exhibitId) {
    openObservationPanel(exhibitId);
  },
  onTogglePause() {
    if (currentOpenModal === 'modal-pause') {
      closeAllModals();
    } else if (anyModalOpen()) {
      closeAllModals();
    } else {
      openModal('modal-pause');
    }
  }
});

// ============================================================================
// Render Compendium, Notebook & Tour Menus
// ============================================================================
function renderCompendium() {
  const total = EXHIBITS.length;
  $('comp-progress-text').textContent = `已收藏 ${progress.collected.size} / ${total} 項`;
  const grid = $('comp-grid');
  grid.innerHTML = '';

  const list = EXHIBITS.filter((e) => compFilter === 'all' || e.category === compFilter);
  for (const ex of list) {
    const done = progress.collected.has(ex.id);
    const card = document.createElement('div');
    card.className = `item-card${done ? ' done' : ''}`;
    card.innerHTML = `
      <div class="item-card-top">
        <div class="item-card-title">${ex.name}</div>
        <span class="status-chip ${done ? 'done' : 'todo'}">${done ? '已收藏' : '未收藏'}</span>
      </div>
      <div class="item-card-meta">${ex.hall} · ${ex.tags.slice(0, 2).join(' · ')}</div>
      <div class="item-card-actions">
        <button class="btn btn-primary btn-sm" type="button" data-observe="${ex.id}">觀察面板</button>
        <button class="btn btn-outline btn-sm" type="button" data-goto="${ex.id}">前往展品</button>
      </div>
    `;
    grid.appendChild(card);
  }
}

function renderNotebook() {
  const sDone = STATIONS.filter((s) => progress.collected.has(s.exhibitId)).length;
  const xDone = EXPLORATIONS.filter((x) => progress.collected.has(x.exhibitId)).length;
  $('note-summary-left').textContent = `科學站 ${sDone}/${STATIONS.length} · 探索點 ${xDone}/${EXPLORATIONS.length}`;
  $('note-summary-right').textContent = `總進度 ${sDone + xDone} / ${STATIONS.length + EXPLORATIONS.length}`;

  const sGrid = $('note-stations-grid');
  sGrid.innerHTML = '';
  for (const st of STATIONS) {
    const done = progress.collected.has(st.exhibitId);
    const card = document.createElement('div');
    card.className = `item-card${done ? ' done' : ''}`;
    card.innerHTML = `
      <div class="item-card-top">
        <div class="item-card-title">${st.name}</div>
        <span class="status-chip ${done ? 'done' : 'todo'}">${done ? '已完成' : '待探索'}</span>
      </div>
      <div class="item-card-meta">${st.hall}：${st.summary}</div>
      <div class="item-card-actions">
        <button class="btn btn-primary btn-sm" type="button" data-observe="${st.exhibitId}">觀察</button>
        <button class="btn btn-outline btn-sm" type="button" data-goto="${st.exhibitId}">前往此站</button>
      </div>
    `;
    sGrid.appendChild(card);
  }

  const xGrid = $('note-explorations-grid');
  xGrid.innerHTML = '';
  for (const xp of EXPLORATIONS) {
    const done = progress.collected.has(xp.exhibitId);
    const card = document.createElement('div');
    card.className = `item-card${done ? ' done' : ''}`;
    card.innerHTML = `
      <div class="item-card-top">
        <div class="item-card-title">${xp.name}</div>
        <span class="status-chip ${done ? 'done' : 'todo'}">${done ? '已完成' : '待探索'}</span>
      </div>
      <div class="item-card-meta">${xp.hall}：${xp.mission}</div>
      <div class="item-card-actions">
        <button class="btn btn-primary btn-sm" type="button" data-observe="${xp.exhibitId}">觀察</button>
        <button class="btn btn-outline btn-sm" type="button" data-goto="${xp.exhibitId}">前往探索</button>
      </div>
    `;
    xGrid.appendChild(card);
  }
}

function renderToursMenu() {
  const list = $('tours-list');
  list.innerHTML = '';
  for (const tour of TOURS) {
    const done = progress.completedTours.has(tour.id);
    const stopsHtml = tour.stops
      .map((s) => `<span class="stop-chip">${s.label}</span>`)
      .join('<span>→</span>');
    const item = document.createElement('div');
    item.className = `tour-item${done ? ' done' : ''}`;
    item.innerHTML = `
      <div class="tour-item-header">
        <div class="tour-item-title">${tour.code} ${tour.name}</div>
        <span class="status-chip ${done ? 'done' : 'todo'}">${done ? '已完成導賞' : '3 個站點'}</span>
      </div>
      <div class="item-card-meta">${tour.subtitle}</div>
      <div class="tour-stops-line">${stopsHtml}</div>
      <div style="margin-top:4px;">
        <button class="btn btn-primary btn-sm" type="button" data-start-tour="${tour.id}">🕊️ 紙燕帶路</button>
      </div>
    `;
    list.appendChild(item);
  }
}

// ============================================================================
// Wire UI Events
// ============================================================================
$('btn-tours').addEventListener('click', () => {
  renderToursMenu();
  openModal('modal-tours');
});

$('btn-compendium').addEventListener('click', () => {
  renderCompendium();
  openModal('modal-compendium');
});

$('btn-notebook').addEventListener('click', () => {
  renderNotebook();
  openModal('modal-notebook');
});

$('btn-pause').addEventListener('click', () => {
  openModal('modal-pause');
});

$('btn-obs-collect').addEventListener('click', () => {
  if (currentObservedId) collectExhibit(currentObservedId);
});

$('btn-obs-back').addEventListener('click', closeAllModals);

$('btn-nearby-observe').addEventListener('click', () => {
  if (nearestExhibit) openObservationPanel(nearestExhibit.id);
});

btnTourStop.addEventListener('click', () => paperTour.stop('manual'));
btnTourNext.addEventListener('click', () => paperTour.nextStop(playerState.pos));
btnTourObserve.addEventListener('click', () => {
  if (currentTourExhibitId) openObservationPanel(currentTourExhibitId);
});

$('btn-congrats-more').addEventListener('click', () => {
  renderToursMenu();
  openModal('modal-tours');
});

// Delegated clicks inside modals for observe / goto / start-tour / close
document.addEventListener('click', (e) => {
  const closeTarget = e.target.closest('[data-close]');
  if (closeTarget) {
    closeAllModals();
    return;
  }

  const obsBtn = e.target.closest('[data-observe]');
  if (obsBtn) {
    openObservationPanel(obsBtn.getAttribute('data-observe'));
    return;
  }

  const gotoBtn = e.target.closest('[data-goto]');
  if (gotoBtn) {
    teleportToExhibit(gotoBtn.getAttribute('data-goto'));
    return;
  }

  const tourBtn = e.target.closest('[data-start-tour]');
  if (tourBtn) {
    const tourId = tourBtn.getAttribute('data-start-tour');
    const tour = TOURS.find((t) => t.id === tourId);
    if (tour) {
      closeAllModals();
      controls.cancelAutoWalk();
      paperTour.startTour(tour, playerState.pos);
    }
  }
});

// Close modal when clicking backdrop directly
for (const id of modalIds) {
  $(id).addEventListener('click', (e) => {
    if (e.target === $(id)) closeAllModals();
  });
}

// Compendium filter tabs
$('comp-tabs').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-filter]');
  if (!btn) return;
  compFilter = btn.getAttribute('data-filter');
  $('comp-tabs')
    .querySelectorAll('.filter-tab')
    .forEach((b) => b.classList.toggle('active', b === btn));
  renderCompendium();
});

// Pause menu buttons & sliders
$('btn-pause-resume').addEventListener('click', closeAllModals);
$('btn-pause-restart').addEventListener('click', () => {
  paperTour.stop('restart');
  controls.cancelAutoWalk();
  holdElevatedEyeY = null;
  playerState.pos.set(MUSEUM_INFO.spawn.x, MUSEUM_INFO.spawn.y, MUSEUM_INFO.spawn.z);
  playerState.yaw = MUSEUM_INFO.spawn.yaw;
  playerState.pitch = MUSEUM_INFO.spawn.pitch;
  closeAllModals();
  showToast('已返回六樓升降機大堂重新開始參觀');
});

$('btn-pause-fullscreen').addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
});

$('range-sensitivity').addEventListener('input', (e) => {
  const v = parseFloat(e.target.value);
  controls.sensitivity = v;
  $('val-sensitivity').textContent = `${v.toFixed(1)}×`;
});

$('range-speed').addEventListener('input', (e) => {
  const v = parseFloat(e.target.value);
  controls.moveSpeedScale = v;
  $('val-speed').textContent = `${v.toFixed(1)}×`;
});

// Responsive joystick visibility (touch devices or mobile/tablet viewport <= 900px)
function updateJoystickVisibility() {
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const isCompact = window.innerWidth <= 900;
  joystickZone.classList.toggle('visible', isTouch || isCompact);
}
updateJoystickVisibility();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  updateJoystickVisibility();
});

// ============================================================================
// Main Render & Simulation Loop
// ============================================================================
updateHudBadges();
let lastRoomName = '';
let lastTime = performance.now();
const startTime = lastTime;

function findNearestExhibit(px, pz) {
  let best = null;
  let bestDist = 4.6;
  for (const ex of EXHIBITS) {
    const d = Math.hypot(ex.pos.x - px, ex.pos.z - pz);
    const extraR = ex.id === 'brachiosaurus' ? 1.7 : 0;
    if (d < bestDist + extraR) {
      bestDist = d - extraR;
      best = ex;
    }
  }
  return best;
}

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const elapsed = (now - startTime) / 1000;

  // Update simulation
  if (!anyModalOpen()) {
    const prevX = playerState.pos.x;
    const prevZ = playerState.pos.z;
    controls.update(dt, elapsed);
    const manualMoved = Math.hypot(playerState.pos.x - prevX, playerState.pos.z - prevZ) > 0.002;
    if (manualMoved) holdElevatedEyeY = null;
    paperTour.update(dt, elapsed, playerState);
    if (paperTour.isActive) {
      holdElevatedEyeY = playerState.pos.y > MUSEUM_INFO.spawn.y + 0.5 ? playerState.pos.y : null;
    } else if (holdElevatedEyeY === null && Math.abs(playerState.pos.y - MUSEUM_INFO.spawn.y) > 0.002) {
      playerState.pos.y += (MUSEUM_INFO.spawn.y - playerState.pos.y) * Math.min(1, dt * 6.0);
    }
  }

  arch.woodenDoorState.update(dt, playerState.pos, paperTour.getPlanePosition());
  exhibitSystem.update(elapsed);

  // Sync camera to player
  camera.position.copy(playerState.pos);
  camera.rotation.y = playerState.yaw;
  camera.rotation.x = playerState.pitch;

  // Update bottom-right location label immediately as player crosses any doorway threshold
  const room = getRoomForPoint(playerState.pos.x, playerState.pos.z, playerState.yaw);
  if (room.name !== lastRoomName) {
    lastRoomName = room.name;
    locationLabel.textContent = room.name;
  }

  // Update nearby exhibit prompt
  nearestExhibit = paperTour.isActive || anyModalOpen() ? null : findNearestExhibit(playerState.pos.x, playerState.pos.z);
  if (nearestExhibit) {
    const collectedMark = progress.collected.has(nearestExhibit.id) ? '✓ ' : '🔍 ';
    btnNearbyObserve.textContent = `${collectedMark}觀察：${nearestExhibit.name}`;
    if (nearestExhibit.mission) {
      nearbyMission.textContent = `任務提示：${nearestExhibit.mission}`;
      nearbyMission.classList.remove('hidden');
    } else {
      nearbyMission.classList.add('hidden');
    }
    nearbyPrompt.classList.remove('hidden');
  } else {
    nearbyPrompt.classList.add('hidden');
  }

  renderer.render(scene, camera);
}

// Expose lightweight state hook for automated QA & inspection
window.__museumApp = {
  playerState,
  EXHIBITS,
  TOURS,
  STATIONS,
  EXPLORATIONS,
  paperTour,
  controls,
  progress,
  openObservationPanel,
  teleportToExhibit,
  getRoom: () => getRoomForPoint(playerState.pos.x, playerState.pos.z, playerState.yaw).name
};

setLoadingProgress(100, '展館準備就緒，歡迎參觀！');
requestAnimationFrame(animate);

// Smoothly fade out loading screen after first rendered frame
setTimeout(() => {
  loadingScreen.classList.add('fade-out');
  setTimeout(() => {
    loadingScreen.classList.add('hidden');
  }, 600);
}, 420);
