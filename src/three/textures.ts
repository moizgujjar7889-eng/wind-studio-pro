import * as THREE from 'three';
import { DressStyle } from '../data/studioCatalog';

const dressTextureCache = new Map<string, THREE.CanvasTexture>();
const envTextureCache = new Map<string, THREE.CanvasTexture>();

export function getDressTexture(dress: DressStyle, maxAnisotropy = 4): THREE.CanvasTexture {
  const cached = dressTextureCache.get(dress.id);
  if (cached) return cached;

  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Base gradient fabric
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, dress.highlightColor);
  grad.addColorStop(0.55, dress.primaryColor);
  grad.addColorStop(1, dress.secondaryColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle woven textile micro-grain
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let y = 0; y < size; y += 4) {
    ctx.fillRect(0, y, size, 1);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.03)';
  for (let x = 0; x < size; x += 4) {
    ctx.fillRect(x, 0, 1, size);
  }

  if (dress.skirtPattern === 'pleats') {
    const pleats = 24;
    const step = size / pleats;
    for (let i = 0; i < pleats; i++) {
      const pGrad = ctx.createLinearGradient(i * step, 0, (i + 1) * step, 0);
      pGrad.addColorStop(0, 'rgba(255,255,255,0.16)');
      pGrad.addColorStop(0.48, 'rgba(0,0,0,0.02)');
      pGrad.addColorStop(0.52, 'rgba(0,0,0,0.13)');
      pGrad.addColorStop(1, 'rgba(255,255,255,0.12)');
      ctx.fillStyle = pGrad;
      ctx.fillRect(i * step, 0, step, size);
    }
  } else if (dress.skirtPattern === 'polka') {
    ctx.fillStyle = dress.accentColor;
    const cols = 10;
    const rows = 10;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = ((c + (r % 2) * 0.5) / cols) * size;
        const cy = ((r + 0.5) / rows) * size;
        ctx.beginPath();
        ctx.arc(cx, cy, 10, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (dress.skirtPattern === 'floral') {
    const drawFlower = (fx: number, fy: number, rad: number) => {
      ctx.save();
      ctx.translate(fx, fy);
      ctx.fillStyle = '#4E8C45';
      ctx.beginPath();
      ctx.ellipse(rad * 0.9, rad * 0.5, rad * 0.7, rad * 0.28, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(-rad * 0.85, -rad * 0.4, rad * 0.6, rad * 0.25, -0.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = dress.accentColor;
      for (let p = 0; p < 6; p++) {
        const a = (p * Math.PI * 2) / 6;
        ctx.beginPath();
        ctx.arc(Math.cos(a) * rad * 0.62, Math.sin(a) * rad * 0.62, rad * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FFF6CF';
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 7; c++) {
        const fx = ((c + (r % 2) * 0.45) / 7) * size + 16;
        const fy = ((r + 0.45) / 6) * size;
        drawFlower(fx, fy, 15 + ((r + c) % 3) * 3);
      }
    }
  } else if (dress.skirtPattern === 'tiered') {
    // Tiered horizontal ruffle bands
    for (const bandY of [size * 0.33, size * 0.66, size * 0.94]) {
      const bandGrad = ctx.createLinearGradient(0, bandY - 18, 0, bandY + 6);
      bandGrad.addColorStop(0, 'rgba(0,0,0,0.16)');
      bandGrad.addColorStop(0.5, 'rgba(255,255,255,0.22)');
      bandGrad.addColorStop(1, 'rgba(0,0,0,0.04)');
      ctx.fillStyle = bandGrad;
      ctx.fillRect(0, bandY - 18, size, 24);
    }
  } else if (dress.skirtPattern === 'silk-sheen' || dress.skirtPattern === 'satin-wrap') {
    const sheen = ctx.createLinearGradient(0, 0, size, size);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.35, 'rgba(255,255,255,0.14)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.03)');
    sheen.addColorStop(0.7, 'rgba(255,255,255,0.16)');
    sheen.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, size, size);
  }

  // Delicate hem trim line
  ctx.fillStyle = dress.accentColor;
  ctx.globalAlpha = 0.55;
  ctx.fillRect(0, size - 8, size, 8);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;

  dressTextureCache.set(dress.id, tex);
  return tex;
}

export function getWoodPlankTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const key = 'wood-plank';
  const cached = envTextureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#8A6242';
  ctx.fillRect(0, 0, 512, 512);

  const plankCount = 8;
  const plankH = 512 / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const shade = 0.88 + ((i * 37) % 24) * 0.01;
    ctx.fillStyle = `rgb(${Math.round(138 * shade)}, ${Math.round(98 * shade)}, ${Math.round(66 * shade)})`;
    ctx.fillRect(0, i * plankH + 2, 512, plankH - 4);

    // Grain lines
    ctx.strokeStyle = 'rgba(48, 28, 14, 0.18)';
    ctx.lineWidth = 1.5;
    for (let g = 0; g < 6; g++) {
      const gy = i * plankH + 6 + g * ((plankH - 12) / 6);
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(170, gy + ((i + g) % 2 ? 3 : -3), 340, gy - 2, 512, gy);
      ctx.stroke();
    }

    // Gap line
    ctx.fillStyle = '#2B1B10';
    ctx.fillRect(0, i * plankH, 512, 3);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 6);
  tex.anisotropy = maxAnisotropy;
  envTextureCache.set(key, tex);
  return tex;
}

export function getStoneTileTexture(
  key: string,
  baseHex: string,
  groutHex: string,
  repeat = 6,
  maxAnisotropy = 4
): THREE.CanvasTexture {
  const cached = envTextureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = groutHex;
  ctx.fillRect(0, 0, 512, 512);

  const grid = 4;
  const cell = 512 / grid;
  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const offset = (r % 2) * (cell * 0.5);
      const x = ((c * cell + offset) % 512) - cell * 0.25;
      const y = r * cell;
      ctx.fillStyle = baseHex;
      ctx.globalAlpha = 0.85 + ((r * 7 + c * 13) % 15) * 0.01;
      ctx.fillRect(x + 3, y + 3, cell - 6, cell - 6);
      if (x + cell > 512) {
        ctx.fillRect(x - 512 + 3, y + 3, cell - 6, cell - 6);
      }
    }
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = maxAnisotropy;
  envTextureCache.set(key, tex);
  return tex;
}
