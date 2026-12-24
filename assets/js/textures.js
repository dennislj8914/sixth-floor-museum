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

// 1. Weathered Antique Bone (HIGH-CONTRAST mottled ivory albedo + mineral stains + bump/roughness)
// Designed so stains, cracks, and pores read unmistakably at 2-7m viewing distance.
export function makeBoneTextures() {
  const rng = mulberry32(1101);
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Warm aged-ivory fossil bone base
  ctx.fillStyle = '#e0cca4';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle darker mineralized weathering near bone ends (top & bottom of UV)
  const endGrad = ctx.createLinearGradient(0, 0, 0, 512);
  endGrad.addColorStop(0, 'rgba(72, 46, 20, 0.56)');
  endGrad.addColorStop(0.22, 'rgba(92, 62, 30, 0.08)');
  endGrad.addColorStop(0.78, 'rgba(92, 62, 30, 0.08)');
  endGrad.addColorStop(1, 'rgba(72, 46, 20, 0.56)');
  ctx.fillStyle = endGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Bold high-contrast mineral-stained blotches (ochre/sepia/raw-umber patina readable from 7m!)
  for (let i = 0; i < 62; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    const r = 30 + rng() * 76;
    const g = ctx.createRadialGradient(x, y, 4, x, y, r);
    const kind = rng();
    if (kind < 0.45) {
      g.addColorStop(0, 'rgba(92, 58, 24, 0.68)');
      g.addColorStop(0.55, 'rgba(116, 78, 36, 0.34)');
      g.addColorStop(1, 'rgba(116, 78, 36, 0)');
    } else if (kind < 0.78) {
      g.addColorStop(0, 'rgba(58, 40, 20, 0.58)');
      g.addColorStop(0.6, 'rgba(82, 58, 32, 0.24)');
      g.addColorStop(1, 'rgba(82, 58, 32, 0)');
    } else {
      g.addColorStop(0, 'rgba(255, 248, 228, 0.62)');
      g.addColorStop(1, 'rgba(255, 248, 228, 0)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Distinct dark-brown longitudinal bone-fiber striations
  for (let i = 0; i < 190; i++) {
    const x = rng() * 512;
    const y = rng() * 512;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(54, 34, 14, 0.62)' : 'rgba(98, 68, 34, 0.46)';
    ctx.lineWidth = 1.8 + rng() * 2.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rng() - 0.5) * 18, y + 36 + rng() * 72);
    ctx.stroke();
  }

  // Crisp fossil mineralization cracks
  ctx.strokeStyle = 'rgba(40, 24, 10, 0.8)';
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 18; i++) {
    let x = rng() * 512;
    let y = rng() * 512;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rng() - 0.5) * 42;
      y += (rng() - 0.5) * 42;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Trabecular porous pitting
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = rng() > 0.35 ? 'rgba(72, 50, 28, 0.38)' : 'rgba(255, 248, 232, 0.36)';
    ctx.fillRect(rng() * 512, rng() * 512, 2.5 + rng() * 3.5, 2.5 + rng() * 4.5);
  }

  // High-contrast bump & roughness map (smooth mineralized patches vs matte porous hollows)
  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const bctx = b.getContext('2d');
  bctx.fillStyle = '#9e9e9e';
  bctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 45; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const r = 14 + rng() * 36;
    const v = i % 2 === 0 ? 195 : 75;
    bctx.fillStyle = `rgba(${v},${v},${v},0.48)`;
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }
  for (let i = 0; i < 480; i++) {
    const v = 50 + Math.floor(rng() * 175);
    bctx.fillStyle = `rgb(${v},${v},${v})`;
    bctx.fillRect(rng() * 256, rng() * 256, 2 + rng() * 3, 4 + rng() * 12);
  }
  bctx.strokeStyle = '#262626';
  bctx.lineWidth = 1.8;
  for (let i = 0; i < 24; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x + (rng() - 0.5) * 28, y + 18 + rng() * 32);
    bctx.stroke();
  }

  return {
    map: configureTexture(c, { repeatX: 1, repeatY: 1 }),
    bumpMap: configureTexture(b, { repeatX: 1, repeatY: 1, srgb: false }),
    roughnessMap: configureTexture(b, { repeatX: 1, repeatY: 1, srgb: false })
  };
}

