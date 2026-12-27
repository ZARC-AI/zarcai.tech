// Work: a field of floating plates the page scrolls through, or a plain grid.
import { PROJECTS, TYPES } from './data.js';
import { $, $$, clamp, lerp, smooth, el, picture, tall, clip, play, pause, cut } from './util.js';

const STEP = 1050, NEAR = 620, FAR = -3900, STATION = 0.46; // plate spacing and fog in px; scroll per pair in viewport heights
const LOOPS = { 'miraj-sanctuary': 'miraj-sanctuary', 'lumina-petra': 'lumina-petra-open', 'circle-villa': 'circle-villa', 'workplace-london': 'workplace-london', 'penthouse-dubai': 'penthouse-03' };

// The rows of the grid, in twelfths of its width: which projects stand side by side depends on their shapes.
export function spans(projects) {
  const t = projects.map((p) => tall(p.images[0])), out = [];
  while (out.length < t.length) {
    const i = out.length, left = t.length - i, [a, b, c] = t.slice(i, i + 3);
    if (left === 1) out.push(a ? 4 : 12);
    else if (a && b) out.push(...(left === 2 ? [4, 4] : c ? [4, 4, 4] : [3, 3, 6]));
    else out.push(...(a === b ? [6, 6] : [a ? 4 : 8, b ? 4 : 8]));
  }
  return out;
}
// The list of projects. index.html holds a copy of this markup (see tools/preview.ps1 -UpdateLists).
export function plates() {
  const span = spans(PROJECTS);
  return PROJECTS.map((p, i) => {
    const im = p.images[0], t = tall(im), vw = t ? 32 : { 8: 62, 12: 94 }[span[i]] || 48, a = el('a', { href: `media/work/${p.slug}/01-${t ? 1600 : 2200}.webp` });
    a.append(el('div', { class: 'pic' }, picture(p.slug, 0, im, `(min-width: 761px) ${vw}vw, 100vw`, i < 2 ? { loading: 'eager' } : {})), el('div', { class: 'cap' }, el('b', {}, p.name), el('span', { class: 'data' }, `${p.type}, ${p.date}`)));
    return el('li', { class: `plate ${t ? 'tall ' : ''}s${span[i]}`, 'data-slug': p.slug }, a);
  });
}

