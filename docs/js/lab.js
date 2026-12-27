// The generator: nine towers, each drawn from eight numbers. Pick one and the next nine are its
// children. The figures are computed from the shapes themselves.
import { $, el, clamp, lerp, smooth, still } from './util.js';

const TAU = Math.PI * 2, STOREY = 3.6, UNIT = 40; // metres per storey, metres per world unit
const GENES = { floors: [18, 58], radius: [13, 22], taper: [0.32, 1.12], twist: [-1.9, 1.9], belly: [-0.2, 0.4], round: [0, 1], lean: [-0.42, 0.42], stretch: [0.74, 1.36] };
const SEEDS = [ // the first nine, chosen by hand so that they start far apart
  [30, 20, 0.62, 0.5, 0.1, 0.1, 0, 1], [46, 16, 1.05, -0.9, -0.16, 0.9, 0, 1.1], [24, 21, 0.5, 0, 0.32, 1, 0.1, 1], [40, 17, 0.42, 1.5, 0.06, 0, 0, 1.2], [56, 17, 0.7, 1.2, 0.12, 0.35, 0, 1],
  [34, 18, 0.95, 0.2, 0.28, 0.7, -0.35, 1], [22, 22, 0.8, -1.2, -0.12, 0.2, 0, 0.8], [50, 15, 0.36, -0.4, 0.3, 1, 0.3, 1], [36, 19, 1.1, 1.8, -0.2, 0.1, 0, 1]
].map((v) => Object.fromEntries(Object.keys(GENES).map((k, i) => [k, v[i]])));
const gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 0.58;
const child = (g, wild) => { const c = {}; for (const [k, [a, b]] of Object.entries(GENES)) c[k] = clamp(g[k] + gauss() * (b - a) * wild, a, b); c.floors = Math.round(c.floors); return c; };
// Gross floor area: the section at each storey, added up. Same formula as the shader's.
export function area(g) {
  const e = lerp(8, 2, g.round), N = 88; let c = 0, s = 0; for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * TAU; c += Math.pow(Math.pow(Math.abs(Math.cos(a)), e) + Math.pow(Math.abs(Math.sin(a)), e), -2 / e) / 2 * TAU / N; }
  for (let f = 0; f < g.floors; f++) { const t = f / g.floors, r = g.radius * lerp(1, g.taper, t) * (1 + g.belly * Math.sin(Math.PI * t)); s += r * r * c; } return s;
}
export function ground() { // a site grid that fades into the dark
  const d = [], n = 14, s = 1.25, y = BASE; for (let i = -n; i <= n; i++) { const b = i % 2 ? 0.1 : 0.2; for (let k = -n; k < n; k++) d.push(i * s, y, -10 + k * s, i * s, y, -10 + (k + 1) * s, 0, b * fade(i, k, n), k * s, y, -10 + i * s, (k + 1) * s, y, -10 + i * s, 0, b * fade(i, k, n)); } return new Float32Array(d);
}
const fade = (i, k, n) => clamp(1.15 - Math.hypot(i, k + 0.5) / n, 0, 1), BASE = -2.15, GAP = 2.35;
const slot = (i) => [(i % 3 - 1) * GAP, BASE, -10 + (Math.floor(i / 3) - 1) * GAP], nice = new Intl.NumberFormat('en-GB');

