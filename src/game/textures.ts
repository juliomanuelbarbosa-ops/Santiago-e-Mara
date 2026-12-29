import * as THREE from 'three';
import type { BiomeId } from './types';

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

// Deterministic pseudo-random helper so procedural textures look richly organic without flicker
function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function finalizeTexturePair(
  albedoCanvas: HTMLCanvasElement,
  bumpCanvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const map = new THREE.CanvasTexture(albedoCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(repeatX, repeatY);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createBiomeFloorTexture(
  biome: BiomeId,
  maxAnisotropy: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const S = 512;
  const [canvas, ctx] = makeCanvas(S);
  const [bCanvas, bCtx] = makeCanvas(S);

  switch (biome) {
    case 'LIVING_ROOM': {
      // Rich honey-oak herringbone / plank hardwood parquet with realistic wood grain & bevel seams
      ctx.fillStyle = '#8b5a2e';
      ctx.fillRect(0, 0, S, S);
      bCtx.fillStyle = '#787878';
      bCtx.fillRect(0, 0, S, S);

      const plankH = 64;
      const plankW = 256;
      for (let row = 0; row < S / plankH; row++) {
        const y = row * plankH;
        const xOff = (row % 2) * 128;
        for (let col = -1; col <= 2; col++) {
          const x = col * plankW + xOff;
          const r = hash2d(col + 10, row + 3);
          const lum = Math.round(r * 22 - 11);
          const red = Math.min(255, Math.max(0, 174 + lum));
          const grn = Math.min(255, Math.max(0, 121 + Math.round(lum * 0.78)));
          const blu = Math.min(255, Math.max(0, 72 + Math.round(lum * 0.55)));
          ctx.fillStyle = `rgb(${red},${grn},${blu})`;
          ctx.fillRect(x + 2, y + 2, plankW - 4, plankH - 4);

          // Subtle top bevel highlight & bottom shadow
          const grad = ctx.createLinearGradient(x, y, x, y + plankH);
          grad.addColorStop(0, 'rgba(255,232,200,0.16)');
          grad.addColorStop(0.5, 'rgba(0,0,0,0)');
          grad.addColorStop(1, 'rgba(65,32,10,0.18)');
          ctx.fillStyle = grad;
          ctx.fillRect(x + 2, y + 2, plankW - 4, plankH - 4);

          // Organic wood grain ribbons
          for (let g = 0; g < 12; g++) {
            const gy = y + 5 + g * 4.8;
            ctx.strokeStyle =
              g % 2 === 0 ? 'rgba(85,46,18,0.14)' : 'rgba(225,180,126,0.1)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(x + 3, gy);
            for (let sx = 0; sx <= plankW - 6; sx += 32) {
              const wave = Math.sin((sx + row * 41) * 0.03 + g) * 2.1;
              ctx.lineTo(x + 3 + sx, gy + wave);
            }
            ctx.stroke();
          }

          // Bump plank face + dark recessed seam
          bCtx.fillStyle = '#a4a4a4';
          bCtx.fillRect(x + 2, y + 2, plankW - 4, plankH - 4);
          bCtx.strokeStyle = '#323232';
          bCtx.lineWidth = 3;
          bCtx.strokeRect(x + 1, y + 1, plankW - 2, plankH - 2);
        }
      }
      return finalizeTexturePair(canvas, bCanvas, 14, 14, maxAnisotropy);
    }

    case 'BALL_PIT': {
      // Soft interlocking EVA playroom foam mats with quilted micro-tread & bright stitching
      const palette = ['#2f86e5', '#2472ca', '#3996f4', '#1f64b5'];
      const tile = 128;
      ctx.fillStyle = '#184b8a';
      ctx.fillRect(0, 0, S, S);
      bCtx.fillStyle = '#404040';
      bCtx.fillRect(0, 0, S, S);

      for (let gy = 0; gy < 4; gy++) {
        for (let gx = 0; gx < 4; gx++) {
          const x = gx * tile;
          const y = gy * tile;
          ctx.fillStyle = palette[(gx + gy) % palette.length];
          ctx.fillRect(x + 4, y + 4, tile - 8, tile - 8);

          // Cushion sheen gradient
          const grad = ctx.createRadialGradient(
            x + tile * 0.38,
            y + tile * 0.35,
            8,
            x + tile * 0.5,
            y + tile * 0.5,
            tile * 0.72,
          );
          grad.addColorStop(0, 'rgba(255,255,255,0.2)');
          grad.addColorStop(1, 'rgba(10,30,65,0.18)');
          ctx.fillStyle = grad;
          ctx.fillRect(x + 4, y + 4, tile - 8, tile - 8);

          // Subtle foam diamond dimples
          bCtx.fillStyle = '#9e9e9e';
          bCtx.fillRect(x + 4, y + 4, tile - 8, tile - 8);
          for (let dy = 16; dy < tile - 12; dy += 16) {
            for (let dx = 16; dx < tile - 12; dx += 16) {
              ctx.fillStyle = 'rgba(255,255,255,0.06)';
              ctx.fillRect(x + dx, y + dy, 4, 4);
              bCtx.fillStyle = '#bababa';
              bCtx.fillRect(x + dx, y + dy, 4, 4);
            }
          }
        }
      }
      return finalizeTexturePair(canvas, bCanvas, 14, 14, maxAnisotropy);
    }

    case 'SLEIGH_RUN': {
      // Sculpted alpine snowdrift powder with blue ice troughs & crisp crystal sparkles
      const bg = ctx.createLinearGradient(0, 0, S, S);
      bg.addColorStop(0, '#eef7fc');
      bg.addColorStop(0.5, '#dfeff8');
      bg.addColorStop(1, '#eaf5fc');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, S, S);
      bCtx.fillStyle = '#828282';
      bCtx.fillRect(0, 0, S, S);

      // Soft wind-carved snow ripples
      for (let i = 0; i < 42; i++) {
        const y = (i / 42) * S;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.55)' : 'rgba(155,198,225,0.28)';
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(0, y);
        for (let x = 0; x <= S; x += 32) {
          ctx.lineTo(x, y + Math.sin(x * 0.025 + i) * 7);
        }
        ctx.stroke();

        bCtx.strokeStyle = i % 2 === 0 ? '#a8a8a8' : '#656565';
        bCtx.lineWidth = 8;
        bCtx.beginPath();
        bCtx.moveTo(0, y);
        for (let x = 0; x <= S; x += 32) {
          bCtx.lineTo(x, y + Math.sin(x * 0.025 + i) * 7);
        }
        bCtx.stroke();
      }
      // Crisp crystalline snow glints
      for (let i = 0; i < 360; i++) {
        const x = hash2d(i, 1.3) * S;
        const y = hash2d(i, 7.9) * S;
        ctx.fillStyle = i % 4 === 0 ? '#ffffff' : 'rgba(175,218,244,0.6)';
        ctx.fillRect(x, y, 3, 3);
      }
      return finalizeTexturePair(canvas, bCanvas, 14, 14, maxAnisotropy);
    }

    case 'GRAND_GARDEN': {
      // Sunlit storybook manicured lawn with lush painterly grass blades & clover flecks
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#57b556' : '#4ba54c';
        ctx.fillRect(i * 128, 0, 128, S);
      }
      bCtx.fillStyle = '#7e7e7e';
      bCtx.fillRect(0, 0, S, S);

      for (let i = 0; i < 2200; i++) {
        const x = hash2d(i, 2.1) * S;
        const y = hash2d(i, 5.7) * S;
        const h = 6 + hash2d(i, 9.2) * 10;
        const pick = i % 5;
        ctx.fillStyle =
          pick === 0
            ? '#74cf68'
            : pick === 1
              ? '#3f8f42'
              : pick === 2
                ? '#65c45d'
                : pick === 3
                  ? '#499d4a'
                  : '#86d970';
        ctx.fillRect(x, y, 2.4, h);
        bCtx.fillStyle = pick % 2 === 0 ? '#a6a6a6' : '#646464';
        bCtx.fillRect(x, y, 2, h);
      }
      // Occasional tiny white daisy specks in the meadow
      for (let i = 0; i < 24; i++) {
        const x = hash2d(i + 50, 3.3) * S;
        const y = hash2d(i + 50, 8.8) * S;
        ctx.fillStyle = '#fff9db';
        ctx.beginPath();
        ctx.arc(x, y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      return finalizeTexturePair(canvas, bCanvas, 15, 15, maxAnisotropy);
    }

    case 'COBBLESTONE_GP': {
      return createCobblestoneTexture(16, 16, maxAnisotropy);
    }

    case 'ARCOS_DE_VALDEVEZ': {
      // Lush Minho river-valley meadow with warm golden sunlight mottling & rich grass tufts
      ctx.fillStyle = '#4f853c';
      ctx.fillRect(0, 0, S, S);
      bCtx.fillStyle = '#7c7c7c';
      bCtx.fillRect(0, 0, S, S);

      // Soft sunlit meadow patches
      for (let i = 0; i < 28; i++) {
        const cx = hash2d(i, 4.1) * S;
        const cy = hash2d(i, 8.3) * S;
        const rad = 45 + hash2d(i, 12.1) * 75;
        const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
        g.addColorStop(0, i % 2 === 0 ? 'rgba(128,179,76,0.34)' : 'rgba(54,99,42,0.28)');
        g.addColorStop(1, 'rgba(79,133,60,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, S, S);
      }

      for (let i = 0; i < 2000; i++) {
        const x = hash2d(i, 1.7) * S;
        const y = hash2d(i, 6.4) * S;
        const h = 5 + hash2d(i, 3.8) * 9;
        ctx.fillStyle =
          i % 4 === 0
            ? '#6fa14d'
            : i % 4 === 1
              ? '#3d6d30'
              : i % 4 === 2
                ? '#5e9243'
                : '#85b357';
        ctx.fillRect(x, y, 2.5, h);
        bCtx.fillStyle = i % 2 === 0 ? '#a4a4a4' : '#646464';
        bCtx.fillRect(x, y, 2, h);
      }
      return finalizeTexturePair(canvas, bCanvas, 16, 16, maxAnisotropy);
    }
  }
}

/**
 * Authentic Portuguese Calçada / Cobblestone Paver Texture (512x512 Albedo + High-Relief Bump)
 */
export function createCobblestoneTexture(
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const S = 512;
  const [canvas, ctx] = makeCanvas(S);
  const [bCanvas, bCtx] = makeCanvas(S);

  // Dark earthy mortar bed
  ctx.fillStyle = '#4e4a44';
  ctx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#252525';
  bCtx.fillRect(0, 0, S, S);

  const rows = 8;
  const cols = 8;
  const cellW = S / cols;
  const cellH = S / rows;
  const stonePalette = [
    [168, 162, 152],
    [152, 146, 138],
    [182, 174, 162],
    [138, 133, 126],
    [160, 150, 138],
  ];

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cellW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const jitterX = (hash2d(c + 20, r) - 0.5) * 4;
      const jitterY = (hash2d(c, r + 20) - 0.5) * 3;
      const x = c * cellW + offset + 3 + jitterX;
      const y = r * cellH + 3 + jitterY;
      const w = cellW - 7;
      const h = cellH - 7;

      const base = stonePalette[Math.floor(hash2d(c + 7, r + 13) * stonePalette.length)];
      const shade = Math.round((hash2d(c * 3, r * 5) - 0.5) * 20);
      const R = Math.min(255, Math.max(0, base[0] + shade));
      const G = Math.min(255, Math.max(0, base[1] + shade));
      const B = Math.min(255, Math.max(0, base[2] + shade));

      // Rounded paver stone with soft top highlight
      const drawStone = (target: CanvasRenderingContext2D, fill: string | CanvasGradient, pad = 0) => {
        const rad = 8;
        const sx = x + pad;
        const sy = y + pad;
        const sw = w - pad * 2;
        const sh = h - pad * 2;
        target.beginPath();
        target.moveTo(sx + rad, sy);
        target.lineTo(sx + sw - rad, sy);
        target.quadraticCurveTo(sx + sw, sy, sx + sw, sy + rad);
        target.lineTo(sx + sw, sy + sh - rad);
        target.quadraticCurveTo(sx + sw, sy + sh, sx + sw - rad, sy + sh);
        target.lineTo(sx + rad, sy + sh);
        target.quadraticCurveTo(sx, sy + sh, sx, sy + sh - rad);
        target.lineTo(sx, sy + rad);
        target.quadraticCurveTo(sx, sy, sx + rad, sy);
        target.closePath();
        target.fillStyle = fill;
        target.fill();
      };

      const grad = ctx.createLinearGradient(x, y, x, y + h);
      grad.addColorStop(0, `rgb(${Math.min(255, R + 18)},${Math.min(255, G + 16)},${Math.min(255, B + 14)})`);
      grad.addColorStop(0.7, `rgb(${R},${G},${B})`);
      grad.addColorStop(1, `rgb(${Math.max(0, R - 24)},${Math.max(0, G - 24)},${Math.max(0, B - 22)})`);
      drawStone(ctx, grad);

      // Stone mineral speckle
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x + 8, y + 6, w * 0.45, 4);

      // Bump height
      drawStone(bCtx, '#c8c8c8', 1);
      drawStone(bCtx, '#e8e8e8', 5);
    }
  }

  return finalizeTexturePair(canvas, bCanvas, repeatX, repeatY, maxAnisotropy);
}