// 2. Ribbed Ammonite Shell with High-Contrast Radial Ribs & Chamber Suture Lines
export function makeAmmoniteTextures() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const b = document.createElement('canvas');
  b.width = 512;
  b.height = 256;
  const bctx = b.getContext('2d');

  // Rich golden-ochre to bronze shell tone along whorl
  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#b58446');
  grad.addColorStop(0.5, '#dfb574');
  grad.addColorStop(1, '#9c6c34');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  bctx.fillStyle = '#787878';
  bctx.fillRect(0, 0, 512, 256);

  // Bold alternating raised ribs & deep dark-umber inter-rib grooves + wavy chamber sutures
  const ribs = 28;
  const step = 512 / ribs;
  for (let i = 0; i < ribs; i++) {
    const x = i * step;
    // Bright raised rib crest
    ctx.fillStyle = 'rgba(255, 240, 200, 0.62)';
    ctx.fillRect(x, 0, step * 0.42, 256);
    // Deep recessed groove shadow
    ctx.fillStyle = 'rgba(64, 38, 16, 0.65)';
    ctx.fillRect(x + step * 0.55, 0, step * 0.28, 256);

    // Wavy ammonite chamber suture line
    ctx.strokeStyle = 'rgba(48, 28, 10, 0.72)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    for (let y = 0; y <= 256; y += 8) {
      const sx = x + step * 0.72 + Math.sin(y * 0.18) * 3.0;
      if (y === 0) ctx.moveTo(sx, y);
      else ctx.lineTo(sx, y);
    }
    ctx.stroke();

    bctx.fillStyle = '#f0f0f0';
    bctx.fillRect(x, 0, step * 0.45, 256);
    bctx.fillStyle = '#202020';
    bctx.fillRect(x + step * 0.55, 0, step * 0.32, 256);
  }
  return {
    map: configureTexture(c, { repeatX: 3, repeatY: 1 }),
    bumpMap: configureTexture(b, { repeatX: 3, repeatY: 1, srgb: false })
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

// 5. High-Contrast Mottled Loggerhead Sea Turtle Scute Plate Texture (amber/olive/dark-seam keratin)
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

  // High-contrast sunlit amber center -> rich chestnut -> dark charcoal-brown outer rim
  const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 132);
  grad.addColorStop(0, '#e3a857');
  grad.addColorStop(0.38, '#a85a26');
  grad.addColorStop(0.75, '#594a22');
  grad.addColorStop(0.92, '#2d1d10');
  grad.addColorStop(1, '#1c1209');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Bold sunburst olive & golden keratin rays readable from 5m
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2 + rng() * 0.12;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(248, 206, 112, 0.58)' : i % 3 === 1 ? 'rgba(98, 118, 46, 0.54)' : 'rgba(42, 22, 10, 0.55)';
    ctx.lineWidth = 4 + rng() * 6;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(a) * 124, 128 + Math.sin(a) * 124);
    ctx.stroke();
  }

  // Prominent concentric keratin growth rings
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, 256, 256);
  for (let r = 118; r > 18; r -= 16) {
    ctx.strokeStyle = 'rgba(34, 20, 10, 0.42)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(128, 128, r, 0, Math.PI * 2);
    ctx.stroke();

    bctx.strokeStyle = r % 32 === 0 ? '#f0f0f0' : '#383838';
    bctx.lineWidth = 4;
    bctx.beginPath();
    bctx.arc(128, 128, r, 0, Math.PI * 2);
    bctx.stroke();
  }

  return {
    map: configureTexture(c),
    bumpMap: configureTexture(b, { srgb: false })
  };
}

