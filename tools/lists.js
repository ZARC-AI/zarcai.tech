// Used by preview.ps1 -UpdateLists: the site's lists as plain HTML, made from docs/js/data.js.
import { FILMS, APPS, TOOLS } from '/js/data.js';
import { plates } from '/js/work.js';
import { tool } from '/js/tools.js';
import { el } from '/js/util.js';

const film = (f) => el('li', {}, el('a', { class: 'screen', href: `media/film/${f.src}.mp4`, 'aria-label': `${f.name}, ${f.shot}` }, el('img', { src: `media/film/${f.poster || f.src}.webp`, alt: '', loading: 'lazy', width: 960, height: 540 })));
const lines = (nodes) => nodes.map((n) => n.outerHTML);
const lists = {
  work: lines(plates()),
  films: lines(FILMS.map(film)),
  apps: ['<ul>', ...lines(APPS.map((a) => el('li', {}, el('b', {}, `${a.name} ${a.versions}`), a.ask))), '</ul>'],
  tools: lines(TOOLS.map(tool))
};
document.body.dataset.lists = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(lists))));