/**
 * Weathered Minho Ashlar Granite Masonry Texture (Ponte Velha, Embankments, Plazas, Church Trim)
 */
export function createGraniteMasonryTexture(
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const S = 512;
  const [canvas, ctx] = makeCanvas(S);
  const [bCanvas, bCtx] = makeCanvas(S);

  ctx.fillStyle = '#534e47';
  ctx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#282828';
  bCtx.fillRect(0, 0, S, S);

  const rows = 6;
  const rowH = S / rows;
  for (let r = 0; r < rows; r++) {
    const cols = r % 2 === 0 ? 4 : 3;
    const colW = S / cols;
    const offset = (r % 2) * (colW * 0.4);
    for (let c = -1; c <= cols; c++) {
      const x = c * colW + offset + 3;
      const y = r * rowH + 3;
      const w = colW - 6;
      const h = rowH - 6;
      const v = Math.round((hash2d(c + 4, r + 9) - 0.5) * 26);
      const R = 158 + v;
      const G = 152 + v;
      const B = 142 + Math.round(v * 0.9);

      const g = ctx.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, `rgb(${R + 14},${G + 14},${B + 12})`);
      g.addColorStop(1, `rgb(${R - 18},${G - 18},${B - 16})`);
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);

      // Granite quartz & moss patina flecks
      for (let f = 0; f < 22; f++) {
        const fx = x + hash2d(c * 19 + f, r * 11) * (w - 4);
        const fy = y + hash2d(c * 7 + f, r * 23) * (h - 4);
        ctx.fillStyle =
          f % 7 === 0
            ? 'rgba(104,132,72,0.22)'
            : f % 2 === 0
              ? 'rgba(255,252,244,0.16)'
              : 'rgba(62,56,48,0.18)';
        ctx.fillRect(fx, fy, 4, 3);
      }

      bCtx.fillStyle = '#bcbcbc';
      bCtx.fillRect(x + 1, y + 1, w - 2, h - 2);
      bCtx.fillStyle = '#dcdcdc';
      bCtx.fillRect(x + 5, y + 5, w - 10, h - 10);
    }
  }

  return finalizeTexturePair(canvas, bCanvas, repeatX, repeatY, maxAnisotropy);
}

