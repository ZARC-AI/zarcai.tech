// Stage: one full-screen WebGL2 canvas that draws every formation of points on the site and
// the depth-displaced renders they resolve into. No libraries.
import { RECIPES, makeRank, PIVOT, clamp, lerp } from './scans.js';
import { noiseForm } from './forms.js';

const VS_POINTS = `#version 300 es
precision highp float;
layout(location=0) in vec4 aFrom; layout(location=1) in vec4 aTo;
layout(location=2) in vec2 aUvFrom; layout(location=3) in vec2 aUvTo;
layout(location=4) in vec4 aSeed;
uniform mat4 uView, uProj;
uniform vec2 uRes; uniform float uTime, uMix, uSwirl, uSize, uAlpha, uFocus, uDof, uDrift, uDpr;
uniform vec2 uColor; uniform vec3 uMouse; uniform vec2 uSweep; uniform vec2 uFog; uniform vec4 uTunnel; uniform vec4 uQuiet; uniform float uQuietK;
uniform sampler2D uTexFrom, uTexTo;
out vec3 vCol; out float vA;
void main(){
  float t = clamp(uMix * 1.5 - aSeed.x * .5, 0., 1.); t = t * t * (3. - 2. * t);
  vec3 p = mix(aFrom.xyz, aTo.xyz, t);
  float mid = sin(t * 3.14159265);
  vec3 q = p * .33 + uTime * .12 + aSeed.y * 1.4;
  p += vec3(sin(q.y * 1.9 + q.z), sin(q.z * 1.7 + q.x * 1.3), sin(q.x * 1.5 + q.y)) * uSwirl * mid * (.35 + aSeed.z);
  p += vec3(sin(uTime * .55 + aSeed.y * 40.), cos(uTime * .47 + aSeed.z * 40.), sin(uTime * .39 + aSeed.w * 40.)) * uDrift * (.3 - p.z * .07);
  if (uTunnel.x > 0.) { // endless field: wrap depth so points stream past as the page scrolls
    float z = mod(p.z + uTunnel.y, uTunnel.z) - uTunnel.z; p.z = mix(p.z, z, uTunnel.x);
  }
  vec4 v = uView * vec4(p, 1.); vec4 c = uProj * v; float d = max(.05, -v.z);
  vec2 ndc = c.xy / max(.0001, c.w), md = (ndc - uMouse.xy) * vec2(uRes.x / uRes.y, 1.);
  float near = exp(-dot(md, md) * 16.) * uMouse.z;
  c.xy += normalize(md + 1e-5) / vec2(uRes.x / uRes.y, 1.) * near * .045 * c.w;
  float coc = abs(d - uFocus) / d * uDof;
  float b = mix(aFrom.w, aTo.w, t);
  float pulse = exp(-pow((d - uSweep.x) * .9, 2.)) * uSweep.y;
  gl_Position = c;
  gl_PointSize = clamp((uSize * (.72 + aSeed.w * .7) * clamp(PIVOTF / d, .5, 2.4) + coc + near * 1.2) * uDpr * uRes.y / (900. * uDpr), uDpr * .9, 26. * uDpr);
  vec3 ink = vec3(.953, .949, .933);
  vec3 cf = mix(ink, texture(uTexFrom, aUvFrom).rgb * 1.25 + .03, uColor.x), ct = mix(ink, texture(uTexTo, aUvTo).rgb * 1.25 + .03, uColor.y);
  vCol = mix(cf, ct, t);
  float fog = 1. - smoothstep(uFog.x, uFog.y, d);
  vA = uAlpha * (b * (1. + pulse * 1.6) + near * .5) * fog * smoothstep(.05, .9, d) / (1. + coc * coc * .55) * (1. + mid * .25);
  vec2 qd = max(max(uQuiet.xy - ndc, ndc - uQuiet.zw), 0.) * vec2(uRes.x / uRes.y, 1.); // points stand back from the words
  vA *= 1. - uQuietK * exp(-dot(qd, qd) * 26.);
}`.replace('PIVOTF', PIVOT.toFixed(1));

const FS_POINTS = `#version 300 es
precision highp float; in vec3 vCol; in float vA; out vec4 o;
void main(){ vec2 q = gl_PointCoord - .5; float r = dot(q, q) * 4.; float a = vA * smoothstep(1., .25, r); if (a < .004) discard; o = vec4(vCol * a, a); }`;

