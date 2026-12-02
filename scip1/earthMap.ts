import { feature } from 'topojson-client';
import landAtlas from 'world-atlas/land-50m.json';
import type { BiomeColor, SpinSample } from '../types/globe';

export const EARTH_TEX_WIDTH = 2048;
export const EARTH_TEX_HEIGHT = 1024;
const DATA_TEX_WIDTH = 1024;
const DATA_TEX_HEIGHT = 512;

const BIOME_IDS: Record<BiomeColor, number> = {
  blue: 0,
  green: 1,
  yellow: 2,
  white: 3,
};

const ID_TO_BIOME: BiomeColor[] = ['blue', 'green', 'yellow', 'white'];

interface SpineSegment {
  points: Array<[number, number, number]>; // [lon, lat, halfWidthDeg]
  latScale?: number;
}

// Realistic multi-point curved geographic spines for major deserts (no simple circles!)
const DESERT_SPINES: SpineSegment[] = [
  // Sahara (sweeping from Atlantic coast across North Africa to Red Sea)
  {
    points: [
      [-15.5, 22.0, 5.8],
      [-8.0, 24.5, 7.6],
      [2.0, 26.0, 8.2],
      [13.0, 24.0, 8.5],
      [24.0, 22.5, 7.8],
      [32.5, 23.0, 6.4],
    ],
  },
  // Arabian Peninsula Desert (Rub' al Khali -> Syrian Desert)
  {
    points: [
      [38.5, 31.0, 4.2],
      [42.0, 25.0, 5.8],
      [47.5, 20.5, 6.2],
      [53.5, 19.0, 4.4],
    ],
  },
  // Iranian Plateau & Central Asian Karakum / Kyzylkum
  {
    points: [
      [54.5, 31.5, 3.8],
      [58.5, 37.5, 5.2],
      [64.0, 41.5, 5.0],
    ],
  },
  // Taklamakan & Gobi Crescent
  {
    points: [
      [79.0, 39.0, 3.4],
      [86.0, 40.2, 4.0],
      [96.0, 41.5, 4.2],
      [106.5, 42.8, 3.8],
    ],
  },
  // Thar Desert
  {
    points: [
      [69.5, 25.5, 2.8],
      [72.5, 27.8, 2.7],
    ],
  },
  // Australian Outback (crescent interior avoiding lush tropical north & east coast)
  {
    points: [
      [117.5, -24.5, 4.6],
      [125.0, -24.0, 6.2],
      [133.0, -25.0, 6.0],
      [139.0, -27.2, 4.2],
    ],
  },
  // Namib & Kalahari
  {
    points: [
      [15.2, -23.0, 2.4],
      [18.8, -24.5, 4.2],
      [22.5, -23.0, 3.6],
    ],
  },
  // Horn of Africa (Somalia / Ogaden arid belt)
  {
    points: [
      [44.0, 4.5, 2.2],
      [48.5, 8.5, 2.4],
      [50.5, 11.2, 1.8],
    ],
  },
  // Tibetan Plateau high-altitude arid interior (between Himalayas and Kunlun)
  {
    points: [
      [81.5, 32.2, 2.1],
      [88.5, 32.0, 2.3],
    ],
  },
  // North American Great Basin, Sonoran, Mojave & Chihuahuan
  {
    points: [
      [-118.0, 40.2, 2.6],
      [-116.0, 35.5, 3.2],
      [-112.5, 31.5, 3.6],
      [-106.5, 29.0, 3.8],
    ],
  },
  // Atacama Coastal Strip
  {
    points: [
      [-70.8, -17.5, 1.9],
      [-69.5, -23.5, 2.2],
      [-70.0, -28.0, 1.8],
    ],
  },
  // Patagonian Arid Steppe
  {
    points: [
      [-68.5, -39.5, 2.4],
      [-68.2, -44.5, 2.5],
      [-69.0, -49.0, 2.0],
    ],
  },
];

