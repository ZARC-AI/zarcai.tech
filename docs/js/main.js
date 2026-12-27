// The director: turns the scroll position into one state of the stage, and wires up the page.
import { Stage, RECIPES } from './stage.js';
import { TUNNEL } from './forms.js';
import { initWork } from './work.js';
import { initFilms } from './films.js';
import { initTools } from './tools.js';
import { initViewer } from './viewer.js';
import { EMAIL } from './data.js';
import { $, $$, clamp, lerp, smooth, cut, still } from './util.js';

const root = document.documentElement, DEG = Math.PI / 180, W = 'media/work/';
const isLive = () => root.classList.contains('live');
const image = (s) => new Promise((ok, no) => { const i = new Image(); i.decoding = 'async'; i.onload = () => ok(i); i.onerror = () => no(new Error(s)); i.src = s; });

/* page furniture */
const bar = $('#bar'), menu = $('#menu'), menuBtn = $('#menu-btn');
menuBtn.addEventListener('click', () => menu.showModal()); $('[data-close]', menu).addEventListener('click', () => menu.close());
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented) return; const t = document.getElementById(a.hash.slice(1)); if (!t) return; e.preventDefault(); if (menu.open) menu.close();
  cut(() => { const y = a.hash === '#top' ? 0 : t.getBoundingClientRect().top + scrollY - (t.dataset.offset || 0); scrollTo({ top: y, behavior: 'instant' }); if (a.hash !== location.hash) history.pushState(null, '', a.hash === '#top' ? location.pathname : a.hash); snap(); });
  t.tabIndex = -1; t.focus({ preventScroll: true });
});
const copy = $('#copy'); copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(EMAIL); copy.textContent = 'Copied'; } catch { copy.textContent = EMAIL; } setTimeout(() => { copy.textContent = 'Copy address'; }, 2200); });
const links = $$('.links a');
{ const io = new IntersectionObserver((es) => { for (const e of es) { const l = links.find((x) => x.hash === `#${e.target.id}`); if (l) e.isIntersecting ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current'); } }, { rootMargin: '-45% 0px -50% 0px' }); for (const id of ['work', 'films', 'tools', 'studio', 'contact']) io.observe(document.getElementById(id)); }

/* studio: the row in the middle of the window shows its image */
const swatch = $('#swatch'), rows = $$('#services li'); let row = null;
function pickRow(li) { if (li === row || !li) return; row = li; rows.forEach((r) => r.classList.toggle('on', r === li)); if (getComputedStyle(swatch).display === 'none') return; let im = $(`img[data-k="${li.dataset.img}"]`, swatch); if (!im) { im = new Image(); im.alt = ''; im.dataset.k = li.dataset.img; im.src = `${W}${li.dataset.img}-1280.webp`; swatch.append(im); im.getBoundingClientRect(); } $$('img', swatch).forEach((x) => x.classList.toggle('on', x === im)); }
rows.forEach((r) => r.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pickRow(r); }));
{ const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) pickRow(e.target); }, { rootMargin: '-42% 0px -52% 0px' }); rows.forEach((r) => io.observe(r)); }
new IntersectionObserver(([e], io) => { if (!e.isIntersecting) return; io.disconnect(); if (!row) pickRow(rows[0]); }, { rootMargin: '30% 0px' }).observe($('#studio'));

const viewer = initViewer(), work = initWork({ live: isLive, open: viewer.open }), films = initFilms({ open: viewer.open }), tools = initTools();

