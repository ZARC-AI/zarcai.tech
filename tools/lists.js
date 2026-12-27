// Used by preview.ps1 -UpdateLists: the site's lists as plain HTML, made from docs/js/data.js.
import { APPS, TOOLS } from '/js/data.js';
import { plates } from '/js/work.js';
import { titles } from '/js/cinema.js';
import { thumbs } from '/js/posts.js';
import { tool } from '/js/tools.js';
import { el } from '/js/util.js';

const lines = (nodes) => nodes.map((n) => n.outerHTML);
const lists = {
  work: lines(plates()),
  cinema: lines(titles()),
  posts: lines(thumbs()),
  apps: ['<ul>', ...lines(APPS.map((a) => el('li', {}, el('b', {}, `${a.name} ${a.versions}`), a.ask))), '</ul>'],
  tools: lines(TOOLS.map(tool))
};
document.body.dataset.lists = btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(lists))));
