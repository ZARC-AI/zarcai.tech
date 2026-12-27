// Instagram: the newest posts as small pictures, each a link to its post.
import { POSTS } from './data.js';
import { $, $$, el } from './util.js';

// The row. index.html holds a copy of this markup (see tools/preview.ps1 -UpdateLists).
const address = (p) => `https://www.instagram.com/${p.p ? 'p' : 'reel'}/${p.id}/`;
export const thumbs = () => POSTS.map((p) => el('li', {}, el('a', { href: address(p), target: '_blank', rel: 'noopener' }, el('img', { src: `media/ig/${p.id}.webp`, alt: `${p.alt}, on Instagram`, width: 320, height: 400, loading: 'lazy', decoding: 'async' }))));
export function initPosts() { const list = $('#posts'); if ($$('a', list).map((a) => a.getAttribute('href')).join() !== POSTS.map(address).join()) list.replaceChildren(...thumbs()); }
