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

// 5b. Full-Dome Carapace Scute Mosaic Texture (near-black seams + distinct per-plate tones wrapping all the way down front & sides!)
export function makeCarapaceMosaicTextures() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const b = document.createElement('canvas');
  b.width = 512;
  b.height = 512;
  const bctx = b.getContext('2d');

  // Near-black recessed seam background
  ctx.fillStyle = '#120a04';
  ctx.fillRect(0, 0, 512, 512);
  bctx.fillStyle = '#141414';
  bctx.fillRect(0, 0, 512, 512);

  // Draw distinct staggered rows of polygonal hexagonal scute plates wrapping top, front, and sides of sphere UV!
  const palettes = [
    ['#eab45e', '#b56028', '#523014'], // warm amber-chestnut
    ['#c6be64', '#7a7830', '#3d3c16'], // mottled olive-ochre
    ['#d98744', '#8f3f1c', '#451d0c'], // rich loggerhead russet
    ['#e4c078', '#9c6e34', '#4d3518']  // sunlit golden-brown
  ];

  const rows = 5;
  const cols = 6;
  const cellW = 512 / cols;
  const cellH = 320 / rows; // upper hemisphere + sides (y: 0..320 in sphere UV)

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cellW * 0.5);
    for (let col = -1; col <= cols; col++) {
      const cx = col * cellW + offset + cellW * 0.5;
      const cy = r * cellH + cellH * 0.5 + 8;
      const rx = cellW * 0.44;
      const ry = cellH * 0.43;
      const pal = palettes[(r * 3 + col + 8) % palettes.length];

      // Beveled raised hexagonal scute polygon
      const drawHex = (context, scale = 1.0) => {
        context.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
          const px = cx + Math.cos(a) * rx * scale;
          const py = cy + Math.sin(a) * ry * scale;
          if (k === 0) context.moveTo(px, py);
          else context.lineTo(px, py);
        }
        context.closePath();
      };

      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(rx, ry));
      g.addColorStop(0, pal[0]);
      g.addColorStop(0.55, pal[1]);
      g.addColorStop(0.92, pal[2]);
      g.addColorStop(1, '#120a04');
      drawHex(ctx, 0.94);
      ctx.fillStyle = g;
      ctx.fill();

      // Thick near-black seam groove outline between every scute!
      ctx.strokeStyle = '#120a04';
      ctx.lineWidth = 8.5;
      ctx.stroke();

      // Concentric growth-ring highlight inside plate
      drawHex(ctx, 0.58);
      ctx.strokeStyle = 'rgba(255, 224, 152, 0.36)';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Matching raised bump plate with dark sunken seam groove
      const bg = bctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(rx, ry));
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.75, '#b8b8b8');
      bg.addColorStop(1, '#101010');
      drawHex(bctx, 0.92);
      bctx.fillStyle = bg;
      bctx.fill();
      bctx.strokeStyle = '#080808';
      bctx.lineWidth = 9;
      bctx.stroke();
    }
  }

  // Marginal rim band along lower side edge
  ctx.fillStyle = '#7c4c24';
  ctx.fillRect(0, 326, 512, 46);
  ctx.strokeStyle = '#120a04';
  ctx.lineWidth = 7;
  for (let x = 0; x <= 512; x += 36) {
    ctx.strokeRect(x, 326, 36, 46);
  }
  // Pale plastron belly below
  ctx.fillStyle = '#e5cf95';
  ctx.fillRect(0, 376, 512, 136);

  return {
    map: configureTexture(c),
    bumpMap: configureTexture(b, { srgb: false })
  };
}

// 6. High-Contrast Scaly Reptile Skin Texture (turtle head & flippers)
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

  // Dark skin crease background between scales
  ctx.fillStyle = '#4a331c';
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#303030';
  bctx.fillRect(0, 0, 256, 256);

  // Bold contrasting olive-tan & chestnut leather scales with dark seam grooves
  const step = 28;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const ox = x + ((y / step) % 2) * (step / 2) + (rng() - 0.5) * 4;
      const oy = y + (rng() - 0.5) * 4;
      const r = 9.5 + rng() * 3.5;
      const pick = rng();
      ctx.fillStyle = pick < 0.35 ? '#7c552b' : pick < 0.7 ? '#c29f62' : '#96874a';
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#33200f';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      bctx.fillStyle = '#e5e5e5';
      bctx.beginPath();
      bctx.arc(ox, oy, r - 1.5, 0, Math.PI * 2);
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
