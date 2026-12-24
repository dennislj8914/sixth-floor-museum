import * as THREE from '../vendor/three.module.min.js';

// System font stack only — NO external Google Fonts.
export const SYS_FONT =
  '-apple-system, BlinkMacSystemFont, "PingFang HK", "PingFang TC", "Microsoft JhengHei", "微軟正黑體", "Noto Sans TC", sans-serif';

// Deterministic fast PRNG for crisp reproducible procedural textures
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function configureTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeatX > 1 || repeatY > 1) tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function makeWoodFloorTexture(base = '#d4a976', plank = '#c4935e', grain = '#9f6e3c') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const rng = mulberry32(101);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const toneShift = (rng() - 0.5) * 14;
    ctx.fillStyle = r % 2 === 0 ? base : plank;
    ctx.fillRect(0, y, 512, rowH - 2);
    if (toneShift > 0) {
      ctx.fillStyle = `rgba(255, 240, 210, ${Math.min(0.14, toneShift / 100)})`;
      ctx.fillRect(0, y, 512, rowH - 2);
    } else {
      ctx.fillStyle = `rgba(90, 52, 20, ${Math.min(0.14, -toneShift / 100)})`;
      ctx.fillRect(0, y, 512, rowH - 2);
    }

    // Fine organic wood grain curves
    ctx.strokeStyle = grain;
    ctx.lineWidth = 1.4;
    for (let s = 0; s < 10; s++) {
      ctx.globalAlpha = 0.08 + rng() * 0.1;
      ctx.beginPath();
      const gy = y + 4 + (s / 10) * (rowH - 8);
      ctx.moveTo(0, gy);
      for (let x = 32; x <= 512; x += 32) {
        ctx.lineTo(x, gy + Math.sin(x * 0.025 + r * 1.7 + s) * 2.2);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Plank seams (subtle bevel shadow)
    ctx.fillStyle = '#8b5e34';
    ctx.fillRect(0, y + rowH - 2, 512, 2);
    const offset = (r % 2) * 128 + ((r * 53) % 90);
    ctx.fillRect(offset % 512, y, 2, rowH);
    ctx.fillRect((offset + 256) % 512, y, 2, rowH);
  }
  return configureTexture(c, { repeatX: 6, repeatY: 6 });
}

// Companion roughness/bump map for polished wood floor sheen
export function makeWoodRoughnessMap() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const rng = mulberry32(202);
  // Base glossy-satin wood value (~95/255 = ~0.37 roughness)
  ctx.fillStyle = '#5e5e5e';
  ctx.fillRect(0, 0, 256, 256);

  const rows = 8;
  const rowH = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const v = 78 + Math.floor(rng() * 34);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 256, rowH - 1);

    // Subtle grain streaks of rougher/smoother polish
    for (let s = 0; s < 6; s++) {
      const gv = 68 + Math.floor(rng() * 50);
      ctx.fillStyle = `rgba(${gv},${gv},${gv},0.35)`;
      ctx.fillRect(0, y + 3 + s * 4.5, 256, 1.5);
    }
    // Matte dark grooves along plank seams
    ctx.fillStyle = '#d4d4d4';
    ctx.fillRect(0, y + rowH - 1.5, 256, 1.5);
  }
  return configureTexture(c, { repeatX: 6, repeatY: 6, srgb: false });
}

export function makeStoneTileTexture(bg = '#ebe6d8', tile = '#e2dccb', grout = '#cfc8b6') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const rng = mulberry32(303);
  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, 512, 512);
  const n = 4;
  const step = 512 / n;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? bg : tile;
      ctx.fillRect(x * step + 3, y * step + 3, step - 6, step - 6);
      // Mineral speckle
      for (let k = 0; k < 40; k++) {
        ctx.fillStyle = k % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(130,120,100,0.1)';
        ctx.fillRect(x * step + 6 + rng() * (step - 12), y * step + 6 + rng() * (step - 12), 3, 3);
      }
    }
  }
  return configureTexture(c, { repeatX: 5, repeatY: 5 });
}

