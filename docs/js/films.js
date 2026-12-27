// Films: a curved wall of screens in a native sideways scroller. The front screen plays.
import { FILMS } from './data.js';
import { $, el, clip, play, pause, clamp, still } from './util.js';

export function initFilms({ open }) {
  const reel = $('#reel'), wall = $('#wall'), now = $('#now'), prev = $('#prev'), next = $('#next');
  reel.replaceChildren(); // the plain list for visitors without scripts
  const items = FILMS.map((f, i) => {
    const v = clip(f.src), b = el('button', { class: 'screen', type: 'button', 'aria-label': `${f.name}, ${f.shot}` }, el('img', { src: `media/film/${f.poster || f.src}.webp`, alt: '', loading: i < 4 ? 'eager' : 'lazy', decoding: 'async', width: 960, height: 540, draggable: 'false' }), v), li = el('li', {}, b);
    b.addEventListener('click', () => { if (moved) return; if (i !== at) go(i); else if (v.paused) play(v); else v.pause(); });
    b.addEventListener('focus', () => { if (i !== at && b.matches(':focus-visible')) go(i); }); // Tab brings a film to the front
    reel.append(li); return { f, li, b, v };
  });
  let at = -1, near = false, w = 1, dirty = true, moved = false;
  const go = (i) => reel.scrollTo({ left: clamp(i, 0, items.length - 1) * w, behavior: still.matches ? 'auto' : 'smooth' });
  prev.addEventListener('click', () => go(at - 1)); next.addEventListener('click', () => go(at + 1));
  reel.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const i = clamp(at + d, 0, items.length - 1); go(i); if (e.target !== reel) items[i].b.focus({ preventScroll: true }); });
  reel.addEventListener('scroll', () => { dirty = true; }, { passive: true });

  // drag with a mouse; touch already scrolls
  let from = null; reel.addEventListener('pointerdown', (e) => { moved = false; if (e.pointerType === 'mouse' && e.button === 0) from = { x: e.clientX, s: reel.scrollLeft }; });
  addEventListener('pointermove', (e) => { if (!from) return; const d = e.clientX - from.x; if (Math.abs(d) > 6) { moved = true; reel.classList.add('drag'); } if (moved) reel.scrollLeft = from.s - d * 1.4; });
  addEventListener('pointerup', () => { if (!from) return; from = null; if (moved) { const i = Math.round(reel.scrollLeft / w); go(i); setTimeout(() => { reel.classList.remove('drag'); moved = false; }, 420); } });

  function front(i) {
    if (i === at) return; if (items[at]) pause(items[at].v); at = i; const { f, v } = items[i];
    now.replaceChildren(el('b', {}, f.name), ` ${f.shot}, ${f.secs} s `, link(f)); prev.disabled = i === 0; next.disabled = i === items.length - 1;
    items.forEach((it, k) => it.b.setAttribute('aria-current', String(k === i))); if (near && !still.matches) play(v);
  }
  function link(f) { const a = el('a', { class: 'text', href: `#work/${f.project}` }, 'See the project'); a.addEventListener('click', (e) => { e.preventDefault(); open(f.project, a); }); return a; }
  new IntersectionObserver(([e]) => { near = e.isIntersecting; if (items[at]) near && !still.matches ? play(items[at].v) : pause(items[at].v); dirty = true; }, { threshold: 0.25 }).observe(wall);

  function layout() { const i = at < 0 ? 1 : at, was = w; w = items[0].li.offsetWidth || 1; if (w !== was) reel.scrollTo({ left: i * w, behavior: 'instant' }); dirty = true; }
  // Each screen sits on the inside of a cylinder: same arc length as its place in the scroller.
  function tick() {
    if (!dirty) return; dirty = false; const s = reel.scrollLeft, th = still.matches ? 0 : 0.5, r = th ? w / th : 0; front(clamp(Math.round(s / w), 0, items.length - 1));
    items.forEach(({ b }, i) => {
      const d = i - s / w; if (Math.abs(d) > 2.4) { b.style.visibility = 'hidden'; return; } b.style.visibility = '';
      if (!th) { b.style.transform = ''; return; }
      const a = d * th, x = r * Math.sin(a) - d * w, z = r * (1 - Math.cos(a)) - w * 0.04;
      b.style.transform = `perspective(${(w * 2.3).toFixed(0)}px) translate3d(${x.toFixed(1)}px,0,${z.toFixed(1)}px) rotateY(${(-a * 57.2958).toFixed(2)}deg)`;
      b.style.opacity = (1 - clamp(Math.abs(d) - 0.35, 0, 1) * 0.55).toFixed(3);
    });
  }
  layout(); tick(); return { tick, layout };
}
