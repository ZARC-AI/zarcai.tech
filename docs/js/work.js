// Work: rows of projects, edge to edge. In each row the one you point at opens and the others make room.
import { PROJECTS, TYPES } from './data.js';
import { $, $$, el, picture, tall, cut } from './util.js';

// How many projects stand side by side: rows of four, and no last row of one after a full row.
export function rows(n) { const out = []; while (n > 0) { const k = n === 5 ? 3 : Math.min(4, n); out.push(k); n -= k; } return out; }
const plate = (p) => {
  const im = p.images[0], t = tall(im);
  return el('li', { class: `plate${t ? ' tall' : ''}`, 'data-slug': p.slug }, el('a', { href: `media/work/${p.slug}/01-${t ? 1600 : 2200}.webp` },
    picture(p.slug, 0, im, t ? '(min-width: 900px) 34vw, 50vw' : '(min-width: 900px) 72vw, 100vw'), el('span', { class: 'cap' }, el('b', {}, p.name), el('span', { class: 'label' }, p.place))));
};
const lay = (items) => { let i = 0; return rows(items.length).map((n) => el('ul', { class: 'row' }, ...items.slice(i, i += n))); };
// The rows. index.html holds a copy of this markup (see tools/preview.ps1 -UpdateLists).
export const plates = () => lay(PROJECTS.map(plate));

export function initWork({ open }) {
  const wall = $('#plates'), filters = $('#filters'), section = $('#work'); let type = '';
  if ($$('.plate', wall).map((p) => p.dataset.slug + $('.label', p).textContent).join() !== PROJECTS.map((p) => p.slug + p.place).join()) wall.replaceChildren(...plates()); // data.js has changed since the page was written
  const items = $$('.plate', wall);
  items.forEach((node, i) => { const a = $('a', node); a.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); open(PROJECTS[i].slug, a); }); });
  const btn = (label, n, value) => el('button', { type: 'button', 'data-type': value, 'aria-pressed': String(value === type) }, label, el('sup', {}, String(n)));
  filters.append(btn('All', PROJECTS.length, ''), ...TYPES.map((t) => btn(t, PROJECTS.filter((p) => p.type === t).length, t)));
  filters.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.dataset.type === type) return; type = b.dataset.type; for (const x of filters.children) x.setAttribute('aria-pressed', String(x === b));
    cut(() => { wall.replaceChildren(...lay(items.filter((_, i) => !type || PROJECTS[i].type === type))); const { top } = section.getBoundingClientRect(); if (top < 0) scrollBy({ top, behavior: 'instant' }); });
  });
}