export function makeWallPlasterTexture(base = '#f7f1e3') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const rng = mulberry32(404);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 950; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(175,158,132,0.09)';
    ctx.fillRect(x, y, 2 + rng() * 3, 2 + rng() * 3);
  }
  return configureTexture(c, { repeatX: 4, repeatY: 2 });
}

export function makeRedCarpetTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a9252d';
  ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = '#dfba62';
  ctx.fillRect(10, 0, 8, 512);
  ctx.fillRect(238, 0, 8, 512);
  ctx.fillStyle = '#8d1d24';
  ctx.fillRect(22, 0, 4, 512);
  ctx.fillRect(230, 0, 4, 512);
  ctx.strokeStyle = 'rgba(235, 198, 110, 0.16)';
  ctx.lineWidth = 2;
  for (let y = 0; y < 512; y += 32) {
    ctx.beginPath();
    ctx.moveTo(128, y);
    ctx.lineTo(156, y + 16);
    ctx.lineTo(128, y + 32);
    ctx.lineTo(100, y + 16);
    ctx.closePath();
    ctx.stroke();
  }
  return configureTexture(c, { repeatX: 1, repeatY: 3 });
}

export function makeElevatorDoorTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#aeb6bf');
  grad.addColorStop(0.24, '#cfd6de');
  grad.addColorStop(0.49, '#a7b0ba');
  grad.addColorStop(0.51, '#606870');
  grad.addColorStop(0.53, '#c8d0d8');
  grad.addColorStop(0.76, '#dbe1e8');
  grad.addColorStop(1, '#a9b2bc');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  for (let y = 0; y < 512; y += 6) ctx.fillRect(0, y, 512, 1);
  ctx.fillStyle = '#3d454d';
  ctx.fillRect(253, 0, 6, 512);
  ctx.strokeStyle = 'rgba(80,90,100,0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 210, 464);
  ctx.strokeRect(278, 24, 210, 464);
  return configureTexture(c);
}

// ============================================================================
// REALISM PROCEDURAL MATERIAL TEXTURES (Bone, Fossil, Rock, Turtle, Plants, Water)
// ============================================================================

// 1. Weathered Antique Bone (mottled ivory albedo + mineral stain + bump/roughness)
export function makeBoneTextures() {
  const rng = mulberry32(1101);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  // Off-white antique ivory base
  ctx.fillStyle = '#ece1c8';
  ctx.fillRect(0, 0, 256, 256);

  // Soft mineral-stained blotches (ochre/umber fossil patina)
  for (let i = 0; i < 65; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const r = 10 + rng() * 34;
    const g = ctx.createRadialGradient(x, y, 1, x, y, r);
    const warm = rng() > 0.45;
    g.addColorStop(0, warm ? 'rgba(154, 126, 86, 0.20)' : 'rgba(116, 102, 82, 0.16)');
    g.addColorStop(1, 'rgba(154, 126, 86, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Longitudinal porous bone striations & hairline fossil cracks
  ctx.strokeStyle = 'rgba(108, 88, 60, 0.22)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 90; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 14, y + 10 + rng() * 26);
    ctx.stroke();
  }
  // Fine trabecular pores
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = rng() > 0.4 ? 'rgba(110, 92, 66, 0.18)' : 'rgba(255, 250, 238, 0.25)';
    ctx.fillRect(rng() * 256, rng() * 256, 1.8, 1.8);
  }

  // Matching bump / roughness map
  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const bctx = b.getContext('2d');
  bctx.fillStyle = '#9a9a9a';
  bctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 520; i++) {
    const v = 90 + Math.floor(rng() * 115);
    bctx.fillStyle = `rgb(${v},${v},${v})`;
    bctx.fillRect(rng() * 256, rng() * 256, 2 + rng() * 4, 2 + rng() * 9);
  }
  bctx.strokeStyle = '#4a4a4a';
  bctx.lineWidth = 1.2;
  for (let i = 0; i < 36; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x + (rng() - 0.5) * 18, y + 12 + rng() * 22);
    bctx.stroke();
  }

  return {
    map: configureTexture(c, { repeatX: 2, repeatY: 2 }),
    bumpMap: configureTexture(b, { repeatX: 2, repeatY: 2, srgb: false }),
    roughnessMap: configureTexture(b, { repeatX: 2, repeatY: 2, srgb: false })
  };
}

