// The Bay towers as geometry, traced from the render itself (media/work/bay-towers/01), so the
// line model, the relief and the finished image stand in exactly the same place.
//
// Everything is in pixels of an 886 x 1100 reference. A surface lies between a left and a right
// edge, each a list of x, y from top to bottom, and has a depth: z(u, y), u from 0 (left) to 1.
export const REF = { w: 886, h: 1100, horizon: 395, tanV: 0.4, k: 4750 }; // depth of the ground = k / (y - horizon)
const { PI, sin, abs, min, max } = Math;

// An edge as a function of height, clamped at both ends.
const edge = (...p) => (y) => { const n = p.length; if (y <= p[1]) return p[0]; for (let i = 2; i < n; i += 2) if (y <= p[i + 1]) { const t = (y - p[i - 1]) / (p[i + 1] - p[i - 1] || 1); return p[i - 2] + (p[i] - p[i - 2]) * t; } return p[n - 2]; };

const A_OUT = [349.4,513, 344,525, 345,587, 348,660, 352,734, 355,805, 366,852];
const A_GLASS_L = [454.4,133.5, 343.5,305.6, 345.9,346, 349.4,399, 353,440, 358,499, 361,537];
const A_GLASS_R = [454.4,133.5, 455.5,240, 455.9,337, 446,381, 434.7,440, 395,500, 367,543];
const A_SEAM = [455.9,337, 446,381, 434.7,440, 395,500, 367,543, 371.5,581, 376,628, 380,669, 389,710.6, 399.4,754.7, 417,798.8, 437.6,831, 458,851.8];
const B_L = [501.5,60, 493.5,78, 490.6,137, 486,184, 480,231, 476,269.4, 468.5,316.5, 459.7,360.6, 453.8,381, 443.5,419, 430,463.5, 417,490, 399.4,516.5, 381.8,544.4, 396.5,604.7, 417,698.8, 437.6,763.5, 458,813.5, 480,869];
const B_R = [505.6,57.6, 503,98.8, 500,157.6, 498.5,216.5, 495,281, 491.5,343, 489,393, 483.2,440, 481,499, 478.8,557.6, 475.9,616.5, 473,663.5, 462,677, 439,685.6, 443.5,722, 455,772, 473,819.4, 496.5,871];
const C_L = [525,318.8, 521.5,393, 515.6,463.5, 508,528, 501,581, 495,622, 484.7,654.7, 467,675, 439,684.7];
const C_FOLD = [624.4,313.5, 618.5,340, 603.8,387, 595,449, 578.8,501.8, 564,557.6, 546.5,607.6, 525.9,651.8, 502,684, 486,693.5];
const C_FRONT = [618.5,340, 603.8,387, 595,449, 578.8,501.8, 564,557.6, 546.5,607.6, 525.9,651.8, 502,684, 473,694.4, 484.7,751.8, 502.4,790, 525.9,831, 543.5,851.8, 559.7,870];
const C_R = [620.9,307, 624.4,313.5, 618.5,363.5, 614,407.6, 609.7,466.5, 606.8,498.8, 600.9,572, 595,622, 586,698.8, 580,751.8, 575.9,798.8, 574.4,851.8, 566,870];
const C_GLASS_L = [439,685.6, 443.5,722, 455,772, 473,819.4, 496.5,871], C_GLASS_R = [473,694.4, 484.7,751.8, 502.4,790, 525.9,831, 543.5,851.8, 559.7,871];

const S = (id, l, r, top, base, z, floors, bays) => ({ id, l: edge(...l), r: edge(...r), top, base, z, floors, bays });
export const SURFACES = [ // far to near
  S('a-side', A_SEAM, B_L, 352, 866, (u) => 10.85 - u * 0.12, 13, 3),
  S('a-glass', A_GLASS_L, A_GLASS_R, 136, 541, (u) => 10.5 + u * 0.3, 13, 9),
  S('a-body', A_OUT, A_SEAM, 527, 860, (u) => 10.45 - 0.22 * sin(PI * min(1, u * 0.9 + 0.1)), 13, 5),
  S('b', B_L, B_R, 62, 869, (u) => 10.4 - 0.34 * sin(PI * u), 13, 7),
  S('c-inner', C_L, C_FOLD, 319, 692, (u) => 10.35 - u * 0.2, 13, 8),
  S('c-front', C_FRONT, C_R, 318, 870, (u) => 10.12 - 0.36 * sin(PI * (0.12 + u * 0.8)), 13, 8),
  S('c-glass', C_GLASS_L, C_GLASS_R, 690, 870, (u) => 10.05 - u * 0.08, 13, 4)
];
const inside = (s, x, y) => y >= s.top && y <= s.base && x >= s.l(y) - 0.5 && x <= s.r(y) + 0.5;

// The low shell on the left: a fan of ribs between its top and bottom edges.
const SHELL_TOP = [65.6,801, 86,775, 166.7,765.6, 233,758, 300,755.6, 322,760, 339,777.8, 355.6,808, 373,862], SHELL_LOW = [65.6,801, 122,825, 183,855.6, 216.7,875.6, 280,876.5, 333,876.7, 373,862];
const PLINTH = [0,896, 22,883, 83,869, 140,860, 190,868, 372,858, 458,848, 560,868, 581,836, 606,829, 689,872, 717,889, 683,914, 628,930.5, 533,947, 408,962, 375,949, 322,947, 289,950, 272,943, 119.4,938.9, 119.4,921, 0,918];
export const OUTLINES = { shell: [...SHELL_TOP, ...pairs(SHELL_LOW).slice(1, -1).reverse().flat()], plinth: PLINTH };
export function pairs(p) { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; }
export const ground = (y) => REF.k / max(20, y - REF.horizon);
const shellZ = (x, y) => 10.1 - 0.5 * sin(PI * min(1, max(0, (x - 60) / 315))) - max(0, y - 800) * 0.004;

