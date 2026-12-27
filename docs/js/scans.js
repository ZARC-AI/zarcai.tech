// Pictures with depth: turns a render into a 3D relief and a cloud of points. Runs in a worker.
//
// Each picture has a "recipe": layers placed by hand over the image, in pixels of a 1280-wide
// reference, listed far to near, each with a depth rule. Ground and water follow true
// one-point perspective: depth = k / (y - horizon). The recipe reaches beyond the image on
// every side, so the points make a landscape larger than the picture they come from.
// The towers bring their own depth instead (towers.js).
//
// Units: the subject of every picture stands about 10 units from the camera.
import { REF, depthAt as towerDepth } from './towers.js';

export const REF_W = 1280, PIVOT = 10;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const ramp = (v, a, b) => clamp((v - a) / (b - a), 0, 1);

export const RECIPES = {
  // Lake pavilion: a low camera over water, a valley behind.
  lake: {
    aspect: 5504 / 3072, tanV: 0.37, focus: [0.0, 0.02], horizon: 372, k: 730, maxZ: 46, gain: 6,
    bounds: [-480, -230, 1760, 950], contour: [0.5, 0.11],
    layers: [
      { depth: () => 80, w: 0.012, edge: 0.6, line: 0, b: 0.5 },
      { poly: [560,216,610,214,660,212,700,212,760,200,820,182,870,160,915,155,940,152,940,330,560,330], depth: () => 58, w: 0.3, edge: 0.3, line: 1, b: 1 },
      { poly: [318,104,352,108,400,135,440,150,500,165,560,190,600,215,640,245,700,284,760,262,760,340,318,340], depth: (x, y) => 40 + (340 - y) * 0.02, w: 0.32, edge: 0.3, line: 1.2, b: 1 },
      { poly: [-480,-340,-300,-220,-120,-110,0,-60,118,-10,160,25,205,58,250,75,300,108,350,135,400,165,440,190,480,215,520,262,565,268,565,430,-480,430], depth: (x, y) => 14 + clamp((x) / 560, -0.45, 1) * 15 + (430 - y) * 0.032, w: 0.42, edge: 0.1, line: 1.5, b: 1.1 },
      { poly: [1760,-330,1560,-190,1400,-100,1262,0,1200,45,1150,75,1100,95,1050,110,1000,140,950,165,900,190,850,215,800,245,760,275,735,290,735,430,1760,430], depth: (x, y) => 13 + clamp((1280 - x) / 545, -0.45, 1) * 15 + (430 - y) * 0.03, w: 0.42, edge: 0.1, line: 1.5, b: 1.1 },
      { plane: 1, poly: [-480,404,1760,404,1760,950,-480,950], w: 0.17, edge: 0.16, line: 1.7, b: 0.95 },
      { poly: [176,376,308,368,310,362,470,366,472,414,308,418,176,410], depth: () => 10.4, w: 0.8, edge: 1.5, line: 0, b: 0.8 },
      { poly: [800,374,912,373,912,403,800,403], depth: () => 11, w: 0.6, edge: 1.4, line: 0, b: 0.8 },
      { poly: [447,414,470,370,508,346,540,300,556,268,570,266,580,300,540,372,500,412], depth: () => 10.9, w: 1.1, edge: 1.6, line: 0, b: 0.8 },
      { poly: [664,232,672,234,700,268,740,300,772,320,800,374,802,412,770,402,720,350,690,300], depth: (x) => 10.6 + ramp(x, 664, 800) * 0.7, w: 1.5, edge: 1.6, line: 0, b: 0.85 },
      { poly: [447,416,500,376,540,330,562,285,575,252,636,244,638,262,628,320,606,375,592,419], depth: (x, y) => 9.35 + (416 - y) * 0.0075 + Math.abs(x - 560) * 0.0012, w: 1.7, edge: 2, line: 0, b: 0.9 },
      { poly: [592,419,606,375,628,320,640,268,664,266,680,300,700,360,718,410,690,417], depth: (x, y) => 9.1 + (416 - y) * 0.008, w: 1.7, edge: 2, line: 0, b: 0.9 },
      { poly: [636,458,640,424,700,408,800,406,900,400,1000,400,1080,420,1092,440,960,456,760,461], depth: () => 8.9, w: 0.42, edge: 0.8, line: 0, b: 0.6 },
      { poly: [286,424,592,430,592,466,560,468,286,440], depth: () => 8.6, w: 0.7, edge: 1.2, line: 0, b: 0.75 },
      { poly: [1034,436,1232,440,1232,460,1034,452], depth: () => 8.7, w: 0.7, edge: 1.2, line: 0, b: 0.75 }
    ]
  },
  // Bay towers: an upright image. The camera looks level, so its horizon sits above the middle.
  bay: { aspect: REF.w / REF.h, tanV: REF.tanV, lift: REF.horizon / REF.h, focus: [0, 0], refW: REF.w, gain: 5, bounds: [0, 0, REF.w, REF.h], contour: [1, 0], at: towerDepth, back: 13 }
};

// Scanline fill of a polygon into a label map.
function fill(poly, id, map, w, h, ox, oy, s) {
  const n = poly.length / 2, xs = [];
  for (let j = 0; j < h; j++) {
    const y = (j + 0.5) / s + oy; xs.length = 0;
    for (let a = 0, b = n - 1; a < n; b = a++) {
      const y1 = poly[a * 2 + 1], y2 = poly[b * 2 + 1]; if ((y1 > y) === (y2 > y)) continue;
      xs.push(poly[a * 2] + (y - y1) / (y2 - y1) * (poly[b * 2] - poly[a * 2]));
    }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const from = Math.max(0, Math.ceil((xs[i] - ox) * s - 0.5)), to = Math.min(w - 1, Math.floor((xs[i + 1] - ox) * s - 0.5));
      if (to >= from) map.fill(id, j * w + from, j * w + to + 1);
    }
  }
}