// 2. Ribbed Ammonite Shell with Chamber Suture Lines
export function makeAmmoniteTextures() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const bctx = b.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#c89e64');
  grad.addColorStop(0.5, '#d9b57c');
  grad.addColorStop(1, '#a97e48');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);

  // Raised radial ribs & chamber suture wave lines
  const ribs = 16;
  for (let i = 0; i < ribs; i++) {
    const y = (i / ribs) * 256;
    ctx.fillStyle = 'rgba(250, 232, 195, 0.42)';
    ctx.fillRect(0, y, 256, 5);
    ctx.fillStyle = 'rgba(92, 62, 32, 0.45)';
    ctx.fillRect(0, y + 6, 256, 3);

    // Subtle wavy ammonite suture line
    ctx.strokeStyle = 'rgba(72, 46, 22, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let x = 0; x <= 256; x += 8) {
      const sy = y + 10 + Math.sin(x * 0.16) * 2.4;
      if (x === 0) ctx.moveTo(x, sy);
      else ctx.lineTo(x, sy);
    }
    ctx.stroke();

    bctx.fillStyle = '#e0e0e0';
    bctx.fillRect(0, y, 256, 6);
    bctx.fillStyle = '#363636';
    bctx.fillRect(0, y + 7, 256, 4);
  }
  return {
    map: configureTexture(c, { repeatX: 2, repeatY: 2 }),
    bumpMap: configureTexture(b, { repeatX: 2, repeatY: 2, srgb: false })
  };
}

// 3. Speckled Rocky Fossil Stone (for eggs, claws, sedimentary slabs)
export function makeSpeckledStoneTextures(base = '#9a8b76', dark = '#5f5242', light = '#cfc2ad', seed = 2202) {
  const rng = mulberry32(seed);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const bctx = b.getContext('2d');

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);

  // Mineral patches
  for (let i = 0; i < 90; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const r = 6 + rng() * 20;
    ctx.fillStyle = rng() > 0.5 ? dark : light;
    ctx.globalAlpha = 0.12 + rng() * 0.14;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bv = rng() > 0.5 ? 165 : 85;
    bctx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    bctx.beginPath();
    bctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
    bctx.fill();
  }
  ctx.globalAlpha = 1;

  // Fine mineral grain speckles
  for (let i = 0; i < 1100; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const sz = 1 + rng() * 2.5;
    ctx.fillStyle = i % 3 === 0 ? dark : i % 3 === 1 ? light : '#786a58';
    ctx.globalAlpha = 0.45;
    ctx.fillRect(x, y, sz, sz);

    const bv = i % 2 === 0 ? 210 : 45;
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, sz, sz);
  }
  ctx.globalAlpha = 1;

  // Rocky micro-fissures
  ctx.strokeStyle = dark;
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 1.2;
  bctx.strokeStyle = '#252525';
  bctx.lineWidth = 1.5;
  for (let i = 0; i < 14; i++) {
    let x = rng() * 256;
    let y = rng() * 256;
    ctx.beginPath();
    bctx.beginPath();
    ctx.moveTo(x, y);
    bctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rng() - 0.5) * 26;
      y += (rng() - 0.5) * 26;
      ctx.lineTo(x, y);
      bctx.lineTo(x, y);
    }
    ctx.stroke();
    bctx.stroke();
  }
  ctx.globalAlpha = 1;

  return {
    map: configureTexture(c, { repeatX: 2, repeatY: 2 }),
    bumpMap: configureTexture(b, { repeatX: 2, repeatY: 2, srgb: false })
  };
}