// Realistic curved mountain snow spines (Himalayas, Andes, Rockies, Alps, Scandinavia, Caucasus, NZ)
const ALPINE_SNOW_SPINES: SpineSegment[] = [
  // Himalayan & Karakoram Arc + Kunlun branch
  {
    points: [
      [72.0, 36.2, 2.4],
      [77.5, 34.0, 2.7],
      [83.5, 30.2, 2.3],
      [89.5, 28.6, 2.1],
      [96.5, 29.5, 2.1],
    ],
  },
  {
    points: [
      [75.5, 35.5, 1.9],
      [84.0, 35.6, 2.1],
      [93.0, 34.8, 1.9],
    ],
  },
  // Andes High Peaks (Peru through Patagonia)
  {
    points: [
      [-77.8, -6.5, 1.1],
      [-74.8, -11.8, 1.2],
      [-70.2, -16.5, 1.4],
      [-68.5, -23.0, 1.5],
      [-70.0, -33.0, 1.4],
      [-72.2, -45.5, 1.5],
    ],
  },
  // Alaska Range & Rocky Mountains
  {
    points: [
      [-150.0, 63.0, 2.2],
      [-137.0, 60.5, 2.1],
      [-125.0, 56.0, 1.9],
      [-117.5, 51.5, 1.7],
      [-110.8, 44.2, 1.3],
      [-106.5, 39.2, 1.1],
    ],
  },
  // European Alps
  {
    points: [
      [6.8, 45.8, 1.3],
      [10.2, 46.6, 1.4],
      [13.6, 47.1, 1.1],
    ],
  },
  // Scandinavian Mountains
  {
    points: [
      [7.8, 61.5, 1.1],
      [14.2, 66.2, 1.3],
      [19.5, 69.2, 1.1],
    ],
  },
  // Greater Caucasus
  {
    points: [
      [41.2, 43.3, 1.0],
      [46.8, 41.7, 0.9],
    ],
  },
  // Iceland Vatnajokull Ice Cap
  {
    points: [
      [-18.0, 64.5, 0.9],
      [-16.4, 64.4, 0.9],
    ],
  },
  // New Zealand Southern Alps
  {
    points: [
      [168.0, -44.8, 0.8],
      [171.0, -43.3, 0.8],
    ],
  },
];

function hash2D(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function smoothNoise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);

  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    value += amp * smoothNoise(x * freq, y * freq);
    norm += amp;
    freq *= 2.07;
    amp *= 0.5;
  }
  return value / norm;
}

function ridgedFbm(x: number, y: number, octaves = 4): number {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = smoothNoise(x * freq, y * freq);
    const ridge = 1 - Math.abs(n * 2 - 1);
    value += amp * ridge * ridge;
    norm += amp;
    freq *= 2.15;
    amp *= 0.5;
  }
  return value / norm;
}

// Distance ratio to a piecewise curved geographic spine (returns <= 1.0 inside core shape)
function spineField(lon: number, lat: number, spines: SpineSegment[]): number {
  let minRatio = 999;

  for (const spine of spines) {
    const pts = spine.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const [x1, y1, w1] = pts[i];
      const [x2, y2, w2] = pts[i + 1];
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      let t = lenSq > 0 ? ((lon - x1) * dx + (lat - y1) * dy) / lenSq : 0;
      t = Math.max(0, Math.min(1, t));

      const px = x1 + t * dx;
      const py = y1 + t * dy;
      const hw = w1 + t * (w2 - w1);
      const cosLat = Math.max(0.35, Math.cos((py * Math.PI) / 180));
      const dist = Math.hypot((lon - px) * cosLat, (lat - py) * 1.15);
      const ratio = dist / hw;
      if (ratio < minRatio) minRatio = ratio;
    }
  }

  return minRatio;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export interface EarthMapAssets {
  albedoCanvas: HTMLCanvasElement;
  bumpCanvas: HTMLCanvasElement;
  roughnessCanvas: HTMLCanvasElement;
  cloudsCanvas: HTMLCanvasElement;
  sampleAtUV: (u: number, v: number) => SpinSample;
}

let cachedAssets: EarthMapAssets | null = null;