/* the stage */
const canvas = $('#stage'), film = $('#film'), scrim = $('#scrim'), wipeEl = $('#wipe'), lensEl = $('#lens'), hair = $('#hair'), block = $('#block'), steps = $$('#steps button');
const shots = Object.fromEntries($$('.shot').map((s) => [s.dataset.shot, s])), dd = Object.fromEntries($$('[data-b]').map((d) => [d.dataset.b, d]));
const [hx, hy] = $$('i', hair), hair3 = $('span', hair);
let stage = null, y = scrollY, H = innerHeight, vw = innerWidth, tz = 0, t0 = 0, last = 0, ready = { lake: 0, tower: 0, plan: 0 }, idle = 0, skip = false, quality = 0;
const ptr = { x: 0, y: 0, tx: 0, ty: 0, px: -999, py: -999, on: 0, inside: false };
addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; ptr.tx = e.clientX / innerWidth * 2 - 1; ptr.ty = e.clientY / innerHeight * 2 - 1; ptr.px = e.clientX; ptr.py = e.clientY; ptr.inside = true; idle = 0; }, { passive: true });
document.addEventListener('pointerleave', () => { ptr.inside = false; });
addEventListener('scroll', () => { idle = 0; }, { passive: true });
const anchor = {}; // section offsets
function snap() { y = scrollY; }
function measure() {
  vw = root.clientWidth; H = $('#scan-view').clientHeight || innerHeight; stage?.resize(); work.layout(false); films.layout(); tools.resize();
  const b = $('.shot-in', shots.title).getBoundingClientRect(), ndc = (x, w) => x / w * 2 - 1; quiet = [-1.2, -1.2, ndc(Math.min(vw, b.left + Math.min(b.width, vw * 0.62)), vw), -ndc(b.top + (vw < H ? 20 : 0), H)];
  const top = (id) => document.getElementById(id).getBoundingClientRect().top + scrollY; for (const id of ['top', 'work', 'films', 'tools', 'studio', 'contact']) anchor[id] = top(id); anchor.scanEnd = anchor.work - H; anchor.unit = anchor.scanEnd / END; // px of scroll per unit of the introduction
}

// The introduction, 0 to END: survey, render, model, wipe, film. One unit is a window of scroll on a desktop.
const END = 5.6, FILM_AT = 4.92, STEPS_AT = [0, 1.05, 2.4, 4.7, 5.6];
function intro(p, land) {
  const m1 = smooth(p, 1.62, 2.34), m2 = smooth(p, 4.14, 4.74), late = p > 4.1, turn = land ? 1 : 0.6, s = {};
  s.r1 = smooth(p, 0.6, 1.18) * (1 - smooth(p, 1.5, 1.92)) * ready.lake; s.r2 = smooth(p, 2.42, 2.96) * (1 - smooth(p, 4.0, 4.34)) * ready.tower; s.r3 = smooth(p, 4.66, 4.94) * ready.plan;
  const yawL = lerp(-9, 0, smooth(p, 0.25, 1.1)) - smooth(p, 1.5, 2.1) * 9, yawT = lerp(13, 0, smooth(p, 2.0, 2.72)) + smooth(p, 3.98, 4.5) * 10, yawP = lerp(-16, 0, smooth(p, 4.2, 4.78));
  const pitL = lerp(5, 0, smooth(p, 0.25, 1.1)) + smooth(p, 1.5, 2.1) * 3, pitT = lerp(4, 0, smooth(p, 2.0, 2.72)), pitP = lerp(24, 0, smooth(p, 4.2, 4.78));
  s.yaw = (late ? lerp(yawT, yawP, m2) : lerp(yawL, yawT, m1)) * turn; s.pitch = late ? lerp(pitT, pitP, m2) : lerp(pitL, pitT, m1);
  s.dolly = lerp(1, 0, smooth(p, 0.25, 1.1)) + Math.sin(m1 * Math.PI) * 0.9 + Math.sin(m2 * Math.PI) * 0.9;
  s.points = Math.max(1 - smooth(p, 0.98, 1.22) * ready.lake, smooth(p, 1.46, 1.6)) * Math.max(1 - smooth(p, 2.76, 2.98) * ready.tower, smooth(p, 3.96, 4.08)) * (1 - smooth(p, 4.84, 5) * ready.plan);
  Object.assign(s, late ? { from: 'tower', to: 'plan', mix: m2, colorFrom: 1, colorTo: 1 } : { from: 'lake', to: 'tower', mix: m1, colorFrom: smooth(p, 0.55, 1), colorTo: smooth(p, 3.9, 4) });
  s.wipe = smooth(p, 3.0, 3.6); s.title = 1 - smooth(p, 0.3, 0.56); s.shift = 1 - smooth(p, 0.25, 1.05); return s;
}