function luminance(img, w, h) {
  const c = new OffscreenCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, l = new Float32Array(w * h);
  for (let i = 0, k = 0; i < l.length; i++, k += 4) l[i] = (d[k] * 0.299 + d[k + 1] * 0.587 + d[k + 2] * 0.114) / 255;
  return l;
}

// One picture: a depth map (for its mesh) and `count` points over the full bounds.
// `rank` is a permutation shared by every formation, so the top of one flows to the top of the next.
export function buildScan(name, img, count, rank) {
  const R = RECIPES[name], refW = R.refW || REF_W, refH = refW / R.aspect, [x0, y0, x1, y1] = R.bounds, s = R.at ? 0.8 : 0.6, lift = R.lift ?? 0.5;
  const w = Math.round((x1 - x0) * s), h = Math.round((y1 - y0) * s), n = w * h, NONE = { w: 0, edge: 0, line: 0, b: 0 }, BUILT = { w: 1, edge: 2, line: 0, b: 0.9 };
  const map = new Uint8Array(n); if (R.layers) R.layers.forEach((L, i) => { if (L.poly) fill(L.poly, i, map, w, h, x0, y0, s); });
  const iw = Math.round(refW * s), ih = Math.round(refH * s), lum = luminance(img, iw, ih), ix = Math.round(-x0 * s), iy = Math.round(-y0 * s);
  const depthAt = (L, x, y) => (L.plane ? Math.min(R.maxZ, R.k / Math.max(1e-3, y - R.horizon)) : L.depth(x, y));
  const cdf = new Float32Array(n), bright = new Float32Array(n), zed = new Float32Array(n), [step, width] = R.contour; let sum = 0;
  for (let j = 0, i = 0; j < h; j++) {
    const y = (j + 0.5) / s + y0, pj = j - iy;
    for (let k = 0; k < w; k++, i++) {
      const x = (k + 0.5) / s + x0, built = R.at ? R.at(x, y) : 0, L = R.at ? (built ? BUILT : NONE) : R.layers[map[i]], z = R.at ? built || R.back : depthAt(L, x, y), pk = k - ix; zed[i] = z;
      const inImg = pj >= 0 && pk >= 0 && pj < ih - 1 && pk < iw - 1;
      let e = 0;
      if (inImg && L.edge) {
        const q = pj * iw + pk, a = lum[q], r = lum[q + 1], d = lum[q + iw];
        e = Math.min(1, (Math.abs(a - r) + Math.abs(a - d)) * R.gain);
        e *= e * 0.4 + 0.6;
      }
      let c = 0;
      if (L.line) { // height contours on land; rows of equal spacing on water and ground
        const v = L.plane ? Math.log(z) * 5.6 / step : ((0.5 - y / refH) * 2 * R.tanV * z + z * 0.12) / (step * 1.7), f = Math.abs(v - Math.round(v));
        if (f < width) c = 1 - f / width;
      }
      const out = inImg ? 1 : 0.62;
      sum += L.w * (0.035 + e * L.edge + c * L.line * 0.6) * out; cdf[i] = sum;
      bright[i] = clamp((0.16 + e * 0.8 + c * 0.5) * L.b, 0, 1);
    }
  }
  const pos = new Float32Array(count * 4), uv = new Float32Array(count * 2), cells = new Uint32Array(count);
  for (let r = 0, c = 0; r < count; r++) { const t = (r + Math.random()) / count * sum; while (c < n - 1 && cdf[c] < t) c++; cells[r] = c; }
  const T = 2 * R.tanV;
  for (let i = 0; i < count; i++) {
    const cell = cells[rank[i]], k = cell % w, j = (cell / w) | 0, u = ((k + Math.random()) / s + x0) / refW, v = ((j + Math.random()) / s + y0) / refH, z = zed[cell];
    pos[i * 4] = (u - 0.5) * T * R.aspect * z; pos[i * 4 + 1] = (lift - v) * T * z; pos[i * 4 + 2] = -z; pos[i * 4 + 3] = bright[cell];
    uv[i * 2] = u; uv[i * 2 + 1] = v;
  }
  // depth over the photo only, with a light blur so its mesh has no torn edges
  const dw = 320, dh = Math.round(dw / R.aspect), raw = new Float32Array(dw * dh), depth = new Float32Array(dw * dh);
  for (let j = 0, i = 0; j < dh; j++) for (let k = 0; k < dw; k++, i++) { const a = Math.min(h - 1, Math.round(((j + 0.5) / dh * refH - y0) * s)), b = Math.min(w - 1, Math.round(((k + 0.5) / dw * refW - x0) * s)); raw[i] = zed[a * w + b]; }
  for (let j = 0, i = 0; j < dh; j++) for (let k = 0; k < dw; k++, i++) { let t = 0, c = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const a = j + y, b = k + x; if (a >= 0 && b >= 0 && a < dh && b < dw) { t += raw[a * dw + b]; c++; } } depth[i] = t / c; }
  return { pos, uv, depth, dw, dh };
}

export function makeRank(count) {
  const r = new Uint32Array(count); for (let i = 0; i < count; i++) r[i] = i;
  for (let i = count - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0, t = r[i]; r[i] = r[j]; r[j] = t; }
  return r;
}