function drawRing(ctx: CanvasRenderingContext2D, ring: number[][], w: number, h: number) {
  if (ring.length === 0) return;

  // Skip degenerate South Pole closing ring (e.g. lat <= -89.5 around all longitudes)
  if (ring.every(([, lat]) => lat < -89.5)) {
    return;
  }

  const pts: Array<[number, number]> = [];
  let prevLon = ring[0][0];
  let minLon = prevLon;
  let maxLon = prevLon;
  pts.push([prevLon, ring[0][1]]);

  for (let i = 1; i < ring.length; i++) {
    let lon = ring[i][0];
    while (lon - prevLon > 180) lon -= 360;
    while (lon - prevLon < -180) lon += 360;
    prevLon = lon;
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
    pts.push([lon, ring[i][1]]);
  }

  const isPolarSpanning = Math.abs(pts[pts.length - 1][0] - pts[0][0]) > 180;
  if (isPolarSpanning) {
    const startX = ((pts[0][0] + 180) / 360) * w;
    const endX = ((pts[pts.length - 1][0] + 180) / 360) * w;
    const poleY = pts[0][1] < 0 ? h : 0;

    ctx.moveTo(startX, ((90 - pts[0][1]) / 180) * h);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(((pts[i][0] + 180) / 360) * w, ((90 - pts[i][1]) / 180) * h);
    }
    ctx.lineTo(endX, poleY);
    ctx.lineTo(startX, poleY);
    ctx.closePath();
    return;
  }

  const offsets = [0];
  if (minLon < -180) offsets.push(w);
  if (maxLon > 180) offsets.push(-w);

  for (const offset of offsets) {
    ctx.moveTo(((pts[0][0] + 180) / 360) * w + offset, ((90 - pts[0][1]) / 180) * h);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(((pts[i][0] + 180) / 360) * w + offset, ((90 - pts[i][1]) / 180) * h);
    }
    ctx.closePath();
  }
}

// Iconic real-world inland lakes missing from ocean-only land-50m.json
const MAJOR_INLAND_LAKES: Array<Array<[number, number]>> = [
  // Lake Superior
  [[-92.1, 46.8], [-90.5, 47.9], [-88.3, 48.8], [-86.0, 48.7], [-84.6, 46.6], [-86.8, 46.5], [-89.5, 47.0]],
  // Lake Michigan
  [[-87.8, 41.7], [-87.9, 44.2], [-86.9, 45.8], [-85.0, 45.8], [-85.8, 44.5], [-86.3, 42.3], [-87.1, 41.6]],
  // Lake Huron
  [[-84.7, 45.8], [-83.0, 46.2], [-80.1, 45.9], [-79.8, 44.8], [-82.2, 43.0], [-83.8, 43.9], [-84.0, 45.3]],
  // Lake Erie & Lake Ontario
  [[-83.4, 41.6], [-81.2, 42.6], [-78.9, 42.9], [-79.7, 42.2], [-82.6, 41.4]],
  [[-79.8, 43.3], [-78.0, 43.9], [-76.1, 44.1], [-76.5, 43.5], [-79.1, 43.2]],
  // Lake Victoria (East Africa)
  [[31.7, -1.0], [32.7, 0.3], [34.2, -0.1], [34.1, -2.2], [32.9, -2.6], [31.8, -2.1]],
  // Lake Baikal (Siberia)
  [[103.8, 51.7], [105.5, 52.3], [107.6, 53.6], [109.6, 55.6], [109.9, 55.2], [108.1, 53.3], [106.0, 52.1], [104.2, 51.5]],
];

