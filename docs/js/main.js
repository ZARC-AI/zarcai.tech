// The director: turns the scroll position into one state of the stage, and wires up the page.
import { Stage, RECIPES, BRUSH } from './stage.js';
import { towerLines, siteLines } from './towers.js';
import { initCinema } from './cinema.js';
import { initWork } from './work.js';
import { initLab, ground } from './lab.js';
import { initTools } from './tools.js';
import { initViewer } from './viewer.js';
import { initPosts } from './posts.js';
import { PROJECTS } from './data.js';
import { $, $$, clamp, lerp, smooth, cut, still } from './util.js';

const root = document.documentElement, DEG = Math.PI / 180, W = 'media/work/', LAKE = RECIPES.lake, BAY = RECIPES.bay;
const isLive = () => root.classList.contains('live');
const image = (s) => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => no(new Error(s)); i.src = s; });

/* page furniture */
const bar = $('#bar'), menu = $('#menu');
$('#menu-btn').addEventListener('click', () => menu.showModal()); $('[data-close]', menu).addEventListener('click', () => menu.close());
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented) return; const t = document.getElementById(a.hash.slice(1)); if (!t) return; e.preventDefault(); if (menu.open) menu.close();
  travel(a.hash === '#top' ? 0 : t.getBoundingClientRect().top + scrollY); if (a.hash !== location.hash) history.pushState(null, '', a.hash === '#top' ? location.pathname : a.hash); t.tabIndex = -1; t.focus({ preventScroll: true });
});
const links = $$('.links a'), PLACES = ['agentic', 'cinema', 'work', 'studio', 'tools', 'contact'];
for (const n of $$('[data-place]')) { const p = PROJECTS.find((x) => x.slug === n.dataset.place); n.textContent = n.dataset.only ? p[n.dataset.only] : `${p.name} · ${p.place}`; } // where each concept is set, from data.js
{ const io = new IntersectionObserver((es) => { for (const e of es) { const l = links.find((x) => x.hash === `#${e.target.id}`); if (l) e.isIntersecting ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'); } }, { rootMargin: '-45% 0px -50% 0px' }); for (const id of PLACES) io.observe(document.getElementById(id)); }

const viewer = initViewer(), cinema = initCinema({ open: viewer.open }), lab = initLab(), tools = initTools(); initWork({ open: viewer.open }); initPosts();
// To a place on the page, with a short cross-fade.
function travel(to) { cut(() => { scrollTo({ top: to, behavior: 'instant' }); y = scrollY; }); }

/* the stage */
const canvas = $('#stage'), view = $('#view'), steps = $$('#steps button'), agentic = $('#agentic'), log = $$('#log li'), drawn = $('#drawn'), core = $('#core'), mark = $('#mark'), block = $('#block'), hair = $('#hair');
const [hx, hy] = $$('i', hair), hat = $('span', hair), dots = $('[data-b="n"]', block), camera = $('[data-b="c"]', block), shots = Object.fromEntries($$('.shot').map((s) => [s.dataset.shot, s])), nice = new Intl.NumberFormat('en-GB');
let stage = null, y = scrollY, H = innerHeight, vw = innerWidth, t0 = 0, last = 0, idle = 0, skip = false, quality = 0, draw = 0, enterAt = 0, births = [], blank = false, settled = false, quiet = null;
const ready = { lake: 0, bay: 0, core: 0, mark: 0 }, anchor = {}, ptr = { x: 0, y: 0, tx: 0, ty: 0, px: -999, py: -999, on: 0, inside: false, still: 9 };
addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; ptr.tx = e.clientX / innerWidth * 2 - 1; ptr.ty = e.clientY / innerHeight * 2 - 1; ptr.px = e.clientX; ptr.py = e.clientY; ptr.inside = true; ptr.still = 0; idle = 0; }, { passive: true });
document.addEventListener('pointerleave', () => { ptr.inside = false; }); addEventListener('scroll', () => { idle = 0; }, { passive: true });

// The lake pavilion, 0 to END, in windows of scroll: 0 the valley in dots, SKETCH the drawing, END the finished render.
const SKETCH = 1.24, END = 2.2, span = (p, a, b) => clamp((p - a) / (b - a), 0, 1);
function measure() {
  vw = root.clientWidth; H = view.clientHeight || innerHeight; stage?.resize(); cinema.layout(); agentic.style.height = isLive() ? `${H * 3}px` : ''; tools.resize();
  for (const id of PLACES) anchor[id] = document.getElementById(id).getBoundingClientRect().top + scrollY; anchor.end = $('#top').offsetHeight - H; anchor.unit = anchor.end / END;
  const v = view.getBoundingClientRect(), b = $('h1', shots.title).getBoundingClientRect(), ndc = (x, w) => x / w * 2 - 1; quiet = [-1.2, -1.2, ndc(Math.min(vw, b.left + b.width * 0.94), vw), -ndc(b.top - v.top - 26, H)]; // where the words are: the points stand back
}

const isWide = () => stage.w > stage.h;
const lakeAt = () => (isWide() ? stage.cover(LAKE, 1.05) : stage.place(LAKE, 0.7, 0, 0.3));
function bayAt() { const asp = stage.w / stage.h; if (isWide()) return stage.place(BAY, 1.02, 0.42, 0); const ey = Math.min(0.64, asp / BAY.aspect); return stage.place(BAY, ey, 0, 1 - ey - 0.16); }
function setShot(node, o, rise = (1 - o) * 26) { const on = o > 0.01; node.style.visibility = on ? 'visible' : 'hidden'; if (on) { node.style.opacity = o.toFixed(3); node.lastElementChild.style.transform = `translate3d(0,${rise.toFixed(1)}px,0)`; } }

// The visitor paints the render back into the drawing; left alone, a slow brush does it for them.
const mask = { x: 0, y: 0, live: false };
function brush(place, time, dt) {
  const [bw, bh] = BRUSH, m = stage.brush, r = stage.rect(place), auto = ptr.still > 2.2 || !ptr.inside; ptr.still += dt; const keep = Math.exp(-dt * 0.55); for (let i = 0; i < m.length; i++) m[i] = m[i] * keep;
  let u, v; if (auto) { u = 0.5 + (isWide() ? 0.2 : 0.11) * Math.sin(time * 0.62) + 0.04 * Math.sin(time * 1.9); v = 0.5 + 0.15 * Math.sin(time * 1.05 + 0.6); } else { u = (ptr.px - r.left) / r.width; v = (ptr.py - r.top) / r.height; }
  const x = u * bw, yy = v * bh, n = mask.live ? Math.min(24, Math.ceil(Math.hypot(x - mask.x, yy - mask.y) / 2) || 1) : 1, R = auto ? 9 : 11;
  for (let k = 1; k <= n; k++) { const cx = lerp(mask.live ? mask.x : x, x, k / n), cy = lerp(mask.live ? mask.y : yy, yy, k / n); for (let j = Math.max(0, cy - R | 0); j < Math.min(bh, cy + R); j++) for (let i = Math.max(0, cx - R | 0); i < Math.min(bw, cx + R); i++) { const d = Math.hypot(i - cx, j - cy) / R; if (d < 1) { const a = 255 * (1 - d * d), o = j * bw + i; if (a > m[o]) m[o] = Math.min(255, m[o] + a * Math.min(1, dt * 14)); } } }
  mask.x = x; mask.y = yy; mask.live = true; stage.paint();
}

const sign = (v) => `${v < -0.05 ? '−' : ''}${Math.abs(v).toFixed(1)}°`;
// away: 0 to 1 while the next section rises over the lake.
function introduction(p, time, dt, away) {
  const wide = isWide(), shift = 1 - smooth(p, 0.14, 0.74), A = lakeAt(), tt = ready.lake ? time - enterAt : 0; if (wide) A.sx += 0.34 * shift; // the pavilion stands beside the words, then moves to the middle
  const title = 1 - smooth(p, 0.2, 0.5), sketch = span(p, 0.52, 1.16), paint = span(p, 1.36, END - 0.04), start = 1 - smooth(p, 0.2, 0.98), enter = clamp(tt / 2.2, 0, 1), yaw = -9 * start + ptr.x * lerp(-1.5, 2.4, start), pitch = 5 * start + ptr.y * lerp(-0.9, 1.4, start);
  const st = { time, a: A, cam: { yaw: yaw * DEG, pitch: pitch * DEG, dolly: start }, size: wide ? 1.2 : 1.6, dof: 0.9, mouse: [ptr.px / stage.w * 2 - 1, 1 - ptr.py / stage.h * 2, ptr.on], draw, from: enter < 1 ? 'noise' : 'lake', to: ready.lake ? 'lake' : 'noise', mix: enter, swirl: 2.2, alpha: 0.95 * (1 - smooth(p, 0.68, 0.98)), sweep: [(time * 7) % 62, 0.9 * title], quiet, quietK: 0.88 * title };
  if (away > 0) { A.sy += away * 0.44; A.py += away * 0.44; st.clip = [0, agentic.getBoundingClientRect().top]; } // it moves up more slowly than the edge that covers it
  if (ready.lake && sketch > 0) { st.lake = { draw: sketch, paint, leave: 0 }; if (sketch > 0.3 && paint < 1) brush(A, time, dt); else mask.live = false; } if (away < 1) { stage.render(st); blank = false; }

  // Words, and over the dots a crosshair and a title block with live figures.
  setShot(shots.title, title, (1 - title) * -44); setShot(shots.concept, smooth(p, 0.9, 1.12) * ready.lake); view.style.setProperty('--shade', smooth(p, 1.8, 2).toFixed(3)); root.classList.toggle('paper', p > 0.76 && p < 1.84 && y < anchor.end + H * 0.9);
  block.style.opacity = title.toFixed(3); $('#steps').style.opacity = (1 - smooth(away, 0.02, 0.24)).toFixed(3); hair.style.opacity = ptr.on > 0.5 && p < 0.5 ? 1 : 0; steps.forEach((b, i) => (i === 0 && p > 0.6 ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
  if (p < 0.5) { hx.style.transform = `translate3d(${ptr.px}px,0,0)`; hy.style.transform = `translate3d(0,${ptr.py}px,0)`; hat.style.transform = `translate3d(${ptr.px + 12}px,${ptr.py - 20}px,0)`; hat.textContent = `${Math.round(ptr.px)}  ${Math.round(ptr.py)}`; const a = nice.format(ready.lake ? draw : 0), b = `${sign(yaw)}  ${sign(pitch)}`; if (dots.textContent !== a) dots.textContent = a; if (camera.textContent !== b) camera.textContent = b; }
}

// The bay towers. a: -1 the section comes in, 0 the site and the first floors, 1 the whole model in line, 2 the finished view.
function modeling(a, box, time) {
  const wide = isWide(), up = 0.13 * smooth(a, -0.35, 0) + 0.87 * span(a, 0.02, 0.98), build = span(a, 1.04, 1.74) * 1.06, city = smooth(a, 1.7, 1.98), turn = smooth(a, 0, 1.02), calm = 1 - smooth(a, 1.6, 1.9), c = 0.53;
  const lines = [{ name: 'site', p: span(a, -0.75, 0), alpha: 0.85 * (1 - smooth(a, 1.4, 1.74)), grow: 0.06, heat: 12 }, { name: 'towers', p: up * 1.03, alpha: 1 - smooth(a, 1.6, 1.78), width: wide ? 1.15 : 1.05 }];
  const n = up >= 1 ? births.length : up <= 0 ? 0 : count(up * 1.03), at = [a > -0.5, up > 0.1, up > 0.45, build > 0.02, city > 0.05], t = `${nice.format(n)} of ${nice.format(births.length)} lines drawn`; log.forEach((li, i) => li.classList.toggle('on', at[i])); if (drawn.textContent !== t) drawn.textContent = t;
  return { a: bayAt(), cam: { yaw: (lerp(-27, 0, turn) + ptr.x * -1.5 * calm) * DEG, pitch: (lerp(9, 0, turn) + ptr.y * -0.9 * calm) * DEG, dolly: 1.2 * (1 - turn) }, clip: box, lines, towers: build > 0 ? { build, city: city > 0 ? 1 : 0, fade: 1, soft: 0.003, crop: [c - city * c, 0, c + city * (1 - c), 1] } : null, alpha: 0 };
}
// How many of the model's lines have started by now.
function count(p) { let a = 0, b = births.length; while (a < b) { const m = (a + b) >> 1; births[m] <= p ? a = m + 1 : b = m; } return a; }

// A formation of points that stands in a box of the page. `world`: the height of the box in the formation's own units.
function standing(node, world) { const r = node.getBoundingClientRect(); return { tanV: world / 2 * stage.h / r.height / 10, asp: stage.w / stage.h, sx: (r.left + r.width / 2) / stage.w * 2 - 1, sy: 0, py: 1 - (r.top + r.height / 2) / stage.h * 2, top: r.top, bottom: r.bottom }; }
// After the lake, sections that need the stage draw one after the other into the same frame.
function rest(time, dt, keep) {
  const mouse = [ptr.px / stage.w * 2 - 1, 1 - ptr.py / stage.h * 2, ptr.on]; const add = (s) => { stage.render({ time, keep, mouse, ...s }); keep = true; };
  const g = agentic.getBoundingClientRect(); if (ready.bay && g.bottom > 4 && g.top < stage.h - 4) add(modeling(clamp((y - anchor.agentic) / H, -1, 2), [g.top, g.bottom], time));
  const L = lab.scene(stage, dt); if (L) { add({ a: L.place, cam: L.cam, clip: L.clip, gen: L.gen, lines: [{ name: 'ground', p: 2, alpha: L.k, grow: 0.01, heat: 40, fog: [12, 24] }], alpha: 0 }); lab.tick(stage); }
  const c = standing(core, 8.4); if (ready.core && c.bottom > -60 && c.top < stage.h) { const k = smooth(stage.h - c.top, 0, stage.h * 0.7); add({ a: c, cam: { yaw: (Math.sin(time * 0.22) * 7 + ptr.x * 7) * DEG, pitch: ptr.y * 5 * DEG }, from: 'noise', to: 'core', mix: k, alpha: 0.95 * smooth(k, 0, 0.4), size: 1.05, dof: 0.35, drift: 0.004, swirl: 1.8, draw }); tools.tick(stage, smooth(k, 0.72, 1)); }
  const m = standing(mark, 8.7); if (ready.mark && m.bottom > 0 && m.top < stage.h) { const k = smooth(stage.h - m.top, 0, stage.h * 0.62); add({ a: m, cam: { yaw: (-20 + Math.sin(time * 0.2) * 16 + ptr.x * 12) * DEG, pitch: (46 + ptr.y * 8) * DEG }, from: 'noise', to: 'mark', mix: k, alpha: 0.9 * smooth(k, 0, 0.4), size: 1, dof: 0.3, drift: 0.003, swirl: 1.8, draw }); }
  if (keep) blank = false; else if (!blank) { add({ a: stage.open(), cam: {}, alpha: 0 }); blank = true; }
}

function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now; if (!t0) t0 = now; const time = (now - t0) / 1000;
  bar.classList.toggle('on', scrollY > (isLive() ? anchor.end + 24 : 40)); cinema.tick(); if (viewer.isOpen || menu.open) return;
  y += (scrollY - y) * (1 - Math.exp(-dt * 8)); if (Math.abs(scrollY - y) < 0.3 || Math.abs(scrollY - y) > H * 3) y = scrollY; // the scene follows the scroll softly
  const k = 1 - Math.exp(-dt * 5); ptr.x += (ptr.tx - ptr.x) * k; ptr.y += (ptr.ty - ptr.y) * k; ptr.on += ((ptr.inside ? 1 : 0) - ptr.on) * k; if (!stage || !isLive()) return;
  if (sharper) { sharper = false; stage.resize(); } if (stage.fresh) { stage.fresh = false; blank = false; } // a new size empties the canvas, so it is set just before drawing
  idle += dt; skip = !skip; if (idle > 4 && skip) return; // when nothing moves, draw every other frame
  // Past the lake its words are set once more, to their last state: a jump over it must not leave the title showing.
  const away = clamp((y - anchor.end) / H, 0, 1), step = dt * (idle > 4 ? 2 : 1); if (away < 1 || !settled) { settled = away >= 1; introduction(Math.min(END, y / anchor.unit), time, step, away); }
  if (away > 0) rest(time, step, away < 1); governor(dt);
}
// If this machine cannot keep up, use fewer points and pixels rather than fewer frames.
let gN = 0, gT = 0, sharper = false; function governor(dt) { if (blank || idle > 3.5 || document.hidden) { gN = gT = 0; return; } gN++; gT += dt; if (gN < 60) return; const ms = gT / gN * 1000; gN = gT = 0; if (ms > 23 && quality < 5) { quality++; draw = Math.max(24000, draw * 0.68 | 0); if (stage.dprMax > 0.7) { stage.dprMax = Math.max(0.7, Math.min(stage.dprMax, stage.dpr) * 0.82); sharper = true; } } }

async function start() {
  const small = Math.min(innerWidth, innerHeight) < 500 || !matchMedia('(pointer: fine)').matches, count = small ? 70000 : 150000;
  try { stage = new Stage(canvas, { count, dprMax: small ? 2 : 1.6 }); } catch (err) { return fallback(err); }
  draw = count; canvas.addEventListener('webglcontextlost', () => fallback(new Error('context lost'))); measure(); y = scrollY; run();
  const at = (f, w) => `${W}${f}-${w}.webp`, big = innerWidth * devicePixelRatio > 1300 ? 2200 : 1280;
  try {
    const [photo, cutout] = await Promise.all([image(at('lake-pavilion/01', 1280)), image('media/mask/lake-pavilion.webp')]);
    await stage.loadScan('lake', at('lake-pavilion/01', 1280), photo, cutout); ready.lake = 1; enterAt = (performance.now() - t0) / 1000; idle = 0;
    if (big > 1280) image(at('lake-pavilion/01', big)).then((i) => stage.setPhoto('lake', i)).catch(() => {});
    const [towers, matte] = await Promise.all([image(at('bay-towers/01', small ? 960 : 1600)), image('media/mask/bay-towers.webp')]); await stage.loadScan('bay', at('bay-towers/01', 960), towers, matte);
    const lines = towerLines(); births = Float32Array.from({ length: lines.length / 8 }, (_, i) => lines[i * 8 + 6]).sort(); stage.addLines('towers', lines); stage.addLines('site', siteLines()); stage.addLines('ground', ground()); ready.bay = 1;
    await stage.loadForm('core'); ready.core = 1; await stage.loadForm('mark'); ready.mark = 1;
  } catch (err) { if (!ready.lake) return fallback(err); console.warn('Part of the introduction could not be loaded:', err.message); }
  root.dataset.ready = '1';
}
let running = false; function run() { if (!running) { running = true; requestAnimationFrame(frame); } }
function stay() { measure(); run(); root.dataset.ready = '1'; }
function fallback(err) { console.warn('Showing the still layout:', err.message); root.classList.remove('live', 'paper'); stage = null; stay(); }

steps.forEach((b, i) => b.addEventListener('click', () => travel([SKETCH * anchor.unit, anchor.agentic + H, anchor.cinema][i])));
let rw = innerWidth, rh = innerHeight, rz; addEventListener('resize', () => { if (innerWidth === rw && Math.abs(innerHeight - rh) < 140) return; rw = innerWidth; rh = innerHeight; clearTimeout(rz); rz = setTimeout(measure, 120); });
still.addEventListener('change', () => location.reload());
document.fonts.ready.then(measure); new ResizeObserver(() => { const c = anchor.contact; if (c !== undefined && Math.abs($('#contact').getBoundingClientRect().top + scrollY - c) > 2) measure(); }).observe($('main'));
if (isLive()) start(); else stay();
