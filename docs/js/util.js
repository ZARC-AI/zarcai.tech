export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// el('a', { class: 'x', href: '#' }, child, 'text')
export function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v);
  e.append(...kids.filter((k) => k != null)); return e;
}
export const still = matchMedia('(prefers-reduced-motion: reduce)');
// Image paths and srcset for one project image.
export const tall = (im) => im.h > im.w * 1.02;
export const widths = (im) => (tall(im) ? [480, 960, 1600] : [640, 1280, 2200]);
export const src = (slug, i, w) => `media/work/${slug}/${String(i + 1).padStart(2, '0')}-${w}.webp`;
export function picture(slug, i, im, sizes, attrs = {}) {
  const w = widths(im);
  return el('img', { alt: im.alt, width: im.w, height: im.h, sizes, srcset: w.map((x) => `${src(slug, i, x)} ${x}w`).join(', '), src: src(slug, i, w[1]), decoding: 'async', loading: 'lazy', ...attrs });
}
// Muted looping clips that load only when asked to play.
export function clip(name, attrs = {}) { const v = el('video', { muted: true, loop: true, playsinline: true, preload: 'none', 'aria-hidden': 'true', tabindex: '-1', ...attrs }); v.muted = true; v.dataset.src = `media/film/${name}.mp4`; return v; }
export function play(v) { if (!v.src) v.src = v.dataset.src; const p = v.play(); if (p) p.then(() => v.classList.add('on'), () => {}); }
export function pause(v) { if (!v.paused) v.pause(); v.classList.remove('on'); }
// Jump to a place in the page with a short cross-fade: long smooth scrolls would race through every scene.
export function cut(go) { if (document.startViewTransition && !still.matches) document.startViewTransition(go); else go(); }