// 5b. High-Resolution (1024x1024) Anatomical NOAA Loggerhead Carapace Texture (planar top-down UV)
// Exact anatomy: 5 central vertebral scutes in a row, 5 pairs of lateral costal scutes,
// and a complete outer ring of marginal scutes with crisp near-black seams & radiating growth lines.
export function makeCarapaceMosaicTextures() {
  const S = 1024;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');

  const b = document.createElement('canvas');
  b.width = S;
  b.height = S;
  const bctx = b.getContext('2d');

  // Near-black deep recessed seam background
  ctx.fillStyle = '#110804';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#0e0e0e';
  bctx.fillRect(0, 0, S, S);

  const cx = S * 0.5;
  const cy = S * 0.5;
  // Oval shell boundary (u = X left-right, v = Z tail-to-head; canvas y=0 is front/head, y=S is rear/tail)
  const shellRx = S * 0.48;
  const shellRy = S * 0.485;

  const scutePalettes = [
    ['#c86f30', '#9a4619', '#5a220a'], // marginal warm sienna
    ['#be6529', '#8e3f16', '#521e09']
  ];
  // Distinctly warmer & lighter golden-amber for the 5 central vertebral scutes (V1–V5)
  const vertebralPalettes = [
    ['#f4c26b', '#df9440', '#9e541c'],
    ['#f7cb78', '#e59d48', '#a65a1f']
  ];
  // Deeper, richer reddish-chestnut brown for the 5 pairs of lateral costal scutes (C1–C5)
  const costalPalettes = [
    ['#b55924', '#8b3a15', '#501c08'],
    ['#a64e1e', '#7d3311', '#461807']
  ];

  function drawAnatomicalScute(pts, pal, seedIdx) {
    // Compute polygon centroid for radiating streaks & growth-ring center
    let gx = 0, gy = 0;
    for (const [px, py] of pts) {
      gx += px;
      gy += py;
    }
    gx /= pts.length;
    gy /= pts.length;

    let maxR = 1;
    for (const [px, py] of pts) {
      const d = Math.hypot(px - gx, py - gy);
      if (d > maxR) maxR = d;
    }

    const tracePoly = (context, shrink = 1.0) => {
      context.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const px = gx + (pts[i][0] - gx) * shrink;
        const py = gy + (pts[i][1] - gy) * shrink;
        if (i === 0) context.moveTo(px, py);
        else context.lineTo(px, py);
      }
      context.closePath();
    };

    // Clip to scute interior for radiating keratin streaks & concentric growth rings
    ctx.save();
    tracePoly(ctx, 0.96);
    const grad = ctx.createRadialGradient(gx, gy, maxR * 0.06, gx, gy, maxR * 1.05);
    grad.addColorStop(0, pal[0]);
    grad.addColorStop(0.58, pal[1]);
    grad.addColorStop(0.95, pal[2]);
    grad.addColorStop(1, '#1a0c05');
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.clip();

    // Fine radiating streaks from scute growth centre
    for (let k = 0; k < 28; k++) {
      const a = (k / 28) * Math.PI * 2 + seedIdx * 0.17;
      ctx.strokeStyle = k % 2 === 0 ? 'rgba(252, 204, 126, 0.34)' : 'rgba(52, 20, 6, 0.34)';
      ctx.lineWidth = k % 3 === 0 ? 4.5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + Math.cos(a) * maxR * 1.1, gy + Math.sin(a) * maxR * 1.1);
      ctx.stroke();
    }

    // Concentric keratin growth lines following polygon contour
    for (const ring of [0.76, 0.56, 0.36]) {
      tracePoly(ctx, ring);
      ctx.strokeStyle = ring === 0.56 ? 'rgba(255, 218, 150, 0.30)' : 'rgba(42, 16, 6, 0.38)';
      ctx.lineWidth = 3.0;
      ctx.stroke();
    }
    ctx.restore();

    // Crisp near-black seam border around every single scute plate!
    tracePoly(ctx, 0.97);
    ctx.strokeStyle = '#110804';
    ctx.lineWidth = 14;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Matching raised bump plate + deep carved seam groove
    tracePoly(bctx, 0.94);
    const bGrad = bctx.createRadialGradient(gx, gy, maxR * 0.08, gx, gy, maxR);
    bGrad.addColorStop(0, '#ffffff');
    bGrad.addColorStop(0.75, '#c0c0c0');
    bGrad.addColorStop(1, '#262626');
    bctx.fillStyle = bGrad;
    bctx.fill();
    bctx.strokeStyle = '#050505';
    bctx.lineWidth = 16;
    bctx.lineJoin = 'round';
    bctx.stroke();
  }

  // Helper point on outer/inner oval rings (angle 0 = front/head top of canvas, clockwise)
  const ovalPt = (ang, rx, ry) => [cx + Math.sin(ang) * rx, cy - Math.cos(ang) * ry];

  // 1. Complete Ring of 24 Marginal Scutes (including front nuchal plate & rear supracaudals)
  const marginalCount = 24;
  const innerRx = shellRx * 0.82;
  const innerRy = shellRy * 0.84;
  for (let i = 0; i < marginalCount; i++) {
    const a0 = ((i - 0.5) / marginalCount) * Math.PI * 2;
    const a1 = ((i + 0.5) / marginalCount) * Math.PI * 2;
    const am = (a0 + a1) * 0.5;
    const pts = [
      ovalPt(a0, innerRx, innerRy),
      ovalPt(a0, shellRx * 1.03, shellRy * 1.03),
      ovalPt(am, shellRx * 1.04, shellRy * 1.04),
      ovalPt(a1, shellRx * 1.03, shellRy * 1.03),
      ovalPt(a1, innerRx, innerRy)
    ];
    drawAnatomicalScute(pts, scutePalettes[(i + 1) % scutePalettes.length], i + 30);
  }

  // 2. Define 6 longitudinal stations along midline (front -> rear) for 5 Vertebral & 5 pairs of Costal scutes
  // Stations y0..y5 span inside the marginal inner oval (from y = cy - innerRy to cy + innerRy)
  const vYs = [
    cy - innerRy * 0.96, // front of V1 (meets nuchal)
    cy - innerRy * 0.60, // V1/V2 seam
    cy - innerRy * 0.20, // V2/V3 seam
    cy + innerRy * 0.20, // V3/V4 seam
    cy + innerRy * 0.60, // V4/V5 seam
    cy + innerRy * 0.96  // rear of V5 (meets supracaudals)
  ];
  // Half-width of central vertebral column at each seam & mid-hexagon pinch
  const vHalfW = [
    innerRx * 0.30, // front V1
    innerRx * 0.32, // V1/V2
    innerRx * 0.35, // V2/V3 (widest mid-carapace)
    innerRx * 0.34, // V3/V4
    innerRx * 0.30, // V4/V5
    innerRx * 0.24  // rear V5
  ];

  // Outer costal boundary X at any canvas Y (follows inner marginal oval smoothly all the way down sides!)
  const ovalXAtY = (y) => {
    const ny = Math.max(-0.98, Math.min(0.98, (y - cy) / innerRy));
    return innerRx * Math.sqrt(Math.max(0.02, 1 - ny * ny));
  };

  // 2a. Draw 5 pairs of Costal Scutes (C1-C5 Left & Right) sweeping down both dome sides!
  for (let i = 0; i < 5; i++) {
    const yTop = vYs[i];
    const yBot = vYs[i + 1];
    const yMid = (yTop + yBot) * 0.5;
    const inTop = vHalfW[i];
    const inBot = vHalfW[i + 1];
    const inMid = Math.max(inTop, inBot) + innerRx * 0.06; // hexagonal interlock vertex!

    const outTop = ovalXAtY(yTop);
    const outMid = ovalXAtY(yMid);
    const outBot = ovalXAtY(yBot);

    for (const side of [-1, 1]) {
      const pts = [
        [cx + side * inTop, yTop],
        [cx + side * outTop, yTop],
        [cx + side * outMid, yMid],
        [cx + side * outBot, yBot],
        [cx + side * inBot, yBot],
        [cx + side * inMid, yMid]
      ];
      drawAnatomicalScute(pts, costalPalettes[(i + (side > 0 ? 0 : 1)) % costalPalettes.length], i * 2 + (side > 0 ? 10 : 20));
    }
  }

  // 2b. Draw 5 Central Vertebral Scutes (V1-V5) cleanly in a midline row!
  for (let i = 0; i < 5; i++) {
    const yTop = vYs[i];
    const yBot = vYs[i + 1];
    const yMid = (yTop + yBot) * 0.5;
    const wTop = vHalfW[i];
    const wBot = vHalfW[i + 1];
    const wMid = Math.max(wTop, wBot) + innerRx * 0.06;

    const pts = [
      [cx - wTop, yTop],
      [cx + wTop, yTop],
      [cx + wMid, yMid],
      [cx + wBot, yBot],
      [cx - wBot, yBot],
      [cx - wMid, yMid]
    ];
    drawAnatomicalScute(pts, vertebralPalettes[i % vertebralPalettes.length], i);
  }

  return {
    map: configureTexture(c),
    bumpMap: configureTexture(b, { srgb: false })
  };
}