// 4. Petrified Wood Cross-Section (concentric growth rings & stone cracks)
export function makePetrifiedWoodTexture() {
  const rng = mulberry32(3303);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#8b6e52';
  ctx.fillRect(0, 0, 256, 256);

  const cx = 128, cy = 128;
  const ringColors = ['#a8845c', '#6e5038', '#c4a178', '#5c4532', '#9c7d63', '#b8946d'];
  for (let r = 122; r >= 6; r -= 4.5) {
    ctx.strokeStyle = ringColors[Math.floor(r) % ringColors.length];
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.2) {
      const wobble = Math.sin(a * 3 + r * 0.1) * 3.5 + Math.cos(a * 5) * 2;
      const px = cx + Math.cos(a) * (r + wobble);
      const py = cy + Math.sin(a) * (r + wobble);
      if (a === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
  // Radial stone mineralization cracks
  ctx.strokeStyle = 'rgba(42, 30, 20, 0.72)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + rng() * 0.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18);
    ctx.lineTo(cx + Math.cos(a + 0.08) * 70, cy + Math.sin(a + 0.08) * 70);
    ctx.lineTo(cx + Math.cos(a) * 124, cy + Math.sin(a) * 124);
    ctx.stroke();
  }
  return configureTexture(c);
}

// 5. Mottled Loggerhead Sea Turtle Scute Plate Texture (brown/olive/amber keratin)
export function makeTurtleScuteTextures() {
  const rng = mulberry32(4404);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const bctx = b.getContext('2d');

  // Warm reddish-brown / olive radial keratin pattern
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 140);
  grad.addColorStop(0, '#c27c40');
  grad.addColorStop(0.45, '#8c4e28');
  grad.addColorStop(0.82, '#5d4727');
  grad.addColorStop(1, '#3b2c1a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Olive & amber sunburst streaks
  for (let i = 0; i < 42; i++) {
    const a = (i / 42) * Math.PI * 2 + rng() * 0.1;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(110, 122, 62, 0.32)' : 'rgba(214, 152, 74, 0.28)';
    ctx.lineWidth = 3 + rng() * 5;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(a) * 128, 128 + Math.sin(a) * 128);
    ctx.stroke();
  }

  // Concentric keratin growth rings on scute bump map
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, 256, 256);
  for (let r = 118; r > 14; r -= 14) {
    bctx.strokeStyle = r % 28 === 0 ? '#d8d8d8' : '#585858';
    bctx.lineWidth = 3;
    bctx.beginPath();
    bctx.arc(128, 128, r, 0, Math.PI * 2);
    bctx.stroke();
  }

  return {
    map: configureTexture(c),
    bumpMap: configureTexture(b, { srgb: false })
  };
}

// 6. Scaly Reptile Skin Texture (turtle head & flippers)
export function makeTurtleSkinTextures() {
  const rng = mulberry32(5505);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const bctx = b.getContext('2d');

  ctx.fillStyle = '#a88454';
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#555555';
  bctx.fillRect(0, 0, 256, 256);

  // Polygonal leather scales
  const step = 22;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const ox = x + ((y / step) % 2) * (step / 2) + (rng() - 0.5) * 3;
      const oy = y + (rng() - 0.5) * 3;
      const r = 7 + rng() * 3.5;
      ctx.fillStyle = rng() > 0.45 ? '#8f693e' : '#bfa06b';
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#6c4f2e';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      bctx.fillStyle = '#d0d0d0';
      bctx.beginPath();
      bctx.arc(ox, oy, r - 1, 0, Math.PI * 2);
      bctx.fill();
    }
  }
  return {
    map: configureTexture(c, { repeatX: 2, repeatY: 2 }),
    bumpMap: configureTexture(b, { repeatX: 2, repeatY: 2, srgb: false })
  };
}

// 7. Aquarium Light Caustics Pattern (translucent glowing underwater ripple web)
export function makeCausticsTexture() {
  const rng = mulberry32(6606);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(0, 0, 0, 0)';
  ctx.fillRect(0, 0, 256, 256);

  // Intersecting luminous cyan-white caustic cells
  ctx.strokeStyle = 'rgba(190, 248, 255, 0.58)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const rx = 20 + rng() * 34;
    const ry = 16 + rng() * 28;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rng() * Math.PI, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 18; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const r = 12 + rng() * 22;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  return configureTexture(c, { repeatX: 2, repeatY: 2 });
}