/**
 * Sun-Baked Portuguese Terracotta Barrel Roof Tiles (Scalloped Curved Shingles + Deep Shadow Troughs)
 */
export function createTerracottaRoofTexture(
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const S = 512;
  const [canvas, ctx] = makeCanvas(S);
  const [bCanvas, bCtx] = makeCanvas(S);

  ctx.fillStyle = '#7e301d';
  ctx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#383838';
  bCtx.fillRect(0, 0, S, S);

  const rows = 8;
  const cols = 10;
  const tileW = S / cols;
  const tileH = S / rows;

  for (let r = 0; r < rows; r++) {
    const y = r * tileH;
    for (let c = 0; c < cols; c++) {
      const x = c * tileW;
      const tone = Math.round((hash2d(c + 3, r + 11) - 0.5) * 32);
      const R = Math.min(245, Math.max(120, 204 + tone));
      const G = Math.min(145, Math.max(55, 86 + Math.round(tone * 0.6)));
      const B = Math.min(95, Math.max(30, 50 + Math.round(tone * 0.4)));

      // Curved barrel highlight across tile width
      const grad = ctx.createLinearGradient(x, y, x + tileW, y);
      grad.addColorStop(0, `rgb(${R - 45},${Math.max(25, G - 26)},${Math.max(15, B - 16)})`);
      grad.addColorStop(0.35, `rgb(${Math.min(255, R + 22)},${Math.min(175, G + 18)},${Math.min(125, B + 12)})`);
      grad.addColorStop(0.75, `rgb(${R},${G},${B})`);
      grad.addColorStop(1, `rgb(${R - 52},${Math.max(20, G - 30)},${Math.max(14, B - 18)})`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.rect(x + 1, y, tileW - 2, tileH - 4);
      ctx.arc(x + tileW * 0.5, y + tileH - 5, tileW * 0.48, 0, Math.PI);
      ctx.fill();

      // Overlap shadow below each row
      ctx.fillStyle = 'rgba(42,14,8,0.34)';
      ctx.fillRect(x, y + tileH - 4, tileW, 4);

      const bGrad = bCtx.createLinearGradient(x, y, x + tileW, y);
      bGrad.addColorStop(0, '#363636');
      bGrad.addColorStop(0.45, '#ececec');
      bGrad.addColorStop(1, '#303030');
      bCtx.fillStyle = bGrad;
      bCtx.fillRect(x + 1, y + 1, tileW - 2, tileH - 4);
    }
  }

  return finalizeTexturePair(canvas, bCanvas, repeatX, repeatY, maxAnisotropy);
}

/**
 * Hand-Troweled Lime Stucco Plaster with Subtle Portuguese Azulejo Ceramic Trim Accent
 */
export function createMinhoPlasterTexture(
  baseHex: string,
  maxAnisotropy: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const S = 256;
  const [canvas, ctx] = makeCanvas(S);
  const [bCanvas, bCtx] = makeCanvas(S);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, S, S);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, S, S);

  // Warm troweled plaster clouds
  for (let i = 0; i < 420; i++) {
    const x = hash2d(i, 2.7) * S;
    const y = hash2d(i, 9.1) * S;
    const rad = 6 + hash2d(i, 4.4) * 18;
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(255,252,245,0.09)' : 'rgba(120,102,80,0.06)';
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();

    bCtx.fillStyle = i % 2 === 0 ? 'rgba(175,175,175,0.22)' : 'rgba(95,95,95,0.22)';
    bCtx.beginPath();
    bCtx.arc(x, y, rad * 0.7, 0, Math.PI * 2);
    bCtx.fill();
  }

  return finalizeTexturePair(canvas, bCanvas, 2, 2, maxAnisotropy);
}