// 6. Tan Loggerhead Reptile Skin with Reticulated Scale Pattern (per NOAA reference!)
export function makeTurtleSkinTextures() {
  const rng = mulberry32(5505);
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const b = document.createElement('canvas');
  b.width = S;
  b.height = S;
  const bctx = b.getContext('2d');

  // Pale sandy-tan skin base (reticulated pale grooves between darker tan/brown scales)
  ctx.fillStyle = '#dec496';
  ctx.fillRect(0, 0, S, S);
  bctx.fillStyle = '#404040';
  bctx.fillRect(0, 0, S, S);

  // Irregular polygonal reticulated scales (warm tan-brown centres separated by crisp pale-tan web!)
  const cols = 10;
  const rows = 10;
  const cellW = S / cols;
  const cellH = S / rows;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const px = (col + 0.5 + (r % 2) * 0.35 + (rng() - 0.5) * 0.25) * cellW;
      const py = (r + 0.5 + (rng() - 0.5) * 0.25) * cellH;
      const rad = cellW * (0.34 + rng() * 0.1);
      const sides = 5 + (Math.floor(rng() * 2));

      const traceScale = (context, sc = 1.0) => {
        context.beginPath();
        for (let k = 0; k < sides; k++) {
          const a = (k / sides) * Math.PI * 2 + rng() * 0.18;
          const vx = px + Math.cos(a) * rad * sc;
          const vy = py + Math.sin(a) * rad * sc;
          if (k === 0) context.moveTo(vx, vy);
          else context.lineTo(vx, vy);
        }
        context.closePath();
      };

      // Warm chestnut-tan polygonal scale plate
      const tone = rng();
      ctx.fillStyle = tone < 0.35 ? '#9c6e3d' : tone < 0.72 ? '#b3844e' : '#85592f';
      traceScale(ctx, 1.0);
      ctx.fill();
      // Subtle darker scale edge + crisp pale tan reticulated groove around it
      ctx.strokeStyle = '#5e3d1e';
      ctx.lineWidth = 2.4;
      ctx.stroke();

      bctx.fillStyle = '#dcdcdc';
      traceScale(bctx, 0.94);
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

// 8. High-Contrast Veined Botanical Leaf Texture (bold veins clearly readable at 2-5m!)
export function makeVeinedLeafTextures() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const b = document.createElement('canvas');
  b.width = 256;
  b.height = 256;
  const bctx = b.getContext('2d');

  const grad = ctx.createLinearGradient(0, 512, 0, 0);
  grad.addColorStop(0, '#1e5e2b');
  grad.addColorStop(0.5, '#2e7d3b');
  grad.addColorStop(1, '#4ca34f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  bctx.fillStyle = '#686868';
  bctx.fillRect(0, 0, 256, 256);

  // Dark relief groove beside central midrib + bright luminous chartreuse midrib
  ctx.strokeStyle = 'rgba(14, 48, 20, 0.72)';
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(256, 512);
  ctx.lineTo(256, 12);
  ctx.stroke();

  ctx.strokeStyle = '#d7ff99';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(256, 512);
  ctx.lineTo(256, 12);
  ctx.stroke();

  bctx.strokeStyle = '#f8f8f8';
  bctx.lineWidth = 7;
  bctx.beginPath();
  bctx.moveTo(128, 256);
  bctx.lineTo(128, 6);
  bctx.stroke();

  // Bold branching lateral veins & secondary forks readable from across the hall!
  for (let i = 0; i < 8; i++) {
    const y = 468 - i * 56;
    const span = 235 - i * 16;
    for (const side of [-1, 1]) {
      // Subtle dark crease shadow next to each vein
      ctx.strokeStyle = 'rgba(16, 52, 22, 0.65)';
      ctx.lineWidth = 9 - i * 0.4;
      ctx.beginPath();
      ctx.moveTo(256, y + 3);
      ctx.quadraticCurveTo(256 + side * span * 0.55, y - 28, 256 + side * span, y - 68);
      ctx.stroke();

      // Bright luminous lateral vein
      ctx.strokeStyle = '#c8fa82';
      ctx.lineWidth = 5.5 - i * 0.28;
      ctx.beginPath();
      ctx.moveTo(256, y);
      ctx.quadraticCurveTo(256 + side * span * 0.55, y - 32, 256 + side * span, y - 72);
      ctx.stroke();

      bctx.strokeStyle = '#e6e6e6';
      bctx.lineWidth = 3.2;
      bctx.beginPath();
      bctx.moveTo(128, y / 2);
      bctx.quadraticCurveTo(128 + side * (span / 2) * 0.55, y / 2 - 16, 128 + side * (span / 2), y / 2 - 36);
      bctx.stroke();

      // Secondary branching sub-veins
      ctx.strokeStyle = 'rgba(198, 248, 134, 0.78)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(256 + side * span * 0.44, y - 28);
      ctx.lineTo(256 + side * span * 0.76, y - 8);
      ctx.moveTo(256 + side * span * 0.6, y - 42);
      ctx.lineTo(256 + side * span * 0.88, y - 34);
      ctx.stroke();
    }
  }

  return {
    map: configureTexture(c),
    bumpMap: configureTexture(b, { srgb: false })
  };
}

// 9. Hibiscus Velvety Veined Petal Texture (deep maroon-crimson throat + high-contrast radiating veins)
export function makeHibiscusPetalTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');

  // Dramatic dark velvet throat -> rich scarlet -> luminous rose-pink ruffled outer rim
  const grad = ctx.createRadialGradient(256, 488, 18, 256, 300, 460);
  grad.addColorStop(0, '#3a0210');
  grad.addColorStop(0.24, '#7d0924');
  grad.addColorStop(0.55, '#db1f44');
  grad.addColorStop(0.84, '#f25574');
  grad.addColorStop(1, '#ff98ac');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // High-contrast radiating petal veins (burgundy grooves + pale-pink luminous streaks)
  for (let i = -9; i <= 9; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 204, 214, 0.55)' : 'rgba(82, 4, 20, 0.58)';
    ctx.lineWidth = i % 2 === 0 ? 3.4 : 4.0;
    ctx.beginPath();
    ctx.moveTo(256, 504);
    ctx.quadraticCurveTo(256 + i * 20, 280, 256 + i * 34, 18);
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

// 11. Warm Radial Spotlight Pool Texture (clearly visible warm golden museum light pool on floor!)
export function makeSpotlightPoolTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 124);
  g.addColorStop(0, 'rgba(255, 246, 200, 0.95)');
  g.addColorStop(0.38, 'rgba(255, 232, 162, 0.72)');
  g.addColorStop(0.68, 'rgba(255, 214, 128, 0.36)');
  g.addColorStop(0.88, 'rgba(255, 198, 102, 0.12)');
  g.addColorStop(1, 'rgba(255, 198, 102, 0)');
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
