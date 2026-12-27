// Formations that are pure geometry: noise, the ZARC mark as a building, dust, and the agent core.
// Every formation returns { pos: Float32Array(count * 4) } = x, y, z, brightness.
const Z0 = -10, TAU = Math.PI * 2, R = Math.random;

export function noiseForm(count, rank) {
  const pos = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const r = 3 + Math.pow(R(), 0.5) * 13, a = R() * TAU, y = 1 - 2 * (rank[i] + R()) / count, s = Math.sqrt(1 - y * y);
    pos.set([Math.cos(a) * s * r * 1.5, y * r * 0.8, Z0 + Math.sin(a) * s * r, 0.12 + R() * 0.3], i * 4);
  }
  return { pos };
}

// The ZARC mark, exactly as drawn in the brand kit (viewBox 0 0 100 100), read as a plan and
// raised five storeys. Outline, then the parallelogram that is cut out of it.
const MARK = [
  [[14,22],[56,22],[50.6,29.2],[59.6,29.2],[65,22],[77,22],[87.5,8],[96.5,8],[86,22],[86,29.2],[80.6,29.2],[49.4,70.8],[86,70.8],[86,78],[44,78],[33.5,92],[24.5,92],[35,78],[23,78],[28.4,70.8],[19.4,70.8],[14,78],[14,70.8],[19.4,70.8],[50.6,29.2],[14,29.2]],
  [[40.4,70.8],[71.6,29.2],[59.6,29.2],[28.4,70.8]]
];
const inside = (x, y) => { let c = false; for (const p of MARK) for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
export const MARK_SCALE = 0.078, MARK_STOREYS = 5;

export function markForm(count, rank) {
  const S = MARK_SCALE, H = 3.6 * MARK_STOREYS, segs = []; let total = 0;
  for (const p of MARK) for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push([a, b, l]); total += l; }
  const X = new Float32Array(count), Y = new Float32Array(count), H1 = new Float32Array(count), B = new Float32Array(count), K = new Float32Array(count);
  const edge = () => { let t = R() * total; for (const s of segs) { if (t < s[2]) { const k = t / s[2]; return [s[0][0] + (s[1][0] - s[0][0]) * k, s[0][1] + (s[1][1] - s[0][1]) * k]; } t -= s[2]; } return MARK[0][0]; };
  for (let i = 0; i < count; i++) {
    const r = R(); let x, y, h, b;
    if (r < 0.46) { [x, y] = edge(); const f = (R() * (MARK_STOREYS + 1)) | 0; h = f * 3.6; b = f === 0 || f === MARK_STOREYS ? 0.95 : 0.55; }        // floor lines
    else if (r < 0.60) { const s = segs[(R() * segs.length) | 0]; [x, y] = s[0]; h = R() * H; b = 0.8; }                                         // corners
    else if (r < 0.80) { [x, y] = edge(); h = R() * H; b = 0.2; }                                                                              // walls
    else { do { x = 14 + R() * 82; y = 8 + R() * 84; } while (!inside(x, y)); h = R() < 0.75 ? H : 0; b = 0.24; }                                // roof and ground
    X[i] = x; Y[i] = y; H1[i] = h; B[i] = b; K[i] = y + h * 0.2;
  }
  const order = new Uint32Array(count).map((_, i) => i).sort((p, q) => K[p] - K[q]), pos = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) { const p = order[rank[i]], o = i * 4; pos[o] = (X[p] - 52) * S; pos[o + 1] = (H1[p] - H / 2) * S; pos[o + 2] = Z0 + (Y[p] - 50) * S; pos[o + 3] = B[p]; }
  return { pos };
}

// A quiet field the camera travels through behind the work and the films.
export const TUNNEL = 60;
export function dustForm(count) {
  const pos = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const lane = R(); let x, y; const z = -R() * TUNNEL;
    if (lane < 0.42) { x = (Math.round((R() - 0.5) * 26) + 0) * 1.5; y = (lane < 0.21 ? -1 : 1) * 5.2; }                    // floor and ceiling datum lines
    else { const a = R() * TAU, r = 3.4 + Math.pow(R(), 0.6) * 12; x = Math.cos(a) * r * 1.6; y = Math.sin(a) * r * 0.8; }
    pos.set([x, y, z, lane < 0.42 ? 0.2 : 0.1 + R() * 0.5], i * 4);
  }
  return { pos };
}

// The bridge: a woven core (the agent), a ring, and six application nodes joined to it.
export const NODES = 6, RING = 3.1;
export const nodeAt = (i) => { const a = Math.PI / 2 - i * TAU / NODES; return [Math.cos(a) * RING, Math.sin(a) * RING, Z0]; };
export function coreForm(count) {
  const pos = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const r = R(); let x, y, z, b;
    if (r < 0.34) { // core: great circles bent into a knot
      const n = (R() * 26) | 0, t = R() * TAU, tilt = n / 26 * Math.PI, w = 0.86 + 0.16 * Math.sin(t * 3 + n * 0.7);
      const cx = Math.cos(t) * w, cy = Math.sin(t) * w; x = cx * Math.cos(tilt); y = cy; z = Z0 + cx * Math.sin(tilt); b = 0.34;
    } else if (r < 0.60) { // two woven outer rings
      const k = R() < 0.5 ? 0 : 1, t = R() * TAU, s = (R() - 0.5), q = RING + Math.sin(t * 3 + k * Math.PI) * 0.34 * (1 + s * 0.9); x = Math.cos(t) * q; y = Math.sin(t) * q; z = Z0 + Math.cos(t * 3 + k * Math.PI) * 0.42 + s * 0.12; b = 0.2;
    } else if (r < 0.70) { const t = R() * TAU; x = Math.cos(t) * RING * 0.66; y = Math.sin(t) * RING * 0.66; z = Z0; b = Math.sin(t * 60) > 0 ? 0.5 : 0; } // dashed datum ring
    else if (r < 0.84) { const n = nodeAt((R() * NODES) | 0), k = 0.3 + R() * 0.62; x = n[0] * k; y = n[1] * k; z = Z0; b = 0.55; }                          // links
    else if (r < 0.95) { const n = nodeAt((R() * NODES) | 0), t = R() * TAU, q = R() < 0.7 ? 0.36 : 0.24; x = n[0] + Math.cos(t) * q; y = n[1] + Math.sin(t) * q; z = Z0; b = 0.7; } // nodes
    else { x = (R() - 0.5) * 30; y = (R() - 0.5) * 16; z = Z0 - R() * 14; b = 0.12 + R() * 0.2; }
    pos.set([x, y, z, b], i * 4);
  }
  return { pos };
}

export const FORMS = { noise: noiseForm, mark: markForm, dust: dustForm, core: coreForm };