/**
 * Woven Living Room Tapestry Rug Texture (Rich storybook geometric border + warm tassels feel)
 */
export function createWovenRugTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const S = 512;
  const [canvas, ctx] = makeCanvas(S);

  // Cream linen base
  ctx.fillStyle = '#f2dec1';
  ctx.fillRect(0, 0, S, S);

  // Outer terracotta border
  ctx.strokeStyle = '#c85a32';
  ctx.lineWidth = 34;
  ctx.strokeRect(24, 24, S - 48, S - 48);

  // Inner cobalt blue storybook stripe
  ctx.strokeStyle = '#255c99';
  ctx.lineWidth = 10;
  ctx.strokeRect(56, 56, S - 112, S - 112);

  // Golden diamond weave motifs along inner border
  ctx.fillStyle = '#e5a93b';
  for (let i = 80; i <= S - 80; i += 32) {
    for (const [dx, dy] of [
      [i, 76],
      [i, S - 76],
      [76, i],
      [S - 76, i],
    ]) {
      ctx.beginPath();
      ctx.moveTo(dx, dy - 7);
      ctx.lineTo(dx + 7, dy);
      ctx.lineTo(dx, dy + 7);
      ctx.lineTo(dx - 7, dy);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Center warm medallion
  ctx.strokeStyle = 'rgba(200,90,50,0.35)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, 110, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle woven thread noise
  for (let y = 0; y < S; y += 4) {
    ctx.fillStyle = y % 8 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(90,55,25,0.05)';
    ctx.fillRect(0, y, S, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createFabricBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 6) {
    for (let x = 0; x < 256; x += 6) {
      ctx.fillStyle = (x + y) % 12 === 0 ? '#b2b2b2' : '#5e5e5e';
      ctx.fillRect(x, y, 5, 5);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128);
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(18, 12, 30, 0.58)');
  grad.addColorStop(0.5, 'rgba(18, 12, 30, 0.24)');
  grad.addColorStop(1, 'rgba(18, 12, 30, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCheckeredBannerTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#ffffff' : '#18181f';
      ctx.fillRect(x * 32, y * 64, 32, 64);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAnisotropy;
  return tex;
}
