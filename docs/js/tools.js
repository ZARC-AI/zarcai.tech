// Tools: the Bridge's six applications around a core of points, an example request for each, and the download.
import { APPS, TOOLS, BRIDGE, EMAIL } from './data.js';
import { $, $$, el, still } from './util.js';
import { nodeAt } from './forms.js';

// One entry under "More tools": a link when it has an address, otherwise an email.
export const tool = (t) => el('li', {}, el('h3', {}, t.name), el('p', {}, t.note), t.href ? el('a', { class: 'text', href: t.href }, t.status) : el('a', { class: 'text', href: `mailto:${EMAIL}?subject=${encodeURIComponent(t.mail)}` }, 'Ask about early access'));

export function initTools() {
  const box = $('#core'), nodes = $('#nodes'), ask = $('#ask'); let at = 0, timer, visible = false, touched = false, size = [];
  const btns = APPS.map((a, i) => el('button', { type: 'button', role: 'tab', id: `tab-${a.id}`, 'aria-controls': 'ask', 'aria-selected': String(i === 0), tabindex: i ? '-1' : '0' }, a.name));
  nodes.replaceChildren(...btns); const packet = el('i', { class: 'packet', 'aria-hidden': 'true' }); box.append(packet);
  btns.forEach((b, i) => b.addEventListener('click', () => { touched = true; pick(i); }));
  nodes.addEventListener('keydown', (e) => { const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!k) return; e.preventDefault(); touched = true; const i = (at + k + APPS.length) % APPS.length; pick(i); btns[i].focus(); });

  function pick(i) {
    at = i; const a = APPS[i]; btns.forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; }); ask.setAttribute('aria-labelledby', `tab-${a.id}`);
    const calls = a.steps.map(([t, d]) => el('li', {}, el('code', {}, t), el('span', {}, d)));
    ask.replaceChildren(
      el('div', { class: 'said' }, el('p', { class: 'label' }, 'Example request'), el('p', { class: 'q' }, a.ask), el('p', { class: 'data' }, `${a.name} ${a.versions}`, el('br'), a.lang)),
      el('ul', { class: 'calls' }, ...calls),
      el('div', { class: 'all' }, el('b', {}, `All ${a.tools.length} ${a.name} tools: `), a.tools.map((t) => `${a.id}_${t}`).join(', ')));
    run(calls);
  }
  function run(calls) { clearTimeout(timer); if (still.matches || !visible) { calls.forEach((c) => c.classList.add('on')); return; } let k = 0; const step = () => { if (k < calls.length) { calls[k++].classList.add('on'); send(); timer = setTimeout(step, 850); } }; timer = setTimeout(step, 250); }
  let place = null;
  function send() { if (!place) return; const [x, y] = place[at], c = box.clientWidth / 2; packet.animate([{ transform: `translate(${c}px,${c}px)`, opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.85 }, { transform: `translate(${x}px,${y}px)`, opacity: 0 }], { duration: 760, easing: 'cubic-bezier(.4,0,.2,1)' }); }
  new IntersectionObserver(([e]) => { const was = visible; visible = e.isIntersecting; if (visible && !was) run($$('.calls li', ask).map((c) => { c.classList.remove('on'); return c; })); }, { threshold: 0.3 }).observe(ask);

  // Labels follow the points: outside each node, away from the core. They show once the points have settled (show: 0 to 1).
  function tick(stage, show) {
    nodes.style.opacity = show.toFixed(3); nodes.style.pointerEvents = show < 0.5 ? 'none' : '';
    const r = box.getBoundingClientRect(); if (r.bottom < -80 || r.top > innerHeight + 80) return; if (!size.length) size = btns.map((b) => [b.offsetWidth, b.offsetHeight]);
    place = btns.map((b, i) => {
      const p = stage.project(...nodeAt(i)); if (!p) return [0, 0]; const x = p.x - r.left, y = p.y - r.top, [w, h] = size[i], c = r.width / 2, R = r.width * 0.062, up = i === 0 || i === 3;
      let lx = up ? x - w / 2 : x > c ? x - w / 2 : x - w / 2, ly = y > c ? y + R : y - R - h; lx = Math.min(r.width - w + 12, Math.max(-12, lx));
      b.style.transform = `translate(${lx.toFixed(1)}px,${ly.toFixed(1)}px)`; return [x, y];
    });
  }

  const mb = `${Math.round(BRIDGE.bytes / 1e6)} MB`;
  const version = `Version ${BRIDGE.version}, ${mb}.`; for (const n of $$('[data-version]')) if (n.textContent !== version) n.textContent = version;
  for (const n of $$('[data-download]')) { n.href = BRIDGE.url; n.addEventListener('click', () => $('#get-note').replaceChildren('Your download has started. Next, the ', el('a', { class: 'text', href: 'bridge/#install' }, 'four install steps'), '.')); }
  for (const n of $$('[data-sha]')) n.textContent = BRIDGE.sha256;
  $('#tool-list').replaceChildren(...TOOLS.map(tool));
  pick(0); return { tick, resize() { size = []; } };
}