const DUST = { shiftX: 0, shiftY: 0, zoom: 1, yaw: 0, pitch: 0, dolly: 0, alpha: 0.5, size: 1, dof: 0.7, tunnel: 1, fog0: 26, fog1: 58, drift: 0.02 };
function bound(node, fit) { const r = node.getBoundingClientRect(); return { shiftX: (r.left + r.width / 2) / stage.w * 2 - 1, shiftY: 1 - (r.top + r.height / 2) / stage.h * 2, zoom: r.height / stage.h * fit }; }
// After the introduction: a list of scenes, each arriving as its section scrolls in.
function outro(pos, time) {
  const scenes = [
    { at: anchor.scanEnd, over: H, form: 'dust', set: { ...DUST, alpha: 0.55 } },
    { at: anchor.tools - H * 0.85, over: H * 0.75, form: 'core', set: { ...DUST, tunnel: 0, fog0: 40, fog1: 110, alpha: 0.95, size: 1.05, dof: 0.35, yaw: Math.sin(time * 0.22) * 7 + ptr.x * 7, pitch: ptr.y * 5, drift: 0.004, ...bound($('#core'), 0.955) } },
    { at: anchor.studio - H * 1.1, over: H * 0.7, form: 'dust', set: { ...DUST, alpha: 0.3 } },
    { at: anchor.contact - H * 0.8, over: H * 0.75, form: 'mark', set: { ...DUST, tunnel: 0, fog0: 40, fog1: 110, alpha: 0.9, size: 1, dof: 0.3, yaw: -20 + Math.sin(time * 0.2) * 16 + ptr.x * 12, pitch: 46 + ptr.y * 8, drift: 0.003, ...bound($('#mark'), 0.92) } }
  ];
  let i = scenes.length - 1; while (i > 0 && pos < scenes[i].at) i--; const b = scenes[i], a = scenes[i - 1] || { form: 'plan', set: { ...DUST, tunnel: 0, zoom: zoomFor(), shiftY: (stage.w > stage.h ? 0 : 0.2) + (pos - anchor.scanEnd) / H * 2 } }, k = smooth(pos, b.at, b.at + b.over), out = {};
  for (const n in b.set) out[n] = lerp(a.set[n], b.set[n], k); return { ...out, from: a.form, to: b.form, mix: k, first: i === 0 };
}
const zoomFor = () => clamp(stage.w / stage.h * 1.34, 0.62, stage.w > stage.h ? 1.06 : 0.64); // upright screens keep the image between the bar and the caption

function setShot(node, o, rise) { const on = o > 0.01; node.style.visibility = on ? 'visible' : 'hidden'; if (on) { node.style.opacity = o.toFixed(3); node.firstElementChild.nextElementSibling ? (node.lastElementChild.style.transform = `translate3d(0,${rise.toFixed(1)}px,0)`) : (node.firstElementChild.style.transform = `translate3d(0,${rise.toFixed(1)}px,0)`); } }
const nice = new Intl.NumberFormat('en-GB'), sign = (v) => `${v < -0.05 ? '−' : ''}${Math.abs(v).toFixed(1)}°`; let hud = '';