// 8. Veined Botanical Leaf Texture (midrib, branching veins, chlorophyll gradient)
export function makeVeinedLeafTextures() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const bctx = b.getContext('2d');

  const grad = ctx.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0, '#2a7538');
  grad.addColorStop(0.5, '#3b9649');
  grad.addColorStop(1, '#58b45c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  bctx.fillStyle = '#787878';
  bctx.fillRect(0, 0, 256, 256);

  // Central midrib
  ctx.strokeStyle = '#9ce084';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(128, 256);
  ctx.lineTo(128, 6);
  ctx.stroke();

  bctx.strokeStyle = '#ececec';
  bctx.lineWidth = 6;
  bctx.beginPath();
  bctx.moveTo(128, 256);
  bctx.lineTo(128, 6);
  bctx.stroke();

  // Branching lateral veins & sub-veins
  for (let i = 0; i < 8; i++) {
    const y = 230 - i * 28;
    const span = 115 - i * 8;
    for (const side of [-1, 1]) {
      ctx.strokeStyle = 'rgba(164, 230, 134, 0.78)';
      ctx.lineWidth = 2.6 - i * 0.15;
      ctx.beginPath();
      ctx.moveTo(128, y);
      ctx.quadraticCurveTo(128 + side * span * 0.55, y - 16, 128 + side * span, y - 34);
      ctx.stroke();

      bctx.strokeStyle = '#cccccc';
      bctx.lineWidth = 2.6;
      bctx.beginPath();
      bctx.moveTo(128, y);
      bctx.quadraticCurveTo(128 + side * span * 0.55, y - 16, 128 + side * span, y - 34);
      bctx.stroke();

      // Secondary branching venation
      ctx.strokeStyle = 'rgba(150, 218, 120, 0.42)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(128 + side * span * 0.45, y - 14);
      ctx.lineTo(128 + side * span * 0.72, y - 4);
      ctx.stroke();
    }
  }

  return {
    map: configureTexture(c),
    bumpMap: configureTexture(b, { srgb: false })
  };
}

// 9. Hibiscus Velvety Veined Petal Texture (deep crimson throat -> vibrant pink-red edge)
export function makeHibiscusPetalTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  const grad = ctx.createRadialGradient(128, 240, 12, 128, 135, 220);
  grad.addColorStop(0, '#780f27');
  grad.addColorStop(0.28, '#c91f42');
  grad.addColorStop(0.72, '#e83e5d');
  grad.addColorStop(1, '#f46a82');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Delicate radiating petal veins
  for (let i = -8; i <= 8; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 165, 180, 0.25)' : 'rgba(120, 12, 34, 0.26)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(128, 252);
    ctx.quadraticCurveTo(128 + i * 10, 140, 128 + i * 18, 10);
    ctx.stroke();
  }
  return configureTexture(c);
}

// 10. Fibrous Woody Pine Cone Scale Texture
export function makePineconeScaleTextures() {
  const rng = mulberry32(7707);
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const b = document.createElement('canvas');
  b.width = 128;
  b.height = 128;
  const bctx = b.getContext('2d');

  // Darker woody base fading to weathered warm tan scale tip
  const grad = ctx.createLinearGradient(0, 128, 0, 0);
  grad.addColorStop(0, '#462815');
  grad.addColorStop(0.55, '#784928');
  grad.addColorStop(0.86, '#a46c40');
  grad.addColorStop(1, '#c59262');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 128, 128);

  for (let i = 0; i < 48; i++) {
    const x = rng() * 128;
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(54, 30, 15, 0.35)' : 'rgba(218, 174, 124, 0.24)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, 128);
    ctx.lineTo(x + (rng() - 0.5) * 6, 0);
    ctx.stroke();

    bctx.strokeStyle = i % 2 === 0 ? '#505050' : '#c0c0c0';
    bctx.beginPath();
    bctx.moveTo(x, 128);
    bctx.lineTo(x, 0);
    bctx.stroke();
  }
  return {
    map: configureTexture(c),
    bumpMap: configureTexture(b, { srgb: false })
  };
}

