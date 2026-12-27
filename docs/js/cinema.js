// Cinematics: one clip per project. The names are the list, and the screen takes the shape of each clip.
import { CINEMATICS, PROJECTS } from './data.js';
import { $, $$, el, clip, play, pause, still } from './util.js';

// The list. index.html holds a copy of this markup (see tools/preview.ps1 -UpdateLists).
export const titles = () => CINEMATICS.map((c) => el('li', {}, el('a', { href: `media/film/${c.src}.mp4` }, c.name), el('span', { class: 'label' }, PROJECTS.find((p) => p.slug === c.project).place)));

export function initCinema({ open }) {
  const list = $('#reel'), box = $('#cine-box'), screen = $('#screen'), glow = $('#glow'), see = $('#cine-see'), hold = $('#cine-hold'), g = glow.getContext('2d', { alpha: false });
  if (list.textContent.replace(/\s/g, '') !== titles().map((n) => n.textContent).join('').replace(/\s/g, '')) list.replaceChildren(...titles()); // data.js has changed since the page was written
  let at = -1, near = false, held = false, wait = 0, count = 0;
  const items = $$('li', list).map((li, i) => {
    const c = CINEMATICS[i], a = $('a', li), v = clip(c.src, { loop: false, width: c.w, height: c.h }), take = el('div', { class: 'take' }, el('img', { src: `media/film/${c.poster || c.src}.webp`, alt: '', loading: 'lazy', decoding: 'async', width: c.w, height: c.h }), v);
    a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); clearTimeout(wait); pick(i); });
    a.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; clearTimeout(wait); wait = setTimeout(() => pick(i), 140); });
    a.addEventListener('pointerleave', () => clearTimeout(wait));
    a.addEventListener('focus', () => { if (a.matches(':focus-visible')) pick(i); });
    v.addEventListener('ended', () => { if (i === at && !held) pick((i + 1) % items.length); });
    screen.append(take); return { c, li, a, v, take };
  });
  // The screen is as large as its place allows, in the proportions of the clip.
  function shape() { const { c } = items[at], W = box.clientWidth, H = box.clientHeight, r = c.w / c.h, h = Math.min(H, W / r); screen.style.width = `${Math.round(h * r)}px`; screen.style.height = `${Math.round(h)}px`; }
  function pick(i) {
    if (i === at) return; const was = items[at];
    if (was) { pause(was.v); was.take.classList.remove('on'); was.a.removeAttribute('aria-current'); was.li.style.setProperty('--k', 0); }
    at = i; const it = items[i]; it.take.classList.add('on'); it.a.setAttribute('aria-current', 'true'); if (it.v.currentTime) it.v.currentTime = 0;
    see.href = `#work/${it.c.project}`; see.textContent = `See ${it.c.name} →`; shape(); run(); tint();
  }
  function run() { const v = items[at]?.v; if (!v) return; if (near && !held && !still.matches) play(v); else pause(v); }
  // The light of the film on the room: the clip drawn very small, then stretched behind everything.
  function tint() { const { v, take } = items[at], im = $('img', take), s = v.readyState > 1 ? v : im.complete && im.naturalWidth ? im : null; if (s) { g.globalAlpha = 0.2; g.drawImage(s, 0, 0, glow.width, glow.height); } }
  see.addEventListener('click', (e) => { e.preventDefault(); open(items[at].c.project, see); });
  hold.addEventListener('click', () => { held = !held; hold.textContent = held ? 'Play' : 'Pause'; run(); }); hold.hidden = still.matches;
  new IntersectionObserver(([e]) => { near = e.isIntersecting; run(); }, { threshold: 0.2 }).observe(box);
  g.fillStyle = '#0B0B0B'; g.fillRect(0, 0, glow.width, glow.height); pick(0);
  return { layout: shape, tick() { if (!near) return; const { v, li } = items[at]; if (v.duration) li.style.setProperty('--k', (v.currentTime / v.duration).toFixed(3)); if (++count % 6 === 0) tint(); } };
}