export function initLab() {
  const section = $('#studio'), field = $('#field'), read = $('#read'), gen = $('#gen'), again = $('#again');
  let opts = [], generation = 1, hot = 4, view = false, idle = 0, spin = -0.5, vel = 0, drag = null, over = false, mx = 0, my = 0, clock = 0;
  const btns = SEEDS.map((_, i) => { const b = el('button', { type: 'button', class: 'opt' }, String(i + 1)); b.addEventListener('click', () => { pick(i); idle = 0; }); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) { hot = i; show(); } }); b.addEventListener('pointerenter', () => { hot = i; show(); }); return b; });
  field.append(...btns);
  const make = (g, i, wait) => ({ g, from: slot(i), at: slot(i), born: clock + wait, dies: 0, m2: area(g), turn: Math.random() * TAU });
  function seed() { generation = 1; hot = 4; opts = SEEDS.map((g, i) => make(g, i, 0.12 * Math.hypot(i % 3 - 1, Math.floor(i / 3) - 1) + 0.05 * i)); label(); }
  function pick(i) {
    if (clock < busy) return; busy = clock + 1.1; const p = opts[i], old = opts.map((o, k) => (k === i ? null : { ...o, dies: clock + 0.02 * k })).filter(Boolean), wild = Math.max(0.09, 0.24 - generation * 0.02); generation++;
    leaving = old; opts = opts.map((_, k) => { if (k === 4) return { ...p, from: p.at, moved: clock, at: slot(4) }; return make(child(p.g, wild), k, 0.42 + 0.06 * (k > 4 ? k - 1 : k)); }); hot = 4; label();
  }
  let busy = 0, leaving = [];
  function label() { gen.textContent = String(generation); btns.forEach((b, i) => { const o = opts[i]; b.setAttribute('aria-label', `Option ${i + 1}: ${o.g.floors} storeys, ${nice.format(Math.round(o.m2 / 100) * 100)} square metres. Grow the next nine from it`); }); show(); }
  function show() { const o = opts[hot]; if (!o) return; const set = (k, v) => { const n = $(`[data-r="${k}"]`, read); if (n.textContent !== v) n.textContent = v; }; set('n', `Option ${hot + 1}`); set('s', String(o.g.floors)); set('h', `${Math.round(o.g.floors * STOREY)} m`); set('a', `${nice.format(Math.round(o.m2 / 100) * 100)} m²`); btns.forEach((b, i) => b.classList.toggle('on', i === hot)); }
  again.addEventListener('click', () => { leaving = opts.map((o, k) => ({ ...o, dies: clock + 0.02 * k })); seed(); for (const o of opts) o.born += 0.4; });

  field.addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; over = e.pointerType === 'mouse'; idle = 0; if (drag) { const d = e.clientX - drag.x; if (Math.abs(d) > 5) drag.moved = true; if (drag.moved) { vel = (e.clientX - drag.last) * 0.006; spin += vel; } drag.last = e.clientX; } });
  field.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; drag = { x: e.clientX, last: e.clientX, moved: false }; mx = e.clientX; my = e.clientY; });
  addEventListener('pointerup', (e) => { if (!drag) return; const d = drag; drag = null; if (!d.moved && e.target.closest('#field')) { const i = nearest(e.clientX, e.clientY); if (i >= 0) pick(i); } }); addEventListener('pointercancel', () => { drag = null; }); field.addEventListener('pointerleave', () => { over = false; });
  let marks = [];
  function nearest(x, y) { let best = -1, bd = 1e9; marks.forEach((m, i) => { if (!m) return; const t = clamp(((x - m.x0) * (m.x1 - m.x0) + (y - m.y0) * (m.y1 - m.y0)) / (Math.hypot(m.x1 - m.x0, m.y1 - m.y0) ** 2 || 1), 0, 1), d = Math.hypot(x - lerp(m.x0, m.x1, t), y - lerp(m.y0, m.y1, t)) / m.w; if (d < 1.5 && d < bd) { bd = d; best = i; } }); return best; }

  // One frame. Returns what the stage should draw, or null while the section is off screen.
  function scene(stage, dt) {
    const f = field.getBoundingClientRect(); if (f.bottom < 4 || f.top > stage.h - 4) { view = false; return null; }
    const seen = clamp((stage.h - f.top) / (f.height * 0.55), 0, 1); if (!view && seen > 0.5) { view = true; if (!opts.length) seed(); } if (!opts.length) return { place: stage.open(), cam: { pitch: 0.36 }, gen: [], k: 0, clip: [f.top, f.bottom] };
    clock += Math.min(dt, 0.05); idle += dt; if (!drag) { spin += vel; vel *= Math.exp(-dt * 3); spin += dt * 0.055; }
    if (idle > 7 && !over && seen >= 1) { idle = 0; pick((Math.random() * 9) | 0); }
    const wide = stage.w > stage.h && stage.w > 900, size = wide ? Math.min(f.height, stage.w * 0.58) : Math.min(f.height, f.width * 1.3), cx = !wide ? 0.5 : stage.w < 1240 ? 0.755 : 0.69, px = f.left + f.width * cx, py = f.top + f.height * (wide ? 0.54 : 0.52), tanV = 0.5 * stage.h / size;
    const place = { tanV, asp: stage.w / stage.h, sx: px / stage.w * 2 - 1, sy: 0, py: 1 - py / stage.h * 2 }, cam = { yaw: spin, pitch: 0.36, dolly: 1.2, cy: -0.5 };
    const scan = (clock * 0.16) % 1.5 - 0.2, list = [], put = (o, i) => { const born = clock - o.born, k = o.moved ? smooth(clock, o.moved, o.moved + 0.9) : 1, at = o.from.map((v, n) => lerp(v, o.at[n], k)), rise = o.dies ? 1.02 * (1 - smooth(clock, o.dies, o.dies + 0.45)) : 1.25 * smooth(born, 0, 1.25); if (rise <= 0.004) return false;
      const lit = i === hot && !o.dies; list.push({ height: o.g.floors * STOREY / UNIT, radius: o.g.radius / UNIT, taper: o.g.taper, twist: o.g.twist, belly: o.g.belly, round: o.g.round, lean: o.g.lean, stretch: o.g.stretch, floors: o.g.floors, at, spin: o.turn, scale: 1, rise, scan: lit ? scan : -9, alpha: 1, lit: lit ? 1 : 0, light: lit ? 1.5 : 0.6, width: lit ? 1.15 : 0.95, fog: [14, 23] }); return true; };
    leaving = leaving.filter((o) => put(o, -1)); opts.forEach(put); if (over && !drag) { const i = nearest(mx, my); if (i >= 0 && i !== hot) { hot = i; show(); } }
    return { place, cam, gen: list, k: seen, clip: [f.top, f.bottom] };
  }
  // After the frame is drawn: numbers under each tower, and where to look for a click.
  function tick(stage) {
    if (!view || !opts.length) return; const f = field.getBoundingClientRect(); marks = opts.map((o, i) => {
      const h = o.g.floors * STOREY / UNIT, a = stage.project(o.at[0], BASE, o.at[2]), b = stage.project(o.at[0] + o.g.lean, BASE + h, o.at[2]), n = stage.project(o.at[0], BASE - 0.02, o.at[2]); if (!a || !b) return null; const w = Math.max(20, o.g.radius / UNIT * 1.25 * stage.h / 2 / (stage.tanV * a.d));
      btns[i].style.transform = `translate(${(n.x - f.left).toFixed(1)}px,${(n.y - f.top + w * 0.34).toFixed(1)}px) translate(-50%,0)`; return { x0: a.x, y0: a.y, x1: b.x, y1: b.y, w };
    });
  }
  return { scene, tick, get hot() { return hot; } };
}