const VS_PHOTO = `#version 300 es
precision highp float; layout(location=0) in vec2 aUv;
uniform mat4 uView, uProj; uniform sampler2D uDepth; uniform vec2 uTan; uniform float uFlat; out vec2 vUv;
void main(){ vUv = aUv; float z = mix(texture(uDepth, aUv).r, 10., uFlat);
  vec3 p = vec3((aUv.x - .5) * 2. * uTan.x * z, (.5 - aUv.y) * 2. * uTan.y * z, -z); gl_Position = uProj * uView * vec4(p, 1.); }`;

const FS_PHOTO = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;
uniform sampler2D uPhoto, uModel; uniform vec2 uAspect, uCenter; uniform float uReveal, uTime, uWipe, uHasModel, uDim, uModelIn; uniform vec4 uLens;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
vec3 xray(vec2 uv){ float l = dot(texture(uModel, uv).rgb, vec3(.299, .587, .114)); float v = clamp((.93 - l) * 1.5, 0., 1.); v = pow(v, .82); return mix(vec3(.055), vec3(.953, .949, .933), v); }
void main(){
  vec2 a = uAspect; float dist = length((vUv - uCenter) * a) / 1.15;
  float f = n(vUv * a * 7.) * .6 + n(vUv * a * 23.) * .4;
  float m = smoothstep(0., .2, uReveal * 1.42 - (dist * .55 + f * .5) );
  if (m <= .002) discard;
  // the image arrives coarse, then sharpens: blocks shrink as the reveal passes
  float cells = mix(34., 700., m * m * m); vec2 uv = m > .97 ? vUv : (floor(vUv * a * cells) + .5) / (a * cells);
  vec3 photo = texture(uPhoto, uv).rgb, col = photo;
  if (uHasModel > .5) {
    vec3 x = xray(uv); vec2 fc = gl_FragCoord.xy; float w = step(fc.x, uWipe);
    float inLens = step(uLens.x, fc.x) * step(fc.x, uLens.z) * step(uLens.y, fc.y) * step(fc.y, uLens.w);
    col = mix(x, photo, w * (1. - inLens)); 
  }
  float edge = (1. - m) * smoothstep(.0, .3, m);
  col = col * uDim + edge * .22; o = vec4(col * m, m);
}`;

const perspective = (tanV, asp, shiftX, shiftY, near, far) => {
  const f = 1 / tanV;
  return new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, -shiftX, -shiftY, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]);
};
// Orbit about the pivot at (0, cy, -PIVOT), then move the camera by (tx, ty, tz).
const orbit = ({ yaw = 0, pitch = 0, dolly = 0, tx = 0, ty = 0, cy = 0 }) => {
  const cy1 = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const r = [cy1, sp * sy, -cp * sy, 0, cp, sp, sy, -sp * cy1, cp * cy1]; // column-major 3x3
  const px = 0, py = cy, pz = -PIVOT; // rotate about the pivot
  const x = px - (r[0] * px + r[3] * py + r[6] * pz) - tx, y = py - (r[1] * px + r[4] * py + r[7] * pz) - ty, z = pz - (r[2] * px + r[5] * py + r[8] * pz) - dolly;
  return new Float32Array([r[0], r[1], r[2], 0, r[3], r[4], r[5], 0, r[6], r[7], r[8], 0, x, y, z, 1]);
};

export class Stage {
  constructor(canvas, { count, dprMax }) {
    this.canvas = canvas; this.count = count; this.dprMax = dprMax;
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('WebGL2 is not available');
    this.gl = gl; this.forms = {}; this.tex = {}; this.rank = makeRank(count);
    this.pPoints = this.program(VS_POINTS, FS_POINTS); this.pPhoto = this.program(VS_PHOTO, FS_PHOTO);
    this.blank = this.solid();
    const seed = new Float32Array(count * 4); for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
    this.seed = this.buffer(seed); this.zeroUv = this.buffer(new Float32Array(count * 2));
    this.vao = gl.createVertexArray(); this.buildGrid(200, 112);
    this.addForm('noise', noiseForm(count, this.rank));
    this.worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); this.jobs = new Map(); this.jobId = 0;
    this.worker.onmessage = ({ data }) => { const j = this.jobs.get(data.id); this.jobs.delete(data.id); data.error ? j.reject(new Error(data.error)) : j.resolve(data); };
    this.worker.onerror = (e) => { this.dead = new Error(e.message || 'the scan worker could not start'); for (const j of this.jobs.values()) j.reject(this.dead); this.jobs.clear(); };
    this.worker.postMessage({ kind: 'rank', rank: this.rank });
    this.lost = false; canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    this.resize();
  }
  program(vs, fs) {
    const gl = this.gl, mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
    return { p, u };
  }
  buffer(data) { const gl = this.gl, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }
  solid() { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); return t; }
  buildGrid(nx, ny) {
    const gl = this.gl, v = new Float32Array((nx + 1) * (ny + 1) * 2), ix = new Uint32Array(nx * ny * 6); let o = 0;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { v[o++] = i / nx; v[o++] = j / ny; }
    o = 0; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.set([a, b, a + 1, a + 1, b, b + 1], o); o += 6; }
    this.gridVao = gl.createVertexArray(); gl.bindVertexArray(this.gridVao); this.buffer(v); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); this.gridCount = ix.length; gl.bindVertexArray(null);
  }
  addForm(name, { pos, uv }) { this.forms[name] = { pos: this.buffer(pos), uv: uv ? this.buffer(uv) : this.zeroUv }; }
  texture(source, mip) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, source);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  }
  job(msg) { if (this.dead) return Promise.reject(this.dead); const id = ++this.jobId; return new Promise((resolve, reject) => { this.jobs.set(id, { resolve, reject }); this.worker.postMessage({ ...msg, id, count: this.count }); }); }
  // Geometry formations: 'mark', 'dust', 'core'.
  async loadForm(name) { if (!this.forms[name]) this.addForm(name, await this.job({ kind: 'form', name })); }
  // A scan: the survey image makes the points; `photo` is what they resolve into (a small
  // version first, the full render later through setPhoto).
  async loadScan(name, surveyUrl, photo) {
    const s = await this.job({ kind: 'scan', name, url: new URL(surveyUrl, document.baseURI).href }), gl = this.gl; this.addForm(name, s);
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, s.dw, s.dh, 0, gl.RED, gl.FLOAT, s.depth);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.tex[name] = { photo: this.texture(photo), depth: t, recipe: RECIPES[name], full: false };
  }
  setPhoto(name, img, key = 'photo') { const t = this.tex[name]; if (!t) return; const old = t[key]; t[key] = this.texture(img, true); if (key === 'photo') t.full = true; if (old) this.gl.deleteTexture(old); }

  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight, dpr = Math.min(devicePixelRatio || 1, this.dprMax);
    this.w = w; this.h = h; this.dpr = dpr; this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
  }
  // Fits a render to the window like object-fit: cover, keeping its focus point in view.
  frame(recipe, zoom = 1.06) {
    const asp = this.w / this.h, a = recipe ? recipe.aspect : asp, base = recipe ? recipe.tanV : 0.4;
    const tanV = (asp >= a ? base * a / asp : base) / zoom;
    const ex = base * a / (tanV * asp), ey = base / tanV, [fx, fy] = recipe ? recipe.focus : [0, 0];
    const mx = Math.max(0, ex - 1.045), my = Math.max(0, ey - 1.045), sx = clamp(-fx * ex, -mx, mx), sy = clamp(fy * ey, -my, my);
    return { tanV, asp, sx, sy, ex, ey };
  }
  // Where the image sits in the window, in CSS pixels (to line a <video> up with the canvas).
  imageRect(recipe, zoom, shiftX = 0, shiftY = 0) { const f = this.frame(recipe, zoom); const w = f.ex * this.w, h = f.ey * this.h; return { left: (this.w - w) / 2 + (f.sx + shiftX) * this.w / 2, top: (this.h - h) / 2 - (f.sy + shiftY) * this.h / 2, width: w, height: h }; }

  render(s) {
    if (this.lost) return; const gl = this.gl, F = this.forms;
    const ra = this.tex[s.sceneA]?.recipe, rb = this.tex[s.sceneB]?.recipe, fa = this.frame(ra, s.zoom), fb = this.frame(rb, s.zoom), k = s.frameMix ?? 0;
    const L = (n) => lerp(fa[n], fb[n], k); const proj = perspective(L('tanV'), fa.asp, L('sx') + (s.shiftX || 0), L('sy') + (s.shiftY || 0), 0.05, 400), view = orbit(s.cam);
    this.lastProj = proj; this.lastView = view;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.clearColor(0.0431, 0.0431, 0.0431, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND);
    for (const ph of s.photos || []) {
      const t = this.tex[ph.name]; if (!t || ph.reveal <= 0.001) continue; const { p, u } = this.pPhoto; gl.useProgram(p);
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniformMatrix4fv(u.uView, false, view); gl.uniformMatrix4fv(u.uProj, false, proj);
      const bind = (i, tx, loc) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tx); gl.uniform1i(loc, i); };
      bind(0, t.depth, u.uDepth); bind(1, t.photo, u.uPhoto); bind(2, t.model || this.blank, u.uModel);
      const r = t.recipe; gl.uniform2f(u.uTan, r.tanV * r.aspect, r.tanV); gl.uniform1f(u.uFlat, r.flat ? 1 : 0); gl.uniform2f(u.uAspect, r.aspect, 1);
      gl.uniform2f(u.uCenter, 0.5 + r.focus[0] / 2, 0.5 - r.focus[1] / 2); gl.uniform1f(u.uReveal, ph.reveal); gl.uniform1f(u.uTime, s.time);
      gl.uniform1f(u.uHasModel, t.model ? 1 : 0); gl.uniform1f(u.uWipe, (ph.wipe ?? 1) * this.canvas.width + (ph.wipe === undefined || ph.wipe >= 1 ? 2 : 0)); gl.uniform1f(u.uDim, ph.dim ?? 1);
      const l = ph.lens, q = this.canvas.width / this.w; gl.uniform4f(u.uLens, l ? l[0] * q : 1, l ? this.canvas.height - l[3] * q : 1, l ? l[2] * q : 0, l ? this.canvas.height - l[1] * q : 0); // lens: CSS pixels, left, top, right, bottom
      gl.bindVertexArray(this.gridVao); gl.drawElements(gl.TRIANGLES, this.gridCount, gl.UNSIGNED_INT, 0);
    }
    if ((s.alpha ?? 1) > 0.004) {
      const a = F[s.from] || F.noise, b = F[s.to] || a, { p, u } = this.pPoints; gl.useProgram(p); gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE);
      gl.bindVertexArray(this.vao);
      const at = (loc, buf, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); };
      at(0, a.pos, 4); at(1, b.pos, 4); at(2, a.uv, 2); at(3, b.uv, 2); at(4, this.seed, 4);
      gl.uniformMatrix4fv(u.uView, false, view); gl.uniformMatrix4fv(u.uProj, false, proj);
      gl.uniform2f(u.uRes, this.canvas.width, this.canvas.height); gl.uniform1f(u.uDpr, this.dpr); gl.uniform1f(u.uTime, s.time); gl.uniform1f(u.uMix, s.mix ?? 0);
      gl.uniform1f(u.uSwirl, s.swirl ?? 1.4); gl.uniform1f(u.uSize, s.size ?? 1.5); gl.uniform1f(u.uAlpha, s.alpha ?? 1); gl.uniform1f(u.uFocus, s.focus ?? PIVOT); gl.uniform1f(u.uDof, s.dof ?? 1.2); gl.uniform1f(u.uDrift, s.drift ?? 0.02);
      gl.uniform2f(u.uColor, s.colorFrom ?? 0, s.colorTo ?? 0); gl.uniform3f(u.uMouse, ...(s.mouse || [9, 9, 0])); gl.uniform2f(u.uSweep, ...(s.sweep || [0, 0])); gl.uniform2f(u.uFog, ...(s.fog || [40, 110])); gl.uniform4f(u.uTunnel, ...(s.tunnel || [0, 0, 1, 0])); gl.uniform4f(u.uQuiet, ...(s.quiet || [9, 9, 9, 9])); gl.uniform1f(u.uQuietK, s.quietK || 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex[s.from]?.photo || this.blank); gl.uniform1i(u.uTexFrom, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tex[s.to]?.photo || this.blank); gl.uniform1i(u.uTexTo, 1);
      gl.drawArrays(gl.POINTS, 0, Math.min(this.count, s.draw ?? this.count));
    }
    gl.bindVertexArray(null);
  }
  // World point -> CSS pixels, for labels that follow the scene.
  project(x, y, z) {
    const v = this.lastView, p = this.lastProj; if (!v) return null;
    const a = v[0] * x + v[4] * y + v[8] * z + v[12], b = v[1] * x + v[5] * y + v[9] * z + v[13], c = v[2] * x + v[6] * y + v[10] * z + v[14];
    const cx = p[0] * a + p[8] * c, cy = p[5] * b + p[9] * c, w = -c; if (w <= 0) return null;
    return { x: (cx / w * 0.5 + 0.5) * this.w, y: (0.5 - cy / w * 0.5) * this.h, d: w };
  }
}
export { RECIPES, PIVOT, clamp, lerp };
