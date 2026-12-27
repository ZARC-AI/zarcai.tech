// Builds point formations off the main thread, so the page never stalls while a scan is made.
import { buildScan } from './scans.js';
import { FORMS } from './forms.js';
let rank;
onmessage = async ({ data }) => {
  const { id, kind, name, count, url } = data;
  try {
    if (kind === 'rank') { rank = data.rank; return; }
    if (kind === 'form') { const f = FORMS[name](count, rank); postMessage({ id, ...f }, [f.pos.buffer]); return; }
    const blob = await (await fetch(url)).blob(), img = await createImageBitmap(blob);
    const s = buildScan(name, img, count, rank); img.close();
    postMessage({ id, ...s }, [s.pos.buffer, s.uv.buffer, s.depth.buffer]);
  } catch (e) { postMessage({ id, error: String(e) }); }
};