// 11. Warm Radial Spotlight Pool Texture (for exhibit highlight pools)
export function makeSpotlightPoolTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 126);
  g.addColorStop(0, 'rgba(255, 240, 198, 0.42)');
  g.addColorStop(0.45, 'rgba(255, 232, 178, 0.18)');
  g.addColorStop(1, 'rgba(255, 232, 178, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return configureTexture(c);
}

// ============================================================================
// SIGNS, EXHIBIT BOARDS & CONTACT SHADOWS
// ============================================================================

export function makeSignTexture({
  title,
  subtitle = '',
  badge = '',
  bg = '#245c46',
  fg = '#fffaf0',
  accent = '#f2c76e',
  width = 1024,
  height = 256
}) {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const ctx = c.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, width - 28, height - 28);

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, width - 56, height - 56);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let titleY = height * 0.5;
  if (badge && subtitle) {
    titleY = height * 0.52;
  } else if (subtitle) {
    titleY = height * 0.42;
  } else if (badge) {
    titleY = height * 0.6;
  }

  if (badge) {
    ctx.fillStyle = accent;
    ctx.font = `700 ${Math.round(height * 0.16)}px ${SYS_FONT}`;
    ctx.fillText(badge, width / 2, height * 0.24);
  }

  ctx.fillStyle = fg;
  const mainSize = Math.round(height * (subtitle ? 0.28 : 0.34));
  ctx.font = `800 ${mainSize}px ${SYS_FONT}`;
  ctx.fillText(title, width / 2, titleY, width - 90);

  if (subtitle) {
    ctx.fillStyle = accent;
    ctx.font = `600 ${Math.round(height * 0.155)}px ${SYS_FONT}`;
    ctx.fillText(subtitle, width / 2, height * 0.77, width - 90);
  }

  return configureTexture(c);
}

function wrapChineseText(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  for (const ch of text) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxWidth && line.length > 0) {
      lines.push(line);
      line = ch;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function makeExhibitBoardTexture({
  badge = '科學展品',
  title,
  lines = [],
  funFact = '',
  themeColor = '#28664e'
}) {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#fffcf5';
  ctx.fillRect(0, 0, 768, 512);

  ctx.fillStyle = themeColor;
  ctx.fillRect(0, 0, 768, 126);

  ctx.strokeStyle = themeColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 758, 502);

  ctx.fillStyle = '#f5cb6c';
  ctx.fillRect(36, 22, 220, 32);
  ctx.fillStyle = '#1f362d';
  ctx.font = `700 20px ${SYS_FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(badge, 48, 38);

  ctx.fillStyle = '#ffffff';
  ctx.font = `800 42px ${SYS_FONT}`;
  ctx.fillText(title, 36, 88, 696);

  let y = 166;
  ctx.fillStyle = '#24342d';
  ctx.font = `600 26px ${SYS_FONT}`;
  for (const raw of lines) {
    const wrapped = wrapChineseText(ctx, `• ${raw}`, 690);
    for (const ln of wrapped) {
      ctx.fillText(ln, 38, y);
      y += 38;
    }
    y += 8;
  }

  if (funFact) {
    const boxY = Math.max(y + 12, 368);
    ctx.fillStyle = '#edf6f0';
    ctx.fillRect(34, boxY, 700, 112);
    ctx.fillStyle = themeColor;
    ctx.fillRect(34, boxY, 10, 112);

    ctx.fillStyle = themeColor;
    ctx.font = `800 22px ${SYS_FONT}`;
    ctx.fillText('科學小知識', 58, boxY + 26);

    ctx.fillStyle = '#2b3e36';
    ctx.font = `500 22px ${SYS_FONT}`;
    const wrappedFact = wrapChineseText(ctx, funFact, 650);
    let fy = boxY + 58;
    for (const ln of wrappedFact.slice(0, 2)) {
      ctx.fillText(ln, 58, fy);
      fy += 30;
    }
  }

  return configureTexture(c);
}

export function makeContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0, 'rgba(35, 28, 18, 0.36)');
  g.addColorStop(0.55, 'rgba(35, 28, 18, 0.16)');
  g.addColorStop(1, 'rgba(35, 28, 18, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return configureTexture(c, { srgb: false });
}
