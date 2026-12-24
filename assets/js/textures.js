import * as THREE from '../vendor/three.module.min.js';

// System font stack only — NO external Google Fonts.
export const SYS_FONT =
  '-apple-system, BlinkMacSystemFont, "PingFang HK", "PingFang TC", "Microsoft JhengHei", "微軟正黑體", "Noto Sans TC", sans-serif';

function configureTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeatX > 1 || repeatY > 1) tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export function makeWoodFloorTexture(base = '#d4a976', plank = '#c4935e', grain = '#b5824d') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    ctx.fillStyle = r % 2 === 0 ? base : plank;
    ctx.fillRect(0, y, 512, rowH - 2);

    // subtle wood streaks
    ctx.fillStyle = grain;
    ctx.globalAlpha = 0.14;
    for (let s = 0; s < 5; s++) {
      ctx.fillRect(0, y + 6 + s * 11, 512, 2);
    }
    ctx.globalAlpha = 1;

    // plank seams
    ctx.fillStyle = '#9c6e40';
    ctx.fillRect(0, y + rowH - 2, 512, 2);
    const offset = (r % 2) * 128 + ((r * 53) % 90);
    ctx.fillRect(offset % 512, y, 2, rowH);
    ctx.fillRect((offset + 256) % 512, y, 2, rowH);
  }
  return configureTexture(c, { repeatX: 6, repeatY: 6 });
}

export function makeStoneTileTexture(bg = '#ebe6d8', tile = '#e2dccb', grout = '#cfc8b6') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = grout;
  ctx.fillRect(0, 0, 512, 512);
  const n = 4;
  const step = 512 / n;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? bg : tile;
      ctx.fillRect(x * step + 3, y * step + 3, step - 6, step - 6);
    }
  }
  return configureTexture(c, { repeatX: 5, repeatY: 5 });
}

export function makeWallPlasterTexture(base = '#f7f1e3') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const x = (i * 73) % 256;
    const y = (i * 139) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(180,165,140,0.08)';
    ctx.fillRect(x, y, 3, 3);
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
  // Gold borders
  ctx.fillStyle = '#dfba62';
  ctx.fillRect(10, 0, 8, 512);
  ctx.fillRect(238, 0, 8, 512);
  ctx.fillStyle = '#8d1d24';
  ctx.fillRect(22, 0, 4, 512);
  ctx.fillRect(230, 0, 4, 512);
  // Subtle diamond carpet weave
  ctx.strokeStyle = 'rgba(235, 198, 110, 0.14)';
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

  // Subtle horizontal brushed lines
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  for (let y = 0; y < 512; y += 6) {
    ctx.fillRect(0, y, 512, 1);
  }
  // Center gap
  ctx.fillStyle = '#3d454d';
  ctx.fillRect(253, 0, 6, 512);
  // Subtle panel insets
  ctx.strokeStyle = 'rgba(80,90,100,0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 210, 464);
  ctx.strokeRect(278, 24, 210, 464);
  return configureTexture(c);
}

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

  // Background with rounded frame
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, width - 28, height - 28);

  // Inner hairline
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

  // Cream card surface
  ctx.fillStyle = '#fffcf5';
  ctx.fillRect(0, 0, 768, 512);

  // Header bar
  ctx.fillStyle = themeColor;
  ctx.fillRect(0, 0, 768, 126);

  // Outer border
  ctx.strokeStyle = themeColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 758, 502);

  // Badge pill
  ctx.fillStyle = '#f5cb6c';
  ctx.fillRect(36, 22, 220, 32);
  ctx.fillStyle = '#1f362d';
  ctx.font = `700 20px ${SYS_FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(badge, 48, 38);

  // Title
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 42px ${SYS_FONT}`;
  ctx.fillText(title, 36, 88, 696);

  // Bullet lines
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

  // Fun fact box at bottom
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