function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(0.1, (now - last) / 1000 || 0.016); last = now; if (!t0) t0 = now; const time = (now - t0) / 1000;
  bar.classList.toggle('on', scrollY > (isLive() ? anchor.scanEnd + 24 : 40)); // solid as soon as the last scene starts to leave
  films.tick(); if (viewer.isOpen) return;
  y += (scrollY - y) * (1 - Math.exp(-dt * 10)); if (Math.abs(scrollY - y) < 0.3) y = scrollY; if (Math.abs(scrollY - y) > H * 3) y = scrollY;
  const e = 1 - Math.exp(-dt * 5); ptr.x += (ptr.tx - ptr.x) * e; ptr.y += (ptr.ty - ptr.y) * e; ptr.on += ((ptr.inside ? 1 : 0) - ptr.on) * e;
  const flying = work.tick(y, dt, ptr); if (!stage || !isLive()) return;
  // when nothing moves, draw every other frame
  idle += dt; skip = !skip; if (idle > 4 && skip) return;
  const dy = y - (frame.y ?? y); frame.y = y; tz = (tz + dy * (flying ? 0.024 : 0.006) + dt * 0.25) % TUNNEL; if (tz < 0) tz += TUNNEL;
  const land = stage.w > stage.h, mouse = [ptr.px / stage.w * 2 - 1, 1 - ptr.py / stage.h * 2, ptr.on];

  // Past the introduction its captions are set once more, to their last state: a jump over it must not leave the title showing.
  const inside = y < anchor.scanEnd + 1;
  if (inside || !settled) {
    settled = !inside; const p = Math.min(END, y / anchor.unit), s = intro(p, land), zoom = zoomFor(), sx = land ? 0.34 * s.shift : 0, sy = land ? 0 : lerp(0.2, 0.3, s.shift), enter = clamp((time - enterAt) / 2.2, 0, 1), resolved = Math.max(s.r1, s.r2, s.r3), calm = 1 - resolved * 0.55;
    const lensOn = land && ptr.inside && p > 3.62 && p < 4.0 ? 1 : 0; lensK += (lensOn - lensK) * (1 - Math.exp(-dt * 9)); const L = 120 * lensK, lens = lensK > 0.02 ? [ptr.px - L, ptr.py - L, ptr.px + L, ptr.py + L] : null;
    const yaw = s.yaw + ptr.x * 2.4 * calm, pitch = s.pitch + ptr.y * 1.4 * calm, filmO = smooth(p, FILM_AT, FILM_AT + 0.12) * (film.readyState > 2 ? 1 : 0);
    const st = { time, from: s.from, to: s.to, mix: s.mix, sceneA: s.from, sceneB: s.to, frameMix: s.mix, zoom, shiftX: sx, shiftY: sy, cam: { yaw: yaw * DEG, pitch: pitch * DEG, dolly: s.dolly }, alpha: 0.9 * s.points, size: 1.15, dof: 0.9, colorFrom: s.colorFrom, colorTo: s.colorTo, swirl: 1.5, mouse,
      sweep: [(time * 7) % 62, 0.9 * s.title], quiet, quietK: 0.86 * s.title, photos: [], draw };
    if (enter < 1 && p < 0.6) { st.from = 'noise'; st.to = ready.lake ? 'lake' : 'noise'; st.mix = ready.lake ? enter : 0; st.sceneA = 'lake'; st.colorFrom = 0; st.colorTo = s.colorFrom; st.swirl = 2.2; }
    if (s.r1 > 0.002) st.photos.push({ name: 'lake', reveal: s.r1 }); if (s.r2 > 0.002) st.photos.push({ name: 'tower', reveal: s.r2, wipe: s.wipe, lens }); if (s.r3 > 0.002) st.photos.push({ name: 'plan', reveal: s.r3 });
    if (filmO < 1) stage.render(st);

    setShot(shots.title, s.title, (1 - s.title) * -40); const cap = (a, b, c, d) => smooth(p, a, b) * (1 - smooth(p, c, d));
    const c1 = cap(1.0, 1.16, 1.5, 1.62) * ready.lake, c2 = cap(2.62, 2.84, 3.96, 4.1) * ready.tower, c3 = smooth(p, 4.74, 4.92); setShot(shots.lake, c1, (1 - c1) * 24); setShot(shots.model, c2, (1 - c2) * 24); setShot(shots.film, c3, (1 - c3) * 24);
    scrim.style.opacity = (land ? resolved : 0).toFixed(3);
    const wx = s.wipe * stage.w, wo = s.r2 > 0.9 && s.wipe > 0.004 && s.wipe < 0.996 ? 1 : 0; wipeEl.style.opacity = wo; wipeEl.style.transform = `translate3d(${wx.toFixed(1)}px,0,0)`;
    lensEl.style.opacity = lensK.toFixed(3); if (lens) lensEl.style.transform = `translate3d(${(ptr.px - 120).toFixed(1)}px,${(ptr.py - 120).toFixed(1)}px,0) scale(${lensK.toFixed(3)})`;
    hair.style.opacity = ptr.on > 0.5 && resolved < 0.5 ? 1 : 0; hx.style.transform = `translate3d(${ptr.px}px,0,0)`; hy.style.transform = `translate3d(0,${ptr.py}px,0)`; hair3.style.transform = `translate3d(${ptr.px + 12}px,${ptr.py - 20}px,0)`; hair3.textContent = `${ptr.px}  ${ptr.py}`;
    const r = stage.imageRect(RECIPES.plan, zoom, sx, sy); film.style.opacity = filmO.toFixed(3); film.style.left = `${r.left}px`; film.style.top = `${r.top}px`; film.style.width = `${r.width}px`; film.style.height = `${r.height}px`;
    if (inside && p > 3.2 && film.preload === 'none') { film.preload = 'auto'; film.load(); }
    if (inside && p > FILM_AT) { if (film.paused && !film.ended) film.play().catch(() => {}); } else if (inside) { if (!film.paused) film.pause(); if (p < 4.7 && film.currentTime > 0) film.currentTime = 0; }
    const h = [p < 1.95 ? 'Lake pavilion' : p < 4.42 ? 'Harbour tower' : 'Lumina Petra', nice.format(s.points > 0.02 ? draw : 0), `${Math.round((filmO || resolved) * 100)}%`, `${sign(yaw)}  ${sign(pitch)}`], key = h.join(); if (key !== hud) { hud = key; [dd.name.textContent, dd.n.textContent, dd.r.textContent, dd.c.textContent] = h; }
    steps.forEach((b, i) => { const k = clamp((p - STEPS_AT[i]) / (STEPS_AT[i + 1] - STEPS_AT[i]), 0, 1); b.style.setProperty('--k', k.toFixed(3)); if (k > 0 && k < 1 || (i === 0 && p <= 0)) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  }
  if (!inside) {
    if (!film.paused && y > anchor.scanEnd + H) film.pause(); const s = outro(y, time), body = y > anchor.studio - H * 0.3 && y < anchor.contact - H;
    stage.render({ time, from: s.from, to: s.to, mix: s.mix, sceneA: s.first ? 'plan' : null, sceneB: null, frameMix: s.mix, zoom: s.zoom, shiftX: s.shiftX, shiftY: s.shiftY, cam: { yaw: s.yaw * DEG, pitch: s.pitch * DEG, dolly: s.dolly }, alpha: s.alpha, size: s.size, dof: s.dof, colorFrom: s.first ? 1 : 0, colorTo: 0, swirl: 1.8, drift: s.drift, mouse, fog: [s.fog0, s.fog1], tunnel: [s.tunnel, tz, TUNNEL, 0], photos: s.first && s.mix < 0.4 && film.readyState < 3 ? [{ name: 'plan', reveal: (1 - smooth(s.mix, 0, 0.4)) * ready.plan }] : [], draw: body ? draw * 0.5 | 0 : draw });
    tools.tick(stage, s.to === 'core' ? smooth(s.mix, 0.7, 1) : s.from === 'core' ? 1 - smooth(s.mix, 0, 0.5) : 0);
  }
  governor(dt);
}
let lensK = 0, enterAt = 0, draw = 0, quiet = null, settled = false;
// If this machine cannot keep up, use fewer points and pixels rather than fewer frames.
let gN = 0, gT = 0; function governor(dt) { if (idle > 3.5 || document.hidden) { gN = gT = 0; return; } gN++; gT += dt; if (gN < 60) return; const ms = gT / gN * 1000; gN = gT = 0; if (ms > 23 && quality < 4) { quality++; draw = Math.max(24000, draw * 0.68 | 0); if (quality > 1 && stage.dprMax > 0.8) { stage.dprMax = Math.max(0.75, Math.min(stage.dprMax, stage.dpr) * 0.8); stage.resize(); } } }

async function start() {
  const small = Math.min(innerWidth, innerHeight) < 700 || !matchMedia('(pointer: fine)').matches, count = small ? 70000 : 160000;
  try { stage = new Stage(canvas, { count, dprMax: small ? 2 : 1.75 }); } catch (err) { return fallback(err); }
  draw = count; canvas.addEventListener('webglcontextlost', () => fallback(new Error('context lost'))); measure(); work.start(); measure(); y = scrollY; run();
  const at = (f, w) => `${W}${f}-${w}.webp`, big = innerWidth * devicePixelRatio > 1400 ? 2200 : 1280;
  try {
    const lake = await image(at('lake-pavilion/01', 640)); await stage.loadScan('lake', at('lake-pavilion/01', 1280), lake); ready.lake = 1; enterAt = (performance.now() - t0) / 1000;
    image(at('lake-pavilion/01', big)).then((i) => stage.setPhoto('lake', i)).catch(() => {});
    await stage.loadForm('dust'); const [tw, md] = await Promise.all([image(at('harbour-tower/01', 640)), image(at('harbour-tower/02', 1280))]); await stage.loadScan('tower', at('harbour-tower/02', 1280), tw); stage.setPhoto('tower', md, 'model'); ready.tower = 1;
    image(at('harbour-tower/01', big)).then((i) => stage.setPhoto('tower', i)).catch(() => {}); if (big > 1280) image(at('harbour-tower/02', big)).then((i) => stage.setPhoto('tower', i, 'model')).catch(() => {});
    const plan = await image('media/plan/plan-1280.webp'); await stage.loadScan('plan', 'media/plan/plan-1280.webp', plan); ready.plan = 1; await stage.loadForm('core'); await stage.loadForm('mark');
  } catch (err) { if (!ready.lake) return fallback(err); console.warn('A scan could not be loaded:', err.message); }
  root.dataset.ready = '1';
}
let running = false; function run() { if (!running) { running = true; requestAnimationFrame(frame); } }
function stay() { film.controls = true; film.preload = 'metadata'; film.poster = 'media/film/lumina-petra-a.webp'; work.start(); measure(); run(); root.dataset.ready = '1'; }
function fallback(err) { console.warn('Showing the still layout:', err.message); root.classList.remove('live'); stage = null; stay(); }

steps.forEach((b) => b.addEventListener('click', () => cut(() => { scrollTo({ top: Number(b.dataset.to) * anchor.unit, behavior: 'instant' }); snap(); })));
let rw = innerWidth, rh = innerHeight, rz; addEventListener('resize', () => { if (innerWidth === rw && Math.abs(innerHeight - rh) < 140) return; rw = innerWidth; rh = innerHeight; clearTimeout(rz); rz = setTimeout(measure, 120); });
still.addEventListener('change', () => location.reload());
document.fonts.ready.then(measure); new ResizeObserver(() => { const w = anchor.work, c = anchor.contact; if (w !== undefined && Math.abs(document.getElementById('contact').getBoundingClientRect().top + scrollY - c) > 2) measure(); }).observe($('main'));
if (isLive()) start(); else stay();