export function inPoly(p, x, y) { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; }

// Depth of the relief at a pixel, or 0 where there is no building.
export function depthAt(x, y) {
  for (let i = SURFACES.length - 1; i >= 0; i--) { const s = SURFACES[i]; if (inside(s, x, y)) { const a = s.l(y), b = s.r(y); return s.z((x - a) / (b - a || 1), y); } }
  if (inPoly(OUTLINES.shell, x, y)) return shellZ(x, y);
  if (inPoly(PLINTH, x, y)) return ground(y);
  return 0;
}

// Pixel and depth to the scene. The render has upright verticals, so the camera looks level and
// the horizon sits above the middle of the image (see `lift` in stage.js).
export const toScene = (x, y, z) => [(x / REF.w - 0.5) * 2 * REF.tanV * (REF.w / REF.h) * z, (REF.horizon - y) / REF.h * 2 * REF.tanV * z, -z];
const GROUND_Y = -REF.k / REF.h * 2 * REF.tanV;

// The line model: segments of [x0, y0, z0, x1, y1, z1, birth, brightness]. Birth runs from 0 to 1 as
// the building goes up: the site, the plinth, then floor by floor, the ribs following the floors.
export function towerLines() {
  const out = [], add = (a, b, birth, light) => out.push(...a, ...b, birth, light);
  const at = (x, y, z) => toScene(x, y, z), rise = (y) => 0.2 + 0.78 * Math.pow((870 - y) / 813, 0.86); // when a height is reached
  for (const s of SURFACES) {
    const pt = (u, y) => { const a = s.l(y), b = s.r(y); return at(a + (b - a) * u, y, s.z(u, y)); };
    for (let y = s.base; y > s.top; y -= s.floors) for (let i = 0; i < 6; i++) add(pt(i / 6, y), pt((i + 1) / 6, y), rise(y) + i * 0.0025, 0.5); // floors
    for (let k = 0; k <= s.bays; k++) { const u = k / s.bays, lead = k === 0 || k === s.bays; for (let y = s.base; y > s.top; y -= s.floors) { const y2 = max(s.top, y - s.floors); add(pt(u, y), pt(u, y2), rise(y) + 0.012, lead ? 1 : 0.34); } } // edges and ribs
  }
  const top = pairs(SHELL_TOP), low = pairs(SHELL_LOW), along = (p, t) => { const f = t * (p.length - 1), i = min(p.length - 2, f | 0), q = f - i; return [p[i][0] + (p[i + 1][0] - p[i][0]) * q, p[i][1] + (p[i + 1][1] - p[i][1]) * q]; };
  for (let i = 0; i <= 34; i++) { const a = along(low, i / 34), b = along(top, i / 34), n = 4; for (let k = 0; k < n; k++) { const f = (t) => { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; return at(x, y, shellZ(x, y)); }; add(f(k / n), f((k + 1) / n), 0.2 + i * 0.004 + k * 0.01, 0.42); } }
  for (const p of [top, low]) for (let i = 0; i + 1 < p.length; i++) add(at(...p[i], shellZ(...p[i])), at(...p[i + 1], shellZ(...p[i + 1])), 0.18 + i * 0.012, 1);
  const pl = pairs(PLINTH); for (let i = 0; i < pl.length; i++) { const a = pl[i], b = pl[(i + 1) % pl.length]; if (a[0] === 0 && b[0] === 0) continue; add(at(...a, ground(a[1])), at(...b, ground(b[1])), 0.06 + i * 0.004, 0.95); }
  return new Float32Array(out);
}

// The site around it: a grid on the water and plain blocks for the neighbours.
export function siteLines() {
  const out = [], add = (a, b, birth, light) => out.push(...a, ...b, birth, light), Y = GROUND_Y; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let x = -26; x <= 26; x += 1.3) for (let z = 4; z < 40; z += 4) add([x, Y, -z], [x, Y, -z - 4], 0.02 + abs(x) * 0.004 + z * 0.002, 0.13);
  for (let z = 4; z <= 40; z += 1.3) for (let x = -26; x < 26; x += 6.5) add([x, Y, -z], [x + 6.5, Y, -z], 0.02 + z * 0.004 + abs(x) * 0.002, 0.13);
  for (let i = 0; i < 74; i++) {
    const z = 15.5 + rnd() * 20, x = (rnd() - 0.5) * 40, w = 0.45 + rnd() * 0.7, d = 0.45 + rnd() * 0.7, h = (0.7 + rnd() * rnd() * 3.6), b = 0.1 + rnd() * 0.35, y1 = Y + h, l = 0.3;
    const c = [[x - w, -z], [x + w, -z], [x + w, -z - d * 2], [x - w, -z - d * 2]];
    for (let k = 0; k < 4; k++) { const [ax, az] = c[k], [bx, bz] = c[(k + 1) % 4]; add([ax, Y, az], [ax, y1, az], b, l); add([ax, y1, az], [bx, y1, bz], b + 0.06, l); for (let f = 1; f < h / 0.42; f++) if (k < 2) add([ax, Y + f * 0.42, az], [bx, Y + f * 0.42, bz], b + f * 0.006, l * 0.4); }
  }
  return new Float32Array(out);
}