function buildCloudCanvas(w: number, h: number): HTMLCanvasElement {
  const cw = w >> 1;
  const ch = h >> 1;
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(cw, ch);
  const data = img.data;

  for (let y = 0; y < ch; y++) {
    const lat = 90 - ((y + 0.5) / ch) * 180;
    const latBand = Math.cos((lat * Math.PI) / 180);
    const stormBelt = 0.08 * Math.sin((lat * Math.PI) / 30);

    for (let x = 0; x < cw; x++) {
      const lon = ((x + 0.5) / cw) * 360 - 180;
      const sx = (lon + 180) * 0.024;
      const sy = (lat + 90) * 0.038;

      const warpX = fbm(sx + 4.1, sy + 2.7, 3) * 2.2;
      const warpY = fbm(sx + 13.7, sy + 9.2, 3) * 1.5;
      const density = fbm(sx * 1.5 + warpX, sy * 1.5 + warpY, 4) + stormBelt;

      // Light, sparse wispy clouds (~14% coverage) so surface colors stay crystal clear
      const alphaRaw = Math.max(0, (density - 0.63) / 0.25);
      const alpha = Math.min(1, Math.pow(alphaRaw, 1.3)) * (0.65 + 0.35 * latBand);

      const idx = (y * cw + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = Math.round(alpha * 120);
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

export function buildEarthMapAssets(): EarthMapAssets {
  if (cachedAssets) return cachedAssets;

  const w = EARTH_TEX_WIDTH;
  const h = EARTH_TEX_HEIGHT;

  const topology = landAtlas as unknown as Parameters<typeof feature>[0];
  const landObj = (
    landAtlas as unknown as {
      objects: { land: Parameters<typeof feature>[1] };
    }
  ).objects.land;
  const landGeo = feature(topology, landObj) as unknown as {
    features: Array<{
      geometry: {
        type: 'Polygon' | 'MultiPolygon';
        coordinates: number[][][] | number[][][][];
      };
    }>;
  };

  // 1. Crisp 50m unified land mask (zero internal country borders)
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = w;
  maskCanvas.height = h;
  const maskCtx = maskCanvas.getContext('2d', { willReadFrequently: true })!;
  maskCtx.fillStyle = '#000000';
  maskCtx.fillRect(0, 0, w, h);
  maskCtx.fillStyle = '#FFFFFF';

  landGeo.features.forEach((feat) => {
    maskCtx.beginPath();
    if (feat.geometry.type === 'Polygon') {
      const rings = feat.geometry.coordinates as number[][][];
      rings.forEach((ring) => drawRing(maskCtx, ring, w, h));
    } else if (feat.geometry.type === 'MultiPolygon') {
      const polys = feat.geometry.coordinates as number[][][][];
      polys.forEach((poly) => poly.forEach((ring) => drawRing(maskCtx, ring, w, h)));
    }
    maskCtx.fill('evenodd');
  });

  // Cut out iconic real-world inland lakes (Great Lakes, Lake Victoria, Lake Baikal)
  maskCtx.fillStyle = '#000000';
  maskCtx.beginPath();
  MAJOR_INLAND_LAKES.forEach((lake) => drawRing(maskCtx, lake, w, h));
  maskCtx.fill();

  // 2. Coastal shelf & shoreline glow mask
  const shelfCanvas = document.createElement('canvas');
  shelfCanvas.width = DATA_TEX_WIDTH;
  shelfCanvas.height = DATA_TEX_HEIGHT;
  const shelfCtx = shelfCanvas.getContext('2d', { willReadFrequently: true })!;
  shelfCtx.filter = 'blur(9px)';
  shelfCtx.drawImage(maskCanvas, 0, 0, DATA_TEX_WIDTH, DATA_TEX_HEIGHT);
  shelfCtx.filter = 'none';

  const maskPixels = maskCtx.getImageData(0, 0, w, h).data;
  const shelfPixels = shelfCtx.getImageData(0, 0, DATA_TEX_WIDTH, DATA_TEX_HEIGHT).data;
  const biomeGrid = new Uint8Array(w * h);

  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = w;
  albedoCanvas.height = h;
  const albedoCtx = albedoCanvas.getContext('2d')!;
  const albedoImg = albedoCtx.createImageData(w, h);
  const albedoData = albedoImg.data;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = DATA_TEX_WIDTH;
  bumpCanvas.height = DATA_TEX_HEIGHT;
  const bumpCtx = bumpCanvas.getContext('2d')!;
  const bumpImg = bumpCtx.createImageData(DATA_TEX_WIDTH, DATA_TEX_HEIGHT);

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = DATA_TEX_WIDTH;
  roughCanvas.height = DATA_TEX_HEIGHT;
  const roughCtx = roughCanvas.getContext('2d')!;
  const roughImg = roughCtx.createImageData(DATA_TEX_WIDTH, DATA_TEX_HEIGHT);

  for (let y = 0; y < h; y++) {
    const lat = 90 - ((y + 0.5) / h) * 180;
    const absLat = Math.abs(lat);
    const dy = y >> 1;

    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const p4 = idx * 4;
      const lon = ((x + 0.5) / w) * 360 - 180;
      const dx = x >> 1;
      const shelfProximity = shelfPixels[(dy * DATA_TEX_WIDTH + dx) * 4] / 255;

      const isLand = maskPixels[p4] >= 128;
      const nx = (lon + 180) * 0.055;
      const ny = (lat + 90) * 0.055;

      // Domain-warped coordinates so all desert & snow edges look organic and natural
      const warpLon = lon + (fbm(nx * 1.4 + 2.1, ny * 1.4 + 8.3, 3) - 0.5) * 11.0;
      const warpLat = lat + (fbm(nx * 1.4 + 14.7, ny * 1.4 + 3.9, 3) - 0.5) * 6.5;

      const macro = fbm(nx, ny, 4);
      const detail = fbm(nx * 4.0 + 11.3, ny * 4.0 + 7.1, 4);
      const mountain = ridgedFbm(nx * 3.4 + 3.7, ny * 3.4 + 19.4, 4);

      let biome: BiomeColor;
      let r = 0;
      let g = 0;
      let b = 0;
      let bumpVal = 25;
      let roughVal = 64;

      if (!isLand) {
        // Sea ice with broken floe-like organic ice edge
        const floeNoise = (macro - 0.5) * 7.5 + (mountain - 0.5) * 4.5;
        const arcticIceEdge = 77.5 + floeNoise;
        const antarcticPackEdge = -69.5 + floeNoise * 0.7;
        const isSeaIce = lat > arcticIceEdge || lat < antarcticPackEdge;

        if (isSeaIce) {
          biome = 'white';
          // Cartoon-realism glacial ice: bright snow white with crisp sky-blue ice-floe cracks
          const crack = Math.pow(mountain, 2.2);
          r = Math.round(lerp(248, 198, crack * 0.48));
          g = Math.round(lerp(252, 232, crack * 0.42));
          b = Math.round(lerp(255, 252, crack * 0.15));
          bumpVal = 140 + (1 - crack) * 28;
          roughVal = 238;
        } else {
          biome = 'blue';
          // Stylized storybook ocean: luminous turquoise coastal shallows + rich vibrant cobalt deep sea
          const shelf = Math.pow(Math.min(1, shelfProximity * 2.0), 1.25);
          const waveRipple = 0.92 + detail * 0.16 + (macro - 0.5) * 0.1;

          const deepR = 20 * waveRipple;
          const deepG = 94 * waveRipple;
          const deepB = 198 * waveRipple;

          const shallowR = 46 * (0.94 + detail * 0.1);
          const shallowG = 178 * (0.95 + detail * 0.08);
          const shallowB = 242 * (0.96 + detail * 0.06);

          r = Math.round(lerp(deepR, shallowR, shelf));
          g = Math.round(lerp(deepG, shallowG, shelf));
          b = Math.round(lerp(deepB, shallowB, shelf));
          bumpVal = 24;
          roughVal = 242;
        }
      } else {
        const inAntarctica = lat < -60;
        const inGreenland = lon >= -74 && lon <= -11 && lat >= 59;

        // Organic alpine snow ridges along real mountain arcs (Himalayas, Andes, Rockies, Alps)
        const alpineRatio = spineField(warpLon, warpLat, ALPINE_SNOW_SPINES);
        const alpineRidgeCutoff = 0.75 + mountain * 0.52;
        const isAlpineSnow = alpineRatio < alpineRidgeCutoff;

        // Polar ice sheets with rocky/fjord coastline variation in Greenland & solid high-Arctic snow
        const polarSnow =
          inAntarctica ||
          (inGreenland && lat > 61.5 + (macro - 0.5) * 4.5 && shelfProximity > 0.38) ||
          lat > 72.5 + (macro - 0.5) * 3.5;

        // Multi-lobe warped desert spines
        const desertRatio = spineField(warpLon, warpLat, DESERT_SPINES);
        const desertDist = desertRatio + (detail - 0.5) * 0.22;

        const interiorElev = Math.min(1, shelfProximity * 1.4);
        const terrainHeight = 0.35 * interiorElev + 0.65 * mountain;

        if (polarSnow || isAlpineSnow) {
          biome = 'white';
          // Cartoon-realism sculpted snow peaks & icy blue valley facets
          const peakHighlight = Math.min(1, Math.max(0, 0.35 + terrainHeight * 0.75));
          const valleyTint = 1 - peakHighlight;
          r = Math.round(lerp(252, 206, valleyTint * 0.65));
          g = Math.round(lerp(254, 232, valleyTint * 0.55));
          b = Math.round(lerp(255, 252, valleyTint * 0.2));
          bumpVal = 160 + terrainHeight * 55;
          roughVal = 240;
        } else if (desertDist < 1.0) {
          biome = 'yellow';
          // Stylized sweeping golden sand dunes & warm sunlit ochre mesas
          const duneWave =
            0.5 +
            0.5 *
              Math.sin(
                (lon + lat * 0.45) * 0.85 +
                  fbm(nx * 2.5, ny * 2.5, 3) * 6.5,
              );
          const duneBlend = 0.55 * duneWave + 0.45 * terrainHeight;
          // Sunlit warm butter-gold dune crests (#FCE072) to rich terracotta-gold troughs (#D9922B)
          r = Math.round(lerp(218, 250, duneBlend));
          g = Math.round(lerp(150, 212, duneBlend));
          b = Math.round(lerp(42, 86, duneBlend));

          // Soft sandy-green transition right at the very fringe of desert
          const fringe = Math.max(0, Math.min(1, (1.0 - desertDist) / 0.16));
          r = Math.round(lerp(168, r, fringe));
          g = Math.round(lerp(166, g, fringe));
          b = Math.round(lerp(66, b, fringe));

          bumpVal = 115 + duneBlend * 75;
          roughVal = 245;
        } else {
          biome = 'green';
          // Lush storybook emerald rainforest & sunlit rolling hills
          const tropical = Math.max(0, 1 - absLat / 38);
          const hillShade = 0.86 + terrainHeight * 0.28 + (detail - 0.5) * 0.14;
          const forestR = lerp(66, 30, tropical) * hillShade;
          const forestG = lerp(168, 146, tropical) * hillShade;
          const forestB = lerp(68, 62, tropical) * hillShade;

          // Subtle warm coastal shoreline rim & dry savanna transition near desert border
          const savannaEdge = Math.max(0, Math.min(1, (1.28 - desertDist) / 0.28));
          r = Math.round(lerp(forestR, 142, savannaEdge * 0.45));
          g = Math.round(lerp(forestG, 168, savannaEdge * 0.35));
          b = Math.round(lerp(forestB, 66, savannaEdge * 0.3));

          bumpVal = 110 + terrainHeight * 85;
          roughVal = 242;
        }

        // Crisp subtle warm sandy shoreline highlight right at land-ocean edge (cartoon polish!)
        if (shelfProximity < 0.56 && biome === 'green') {
          const shore = Math.max(0, 1 - Math.abs(shelfProximity - 0.5) / 0.08);
          r = Math.round(lerp(r, 118, shore * 0.35));
          g = Math.round(lerp(g, 198, shore * 0.35));
          b = Math.round(lerp(b, 102, shore * 0.35));
        }
      }

      biomeGrid[idx] = BIOME_IDS[biome];

      albedoData[p4] = Math.min(255, Math.max(0, r));
      albedoData[p4 + 1] = Math.min(255, Math.max(0, g));
      albedoData[p4 + 2] = Math.min(255, Math.max(0, b));
      albedoData[p4 + 3] = 255;

      if ((x & 1) === 0 && (y & 1) === 0) {
        const dIdx = (dy * DATA_TEX_WIDTH + dx) * 4;
        const clampedBump = Math.min(255, Math.max(0, Math.round(bumpVal)));
        bumpImg.data[dIdx] = clampedBump;
        bumpImg.data[dIdx + 1] = clampedBump;
        bumpImg.data[dIdx + 2] = clampedBump;
        bumpImg.data[dIdx + 3] = 255;

        roughImg.data[dIdx] = roughVal;
        roughImg.data[dIdx + 1] = roughVal;
        roughImg.data[dIdx + 2] = roughVal;
        roughImg.data[dIdx + 3] = 255;
      }
    }
  }

  albedoCtx.putImageData(albedoImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  const cloudsCanvas = buildCloudCanvas(w, h);

  const sampleAtUV = (u: number, v: number): SpinSample => {
    const wrappedU = ((u % 1) + 1) % 1;
    const clampedV = Math.min(0.99999, Math.max(0, v));

    const px = Math.min(w - 1, Math.max(0, Math.floor(wrappedU * w)));
    const py = Math.min(h - 1, Math.max(0, Math.floor((1 - clampedV) * h)));
    const gridIdx = py * w + px;

    const biome = ID_TO_BIOME[biomeGrid[gridIdx]] ?? 'blue';
    return { color: biome };
  };

  cachedAssets = {
    albedoCanvas,
    bumpCanvas,
    roughnessCanvas: roughCanvas,
    cloudsCanvas,
    sampleAtUV,
  };

  return cachedAssets;
}