export function initWork({ live, open }) {
  const section = $('#work'), title = $('#work-h'), list = $('#plates'), filters = $('#filters'), views = $('#views');
  const wide = matchMedia('(min-width: 900px) and (pointer: fine)');
  let type = '', view = 'grid', items = [], shown = [], W = 0, H = 0, top = 0;

  // The list is already in the page; rebuild it only if data.js has changed since.
  const have = $$('.plate', list).map((p) => p.dataset.slug).join();
  if (have !== PROJECTS.map((p) => p.slug).join()) list.replaceChildren(...plates());

  items = $$('.plate', list).map((node, i) => {
    const p = PROJECTS[i], im = p.images[0], pic = $('.pic', node), a = $('a', node);
    a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); open(p.slug, a); });
    a.addEventListener('focus', () => { if (view === 'field' && a.matches(':focus-visible')) goTo(it); });
    let v = null; if (LOOPS[p.slug]) { v = clip(LOOPS[p.slug]); pic.append(v); }
    const it = { p, node, pic, v, cap: $('.cap', node), r: im.w / im.h, on: true, x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, ry: 0, w: 0, vis: null };
    return it;
  });

  const btn = (label, n, value) => el('button', { type: 'button', 'data-type': value, 'aria-pressed': String(value === type) }, label, el('sup', {}, String(n)));
  filters.append(btn('All', PROJECTS.length, ''), ...TYPES.map((t) => btn(t, PROJECTS.filter((p) => p.type === t).length, t)));
  filters.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.dataset.type === type) return; type = b.dataset.type; for (const x of filters.children) x.setAttribute('aria-pressed', String(x === b)); cut(() => { layout(true); if (scrollY > top) scrollTo(0, top + 1); }); });
  views.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && b.dataset.view !== view) cut(() => { setView(b.dataset.view); scrollTo(0, top + 1); }); });
  wide.addEventListener('change', () => setView(wide.matches && live() ? 'field' : 'grid'));

  function setView(v) {
    view = v; section.classList.toggle('field', v === 'field'); for (const b of views.children) b.setAttribute('aria-pressed', String(b.dataset.view === v));
    title.removeAttribute('style'); if (v === 'grid') for (const it of items) { it.node.removeAttribute('style'); it.pic.removeAttribute('style'); it.cap.removeAttribute('style'); it.vis = null; if (it.v) pause(it.v); }
    layout(true);
  }
  function layout(snap) {
    W = innerWidth; H = $('#work-view').clientHeight && view === 'field' ? $('#work-view').clientHeight : innerHeight;
    shown = items.filter((it) => !type || it.p.type === type);
    for (const it of items) { it.on = shown.includes(it); it.node.hidden = !it.on; }
    if (view === 'field') {
      const n = Math.ceil(shown.length / 2); section.style.height = `${H + n * STATION * H}px`;
      shown.forEach((it, i) => {
        const st = i >> 1, side = i % 2 ? 1 : -1, area = 0.128 * W * W; // every plate gets about the same area
        let w = Math.sqrt(area * it.r) * (0.92 + 0.12 * ((i * 7) % 3) / 2), h = w / it.r; const mh = H * 0.62; if (h > mh) { h = mh; w = h * it.r; } if (w > W * 0.42) { w = W * 0.42; h = w / it.r; }
        it.w = w; it.h = h; it.tz = -st * STEP - (side > 0 ? STEP * 0.42 : 0);
        it.tx = side * (W * 0.265 + (st % 2) * W * 0.02); it.ty = [-0.035, 0.075, 0.07, -0.05][i % 4] * H + H * 0.05; it.ry = -side * (9 + (i % 3) * 2);
        if (snap || it.vis === null) { it.x = it.tx; it.y = it.ty; it.z = it.tz; }
        it.node.style.width = `${w}px`; it.pic.style.height = `${h}px`; it.node.style.marginLeft = `${-w / 2}px`; it.node.style.marginTop = `${-h / 2}px`;
      });
    } else {
      section.style.height = '';
      spans(shown.map((it) => it.p)).forEach((n, i) => { const c = shown[i].node.classList; c.remove('s3', 's4', 's6', 's8', 's12'); c.add(`s${n}`); });
    }
    top = section.getBoundingClientRect().top + scrollY;
  }
  const span = () => Math.max(1, section.offsetHeight - H);
  const START = -230, end = () => (Math.ceil(shown.length / 2) - 1) * STEP + (shown.length % 2 ? 0 : STEP * 0.42) + 40; // camera range, in px of depth
  const camAt = (y) => lerp(START, end(), clamp((y - top) / span(), 0, 1));
  function goTo(it) { scrollTo(0, top + clamp((-it.tz - START) / (end() - START), 0, 1) * span()); }

  let last = 0;
  // y: smoothed scroll position. Returns how fast the field is moving, for the dust behind it.
  function tick(y, dt, ptr) {
    if (view !== 'field') return 0;
    if (y < top - H * 1.1 || y > top + span() + H * 1.1) { if (last !== -1) { for (const it of shown) if (it.v) pause(it.v); last = -1; } return 0; }
    last = 0; const cam = camAt(y), k = 1 - Math.exp(-dt * 6), px = ptr.x * -26, py = ptr.y * -14, h = 1 - smooth(cam, START + 60, START + 480);
    title.style.opacity = h.toFixed(3); title.style.visibility = h < 0.01 ? 'hidden' : '';
    for (const it of shown) {
      it.x += (it.tx - it.x) * k; it.y += (it.ty - it.y) * k; it.z += (it.tz - it.z) * k;
      const z = cam + it.z, vis = z > FAR && z < NEAR; if (vis !== it.vis) { it.vis = vis; it.node.style.visibility = vis ? '' : 'hidden'; }
      if (!vis) { if (it.v) pause(it.v); continue; }
      const depth = 1200 / (1200 - z), o = smooth(z, FAR, -900) * (1 - smooth(z, 230, NEAR)), turn = it.ry * clamp(1 - z / 1400, 0.4, 1.6);
      it.node.style.transform = `translate3d(${(it.x + px * depth).toFixed(1)}px,${(it.y + py * depth).toFixed(1)}px,${z.toFixed(1)}px) rotateY(${(turn + ptr.x * 2.2).toFixed(2)}deg) rotateX(${(-ptr.y * 1.4).toFixed(2)}deg)`;
      it.node.style.opacity = o.toFixed(3); it.cap.style.opacity = smooth(z, -780, -420).toFixed(3); it.node.style.zIndex = String(2000 + Math.round(z / 10)); it.node.style.pointerEvents = o > 0.45 ? '' : 'none';
      if (it.v) { if (z > -760 && z < 420) { if (it.v.paused) play(it.v); } else pause(it.v); }
    }
    return 1;
  }
  return { tick, layout, setView, get view() { return view; }, get top() { return top; }, start() { setView(wide.matches && live() ? 'field' : 'grid'); } };
}
