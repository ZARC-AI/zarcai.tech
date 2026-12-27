// Project viewer: one full-screen strip of images and clips, with a shareable address (#work/<slug>).
import { PROJECTS, CINEMATICS } from './data.js';
import { $, $$, el, picture, tall, clamp, still } from './util.js';

export function initViewer() {
  const d = $('#viewer'), strip = $('#strip'), name = $('#v-name'), meta = $('#v-meta'), note = $('#v-note'), count = $('#v-count'), prev = $('#v-prev'), next = $('#v-next'), after = $('#v-project');
  let cur = null, back = null, pushed = false, seen, leaving = null; // leaving: the address is still on its way back
  const slugOf = () => (location.hash.match(/^#work\/([\w-]+)$/) || [])[1];

  function fill(p) {
    cur = p; name.textContent = p.name; meta.textContent = `${p.place} · ${p.type} · ${p.date}`; note.textContent = p.note; const cells = [], q = PROJECTS[(PROJECTS.indexOf(p) + 1) % PROJECTS.length];
    const cell = (r, node) => { const li = el('li', {}, node); li.style.setProperty('--r', r.toFixed(4)); cells.push(li); };
    const film = CINEMATICS.find((c) => c.project === p.slug) || p.film;
    p.images.slice(0, 1).forEach((im, i) => cell(im.w / im.h, picture(p.slug, i, im, sizes(im), { loading: 'eager', fetchpriority: 'high' })));
    if (film) cell(film.w / film.h, el('video', { src: `media/film/${film.src}.mp4`, poster: `media/film/${film.poster || film.src}.webp`, muted: true, loop: true, playsinline: true, preload: 'none', controls: true, width: film.w, height: film.h, 'aria-label': `Cinematic of ${p.name}` }));
    p.images.slice(1).forEach((im, i) => cell(im.w / im.h, picture(p.slug, i + 1, im, sizes(im))));
    strip.replaceChildren(...cells); strip.scrollLeft = 0; strip.scrollTop = 0; after.textContent = `Next: ${q.name}`; after.onclick = () => { history.replaceState(null, '', `#work/${q.slug}`); fill(q); strip.focus({ preventScroll: true }); };
    for (const v of $$('video', strip)) v.muted = true;
    seen?.disconnect(); seen = new IntersectionObserver((es) => { for (const { target: v, isIntersecting } of es) if (isIntersecting && !still.matches) v.play().catch(() => {}); else v.pause(); }, { root: strip, threshold: 0.55 });
    for (const v of $$('video', strip)) seen.observe(v); at();
  }
  const sizes = (im) => `(min-width: 760px) calc((100vh - 200px) * ${(im.w / im.h).toFixed(3)}), 100vw`;
  const cells = () => [...strip.children];
  const index = () => { const mid = strip.scrollLeft + strip.clientWidth / 2, x = cells().map((c) => Math.abs(c.offsetLeft - strip.offsetLeft + c.offsetWidth / 2 - mid)); if (strip.scrollLeft < 4) return 0; if (strip.scrollLeft > strip.scrollWidth - strip.clientWidth - 4) return x.length - 1; return x.indexOf(Math.min(...x)); };
  function at() { const n = strip.children.length, i = index(); count.textContent = `${i + 1} of ${n}`; prev.disabled = i === 0; next.disabled = i === n - 1; }
  function go(k) { const c = cells(), i = clamp(index() + k, 0, c.length - 1), t = c[i]; strip.scrollTo({ left: t.offsetLeft - strip.offsetLeft - (strip.clientWidth - t.offsetWidth) / 2, behavior: still.matches ? 'auto' : 'smooth' }); }
  prev.onclick = () => go(-1); next.onclick = () => go(1); strip.addEventListener('scroll', at, { passive: true });
  strip.addEventListener('wheel', (e) => { if (strip.scrollWidth > strip.clientWidth + 4 && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); strip.scrollLeft += e.deltaMode ? e.deltaY * 40 : e.deltaY; } }, { passive: false });
  d.addEventListener('keydown', (e) => { if (e.target.closest('video')) return; if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });

  function show(slug, opener) {
    const p = PROJECTS.find((x) => x.slug === slug); if (!p) return; if (leaving) { leaving.then(() => show(slug, opener)); return; } if (opener) back = opener;
    if (slugOf() !== slug) { history.pushState(null, '', `#work/${slug}`); pushed = true; }
    fill(p); if (!d.open) { d.showModal(); shown = true; document.documentElement.classList.add('viewing'); } strip.focus({ preventScroll: true });
  }
  let shown = false;
  function hide() { if (d.open) d.close(); done(); }
  d.addEventListener('close', () => { if (!d.open) done(); }); // Escape comes this way
  function done() {
    if (!shown) return; shown = false; seen?.disconnect(); strip.replaceChildren(); document.documentElement.classList.remove('viewing'); if (slugOf()) { if (pushed) { leaving = new Promise((r) => { addEventListener('popstate', () => { leaving = null; r(); }, { once: true }); }); history.back(); } else history.replaceState(null, '', location.pathname + location.search); } pushed = false; back?.focus({ preventScroll: true }); back = null;
  }
  $('[data-close]', d).onclick = hide;
  addEventListener('popstate', () => { const s = slugOf(); if (s) show(s); else hide(); });
  if (slugOf()) show(slugOf());
  return { open: show, get isOpen() { return d.open; } };
}
