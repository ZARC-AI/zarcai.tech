// Stage: one full-screen WebGL2 canvas behind the page. No libraries. It draws
//   the lake pavilion as a living picture (moving water, mist) that can also be its own drawing,
//   the name standing in that valley as letters of light, mirrored in the lake,
//   line models that build themselves, the render they turn into, and
//   fields of points that carry one scene into the next.
import { RECIPES, makeRank, PIVOT, clamp, lerp } from './scans.js';
import { noiseForm } from './forms.js';

const NOISE = `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + 1.), f.x), f.y); }
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 4; i++) { s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }`;

/* points */
const VS_POINTS = `#version 300 es
precision highp float;
layout(location=0) in vec4 aFrom; layout(location=1) in vec4 aTo; layout(location=2) in vec2 aUvFrom; layout(location=3) in vec2 aUvTo; layout(location=4) in vec4 aSeed;
uniform mat4 uView, uProj; uniform vec2 uRes, uColor, uFog; uniform vec3 uMouse;
uniform float uTime, uMix, uSwirl, uSize, uAlpha, uDof, uDrift, uDpr;
uniform sampler2D uTexFrom, uTexTo; uniform vec4 uQuiet; uniform vec2 uSweep; uniform float uQuietK; out vec3 vCol; out float vA;
void main(){
  float t = clamp(uMix * 1.5 - aSeed.x * .5, 0., 1.); t = t * t * (3. - 2. * t); float mid = sin(t * 3.14159265);
  vec3 p = mix(aFrom.xyz, aTo.xyz, t), q = p * .33 + uTime * .12 + aSeed.y * 1.4;
  p += vec3(sin(q.y * 1.9 + q.z), sin(q.z * 1.7 + q.x * 1.3), sin(q.x * 1.5 + q.y)) * uSwirl * mid * (.35 + aSeed.z);
  p += vec3(sin(uTime * .55 + aSeed.y * 40.), cos(uTime * .47 + aSeed.z * 40.), sin(uTime * .39 + aSeed.w * 40.)) * uDrift * (.3 - p.z * .07);
  vec4 v = uView * vec4(p, 1.), c = uProj * v; float d = max(.05, -v.z);
  vec2 ndc = c.xy / max(.0001, c.w), md = (ndc - uMouse.xy) * vec2(uRes.x / uRes.y, 1.); float near = exp(-dot(md, md) * 16.) * uMouse.z;
  c.xy += normalize(md + 1e-5) / vec2(uRes.x / uRes.y, 1.) * near * .045 * c.w;
  float coc = abs(d - PIVOTF) / d * uDof, b = mix(aFrom.w, aTo.w, t);
  gl_Position = c; gl_PointSize = clamp((uSize * (.72 + aSeed.w * .7) * clamp(PIVOTF / d, .5, 2.4) + coc + near * 1.2) * uRes.y / 900., uDpr * .9, 26. * uDpr);
  vec3 ink = vec3(.953, .949, .933), cf = mix(ink, texture(uTexFrom, aUvFrom).rgb * 1.25 + .03, uColor.x), ct = mix(ink, texture(uTexTo, aUvTo).rgb * 1.25 + .03, uColor.y);
  float sw = (d - uSweep.x) * .9, pulse = exp(-sw * sw) * uSweep.y; vec2 qd = max(max(uQuiet.xy - ndc, ndc - uQuiet.zw), 0.) * vec2(uRes.x / uRes.y, 1.); // a scan passes through; points stand back from the words
  vCol = mix(cf, ct, t); vA = uAlpha * (1. - uQuietK * exp(-dot(qd, qd) * 26.)) * (b * (1. + pulse * 1.7) + near * .5) * (1. - smoothstep(uFog.x, uFog.y, d)) * smoothstep(.05, .9, d) / (1. + coc * coc * .55) * (1. + mid * .25);
}`.replaceAll('PIVOTF', PIVOT.toFixed(1));
const FS_POINTS = `#version 300 es
precision highp float; in vec3 vCol; in float vA; out vec4 o;
void main(){ vec2 q = gl_PointCoord - .5; float a = vA * smoothstep(1., .25, dot(q, q) * 4.); if (a < .004) discard; o = vec4(vCol * a, a); }`;

/* pictures: a render on a mesh pushed out by its depth */
const VS_PICTURE = `#version 300 es
precision highp float; layout(location=0) in vec2 aUv; uniform mat4 uView, uProj; uniform sampler2D uDepth; uniform vec2 uTan; uniform float uLift; out vec3 vP;
void main(){ float z = texture(uDepth, aUv).r; vP = vec3((aUv.x - .5) * 2. * uTan.x * z, (uLift - aUv.y) * 2. * uTan.y * z, z); gl_Position = uProj * uView * vec4(vP.xy, -z, 1.); }`;
// The picture is cast onto the mesh from where it was taken, so it is exact from there whatever the mesh does.
const CAST = `in vec3 vP; uniform vec2 uTan; uniform float uLift; vec2 shotUv(){ return vec2(vP.x / (2. * uTan.x * vP.z) + .5, uLift - vP.y / (2. * uTan.y * vP.z)); }`;

// The lake pavilion, as a drawing and as a render. uDraw: how far the paper has washed in, from the
// edges; there is nothing before it. uPaint: how far the render has come through, from the building
// outwards. uBrush: where the visitor has painted it.
const FS_LAKE = `#version 300 es
precision highp float; ${CAST} out vec4 o;
uniform sampler2D uPhoto, uMask, uBrush; uniform vec2 uAspect, uCenter; uniform float uTime, uDraw, uPaint, uLeave, uMist, uLines;${NOISE}
float lum(vec2 p){ return dot(texture(uPhoto, p).rgb, vec3(.299, .587, .114)); }
float seg(vec2 p, vec2 a, vec2 b){ vec2 d = b - a; float t = clamp(dot(p - a, d) / dot(d, d), 0., 1.); return length(p - a - d * t); }
void main(){
  vec2 vUv = shotUv(), a = uAspect, uv = vUv; float front = texture(uMask, vec2(uv.x, uv.y * .5)).r, water = texture(uMask, vec2(uv.x, .5 + uv.y * .5)).r;
  float far = clamp((uv.y - .63) / .37, 0., 1.); // water: long slow ripples, larger towards the viewer
  float w1 = vn(vec2(uv.x * mix(26., 7., far), uv.y * mix(150., 46., far) - uTime * .9)) - .5, w2 = vn(vec2(uv.x * mix(60., 15., far) + uTime * .25, uv.y * mix(330., 100., far) - uTime * 1.5)) - .5;
  uv += vec2(w2 * .35, w1 + w2 * .5) * water * mix(.0016, .0085, far);
  vec3 col = texture(uPhoto, uv).rgb;
  float glint = smoothstep(.2, .46, w1 + w2 * .6) * water * smoothstep(.25, .75, lum(uv)); col += glint * .1;
  float my = (uv.y - .535) * 9., mist = smoothstep(.42, .86, fbm(vec2(uv.x * 3.1 - uTime * .018, uv.y * 8. + uTime * .008))) * exp(-my * my) * (1. - front) * uMist;
  col = mix(col, vec3(.86, .76, .78), mist * .5);

  vec2 st = mat2(.82, .57, -.57, .82) * (vUv * a); float d = length((vUv - uCenter) * a) / 1.1, n = fbm(st * vec2(2.6, 17.)) * .75 + fbm(vUv * a * 5.) * .25, sk = 0., on = smoothstep(0., .09, uDraw * 1.7 - ((1. - min(d, 1.)) * .8 + n * .75)); if (on < .003) discard; // long slanted strokes
  if (uPaint < 1.) {
    float back = smoothstep(0., .07, uPaint * 1.62 - (d * .82 + n * .7));
    float brush = smoothstep(.36, .5, texture(uBrush, vUv).r + (n - .5) * .7); sk = 1. - max(back, brush);
    if (sk > .001) {
      vec2 px = min(vec2(1. / 1280., 1. / 714.) * .62, vec2(fwidth(vUv.x), fwidth(vUv.y)) * .8); float e = 0.; // about a pixel of the screen, so that a line stays a line at any size
      for (int k = 0; k < 2; k++) { vec2 s = px * (k == 0 ? 1. : 2.1); float tl = lum(vUv + s * vec2(-1, -1)), t = lum(vUv + s * vec2(0, -1)), tr = lum(vUv + s * vec2(1, -1)), l = lum(vUv + s * vec2(-1, 0)), r = lum(vUv + s * vec2(1, 0)), bl = lum(vUv + s * vec2(-1, 1)), b = lum(vUv + s * vec2(0, 1)), br = lum(vUv + s * vec2(1, 1));
        e = max(e, length(vec2(tr + 2. * r + br - tl - 2. * l - bl, bl + 2. * b + br - tl - 2. * t - tr)) * (k == 0 ? 1. : .5)); }
      float tone = dot(textureLod(uPhoto, vUv, 4.).rgb, vec3(.299, .587, .114)); vec2 q = vUv * a; float wob = (vn(q * 7.) - .5) * .006, press = .55 + .6 * vn(vec2((q.x - q.y) * 30., (q.x + q.y) * 5.)); // the pencil bears down unevenly
      float land = 1. - water, h1 = abs(fract((q.x * .75 + q.y + wob) * 122.) - .5) * 2., h2 = abs(fract((q.x - q.y * .62 + wob) * 138.) - .5) * 2., h3 = abs(fract((q.y + wob * .6) * 170.) - .5) * 2.;
      float hatch = (land * (smoothstep(.55, .16, tone) * smoothstep(.35, .9, h1) * .3 + smoothstep(.26, .1, tone) * smoothstep(.4, .9, h2) * .24) + water * smoothstep(.62, .2, tone) * smoothstep(.4, .9, h3) * .3) * press;
      float ink = clamp(smoothstep(.15, .56, e) * mix(.42, 1., front) * (1. - water * .82) * (.7 + .4 * vn(q * 60.)) + hatch * mix(1., .5, front), 0., 1.);
      float cons = 0.; { vec2 s = vUv * vec2(1280., 714.4); float w = 1.; // the lines the drawing was set out on
        cons += smoothstep(w, 0., abs(s.y - 420.) - .2) + smoothstep(w, 0., abs(s.x - 637.) - .2) * step(110., s.y) * step(s.y, 520.) + smoothstep(w, 0., seg(s, vec2(330, 560), vec2(720, 128)) - .2) + smoothstep(w, 0., seg(s, vec2(600, 150), vec2(960, 560)) - .2) + smoothstep(w, 0., abs(length(s - vec2(630, 420)) - 182.) - .2); }
      ink = max(ink, cons * .5 * uLines);
      vec3 paper = vec3(.953, .949, .933) * (.985 + .022 * (h21(floor(gl_FragCoord.xy)) - .5) + .016 * vn(q * 2.5)); vec3 sketch = mix(paper, vec3(.075), ink * .94);
      col = mix(col, sketch, sk) * (1. - sk * (1. - sk) * .5);
    }
  }
  float m = on * (uLeave > .001 ? 1. - smoothstep(0., .22, uLeave * 1.5 - ((1. - min(d, 1.)) * .55 + n * .7)) : 1.); if (m < .003) discard;
  o = vec4(col * m, m);
}`;

// The bay towers: the render, cut out along the building, rising to uBuild; then its city around it.
const FS_TOWERS = `#version 300 es
precision highp float; ${CAST} out vec4 o; uniform sampler2D uPhoto, uMask; uniform float uBuild, uCity, uTime, uFade, uSoft; uniform vec4 uCrop;${NOISE}
void main(){
  vec2 vUv = shotUv(); float m = smoothstep(.3, .75, texture(uMask, vUv).r), h = 1. - vUv.y, f = uBuild + (vn(vUv * vec2(60., 40.)) - .5) * .035, k = smoothstep(-.004, .012, f - h), edge = exp(-(f - h) * (f - h) * 3600.) * step(uBuild, .985);
  vec2 q = min(vUv - uCrop.xy, uCrop.zw - vUv); float box = smoothstep(0., uSoft, min(q.x, q.y)); vec3 c = texture(uPhoto, vUv).rgb; float a = max(m * k, uCity * box);
  vec3 col = c * a + vec3(.953, .949, .933) * edge * m * .85; if (a < .003 && edge * m < .003) discard; o = vec4(col, a) * uFade;
}`;

/* lines: every segment an instance, a hair wider than a pixel, that grows from its first end */
const VS_LINES = `#version 300 es
precision highp float; layout(location=0) in vec2 aQ; layout(location=1) in vec3 aA; layout(location=2) in vec3 aB; layout(location=3) in vec2 aL;
uniform mat4 uView, uProj; uniform vec2 uRes, uFog; uniform float uP, uGrow, uWidth, uAlpha, uHeat; out float vS; out float vA; out float vHot;
void main(){
  float g = clamp((uP - aL.x) / uGrow, 0., 1.); if (g <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  vec4 a = uView * vec4(aA, 1.), b = uView * vec4(mix(aA, aB, g), 1.); float n = -.12; if (a.z > n && b.z > n) { gl_Position = vec4(2., 2., 2., 1.); return; }
  if (a.z > n) a = mix(b, a, (n - b.z) / (a.z - b.z)); if (b.z > n) b = mix(a, b, (n - a.z) / (b.z - a.z));
  vec4 ca = uProj * a, cb = uProj * b; vec2 pa = ca.xy / ca.w * uRes * .5, pb = cb.xy / cb.w * uRes * .5, d = pb - pa; float l = length(d); d = l > 1e-4 ? d / l : vec2(1., 0.);
  vHot = exp(-max(0., uP - aL.x - uGrow) * uHeat); float w = uWidth * (1. + vHot * .7); vec4 c = mix(ca, cb, aQ.x); vec2 off = (vec2(-d.y, d.x) * aQ.y + d * (aQ.x * 2. - 1.) * .5) * (w * .5 + .7);
  c.xy += off / (uRes * .5) * c.w; gl_Position = c; vS = aQ.y * (w * .5 + .7) / (w * .5); float z = -mix(a.z, b.z, aQ.x); vA = uAlpha * aL.y * (1. - smoothstep(uFog.x, uFog.y, z)); }`;
const FS_LINES = `#version 300 es
precision highp float; in float vS; in float vA; in float vHot; out vec4 o; void main(){ float a = vA * (1. - smoothstep(.55, 1.4, abs(vS))) * (1. + vHot * 1.6); if (a < .003) discard; o = vec4(mix(vec3(.953, .949, .933), vec3(1.), vHot) * a, a); }`;

/* generated buildings: one lattice of floors and ribs, shaped by six numbers */
const SHAPE = `
uniform vec4 uS1, uS2; uniform vec3 uAt; uniform float uSpin, uScale, uRise;
// uS1: height, base radius, top scale, twist; uS2: belly, sides (2 = round ... 1 = square), lean, stretch
vec3 shape(float t, float a){ float e = mix(8., 2., clamp(uS2.y, 0., 1.)), c = cos(a), s = sin(a), r = uS1.y * mix(1., uS1.z, t) * (1. + uS2.x * sin(3.14159265 * t)) * pow(pow(abs(c), e) + pow(abs(s), e), -1. / e);
  float tw = uS1.w * t, x = c * r * uS2.w, z = s * r / uS2.w; vec2 q = vec2(x * cos(tw) - z * sin(tw), x * sin(tw) + z * cos(tw)); q += vec2(uS2.z * t * t, 0.); q = vec2(q.x * cos(uSpin) - q.y * sin(uSpin), q.x * sin(uSpin) + q.y * cos(uSpin)); return uAt + vec3(q.x, t * uS1.x, q.y) * uScale; }`;
const VS_GEN = `#version 300 es
precision highp float; layout(location=0) in vec2 aQ; layout(location=1) in vec4 aT; layout(location=2) in float aK; uniform mat4 uView, uProj; uniform vec2 uRes, uFog; uniform float uWidth, uAlpha, uScan, uFloors; out float vS, vA, vHot;${SHAPE}
void main(){
  float top = min(1., uRise); if (aK < .5) { float f = aT.x * 64.; if (f > uFloors + .5) { gl_Position = vec4(2., 2., 2., 1.); return; } } // floors beyond the count are not built
  float s = aK < .5 ? 64. / uFloors : 1.; float ta = aT.x * s, tb = aT.z * s; if (min(ta, tb) > top) { gl_Position = vec4(2., 2., 2., 1.); return; }
  vec4 a = uProj * uView * vec4(shape(min(ta, top), aT.y), 1.), b = uProj * uView * vec4(shape(min(tb, top), aT.w), 1.);
  vec2 pa = a.xy / a.w * uRes * .5, pb = b.xy / b.w * uRes * .5, d = pb - pa; float l = length(d); d = l > 1e-4 ? d / l : vec2(1., 0.);
  float t = mix(ta, tb, aQ.x); vHot = exp(-pow((t - uScan) * 16., 2.)) + exp(-pow((t - uRise) * 20., 2.)) * step(uRise, 1.2); float w = uWidth * (1. + vHot * .5); vec4 c = mix(a, b, aQ.x); c.xy += vec2(-d.y, d.x) * aQ.y * (w * .5 + .7) / (uRes * .5) * c.w; gl_Position = c;
  vS = aQ.y * (w * .5 + .7) / (w * .5); vA = uAlpha * (aK < .5 ? .62 : .3) * (1. - smoothstep(uFog.x, uFog.y, c.w)); }`;
const VS_SKIN = `#version 300 es
precision highp float; layout(location=0) in vec2 aT; uniform mat4 uView, uProj; out float vT; out vec3 vW;${SHAPE}
void main(){ vT = aT.x; vW = shape(min(aT.x, uRise), aT.y); gl_Position = uProj * uView * vec4(vW, 1.); }`;
const FS_SKIN = `#version 300 es
precision highp float; in float vT; in vec3 vW; out vec4 o; uniform float uAlpha, uScan, uLit;
void main(){ // evening light from the left, a little sky from above, and the scan passing through
  vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); if (!gl_FrontFacing) n = -n; float s = max(dot(n, normalize(vec3(-.75, .3, .6))), 0.), g = (vT - uScan) * 7.; g = exp(-g * g);
  vec3 c = vec3(.043) + mix(vec3(.056), vec3(.182), s) * (.35 + .65 * vT) * mix(.62, 1.35, uLit); o = vec4(c + vec3(.953, .949, .933) * g * .22, 1.) * uAlpha; }`;

const perspective = (tanV, asp, shiftX, shiftY, near, far) => { const f = 1 / tanV; return new Float32Array([f / asp, 0, 0, 0, 0, f, 0, 0, -shiftX, -shiftY, (far + near) / (near - far), -1, 0, 0, 2 * far * near / (near - far), 0]); };
// Orbit about the pivot at (0, cy, -PIVOT), then move the camera by (tx, ty, tz).
const orbit = ({ yaw = 0, pitch = 0, dolly = 0, tx = 0, ty = 0, cy = 0 }) => {
  const c1 = Math.cos(yaw), s1 = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), r = [c1, sp * s1, -cp * s1, 0, cp, sp, s1, -sp * c1, cp * c1], py = cy, pz = -PIVOT;
  return new Float32Array([r[0], r[1], r[2], 0, r[3], r[4], r[5], 0, r[6], r[7], r[8], 0, -(r[3] * py + r[6] * pz) - tx, py - (r[4] * py + r[7] * pz) - ty, pz - (r[5] * py + r[8] * pz) - dolly, 1]);
};

export const BRUSH = [160, 90];
export class Stage {
  constructor(canvas, { count, dprMax }) {
    this.canvas = canvas; this.count = count; this.dprMax = dprMax;
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: true, powerPreference: 'high-performance' }); if (!gl) throw new Error('WebGL2 is not available');
    this.gl = gl; this.forms = {}; this.tex = {}; this.lines = {}; this.rank = makeRank(count);
    this.P = { points: this.program(VS_POINTS, FS_POINTS), lake: this.program(VS_PICTURE, FS_LAKE), towers: this.program(VS_PICTURE, FS_TOWERS), lines: this.program(VS_LINES, FS_LINES), gen: this.program(VS_GEN, FS_LINES), skin: this.program(VS_SKIN, FS_SKIN) };
    this.blank = this.solid(); const seed = new Float32Array(count * 4); for (let i = 0; i < seed.length; i++) seed[i] = Math.random(); this.seed = this.buffer(seed); this.zeroUv = this.buffer(new Float32Array(count * 2));
    this.vao = gl.createVertexArray(); this.grid = this.buildGrid(160, 128); this.quad = this.buildGrid(1, 1); this.strip = this.buffer(new Float32Array([0, -1, 0, 1, 1, -1, 1, 1])); this.buildLattice();
    this.brush = new Uint8Array(BRUSH[0] * BRUSH[1]); this.brushTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.brushTex); this.upload(this.brush); this.filter(false);
    this.addForm('noise', noiseForm(count, this.rank));
    this.worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); this.jobs = new Map(); this.jobId = 0;
    this.worker.onmessage = ({ data }) => { const j = this.jobs.get(data.id); this.jobs.delete(data.id); data.error ? j.reject(new Error(data.error)) : j.resolve(data); };
    this.worker.onerror = (e) => { this.dead = new Error(e.message || 'the worker could not start'); for (const j of this.jobs.values()) j.reject(this.dead); this.jobs.clear(); };
    this.worker.postMessage({ kind: 'rank', rank: this.rank });
    this.lost = false; canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; }); this.resize();
  }
  program(vs, fs) {
    const gl = this.gl, mk = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); } return { p, u };
  }
  buffer(data) { const gl = this.gl, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }
  solid() { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); return t; }
  filter(mip) { const gl = this.gl; for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
  upload(data) { const gl = this.gl; gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, BRUSH[0], BRUSH[1], 0, gl.RED, gl.UNSIGNED_BYTE, data); }
  paint() { this.gl.bindTexture(this.gl.TEXTURE_2D, this.brushTex); this.upload(this.brush); }
  buildGrid(nx, ny) {
    const gl = this.gl, v = new Float32Array((nx + 1) * (ny + 1) * 2), ix = new Uint32Array(nx * ny * 6); let o = 0;
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { v[o++] = i / nx; v[o++] = j / ny; }
    o = 0; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.set([a, b, a + 1, a + 1, b, b + 1], o); o += 6; }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); this.buffer(v); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); gl.bindVertexArray(null); return { vao, n: ix.length };
  }
  // Segments of [ax, ay, az, bx, by, bz, birth, light], see towers.js.
  addLines(name, data) {
    const gl = this.gl, vao = gl.createVertexArray(), b = this.buffer(data); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.strip); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, b); for (const [loc, n, at] of [[1, 3, 0], [2, 3, 12], [3, 2, 24]]) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 32, at); gl.vertexAttribDivisor(loc, 1); } gl.bindVertexArray(null); this.lines[name] = { vao, n: data.length / 8 };
  }
  buildLattice() { // 64 possible floors of 44 sides, and 22 ribs; the skin is the same surface as triangles
    const gl = this.gl, A = 44, d = [], TAU = Math.PI * 2, skin = [], ix = [], H = 24;
    for (let f = 0; f <= 64; f++) for (let i = 0; i < A; i++) d.push(f / 64, i / A * TAU, f / 64, (i + 1) / A * TAU, 0);
    for (let k = 0; k < A; k += 2) for (let f = 0; f < 32; f++) d.push(f / 32, k / A * TAU, (f + 1) / 32, k / A * TAU, 1);
    const b = this.buffer(new Float32Array(d)), vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.strip); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribDivisor(1, 1); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16); gl.vertexAttribDivisor(2, 1); gl.bindVertexArray(null);
    for (let f = 0; f <= H; f++) for (let i = 0; i <= A; i++) skin.push(f / H, i / A * TAU); for (let f = 0; f < H; f++) for (let i = 0; i < A; i++) { const a = f * (A + 1) + i, c = a + A + 1; ix.push(a, c, a + 1, a + 1, c, c + 1); }
    const sv = gl.createVertexArray(); gl.bindVertexArray(sv); this.buffer(new Float32Array(skin)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null);
    this.lattice = { vao, n: d.length / 5, skin: sv, sn: ix.length };
  }
  addForm(name, { pos, uv }) { this.forms[name] = { pos: this.buffer(pos), uv: uv ? this.buffer(uv) : this.zeroUv }; }
  texture(source, mip, format = this.gl.RGB) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, format, format, gl.UNSIGNED_BYTE, source); if (mip) gl.generateMipmap(gl.TEXTURE_2D); this.filter(mip); return t; }
  job(msg) { if (this.dead) return Promise.reject(this.dead); const id = ++this.jobId; return new Promise((resolve, reject) => { this.jobs.set(id, { resolve, reject }); this.worker.postMessage({ ...msg, id, count: this.count }); }); }
  async loadForm(name) { if (!this.forms[name]) this.addForm(name, await this.job({ kind: 'form', name })); }
  // A picture: its points and depth come from `url`; `photo` is what is shown (small first, the full render later through setPhoto); `mask` cuts it out.
  async loadScan(name, url, photo, mask) {
    const s = await this.job({ kind: 'scan', name, url: new URL(url, document.baseURI).href }), gl = this.gl; this.addForm(name, s);
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, s.dw, s.dh, 0, gl.RED, gl.FLOAT, s.depth); this.filter(false);
    this.tex[name] = { photo: this.texture(photo, true), mask: this.texture(mask), depth: t, recipe: RECIPES[name] };
  }
  setPhoto(name, img) { const t = this.tex[name]; if (!t) return; const old = t.photo; t.photo = this.texture(img, true); this.gl.deleteTexture(old); }

  resize() { const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight, dpr = Math.min(devicePixelRatio || 1, this.dprMax); this.w = w; this.h = h; this.dpr = dpr; const W = Math.round(w * dpr), H = Math.round(h * dpr); if (W === this.canvas.width && H === this.canvas.height) return; this.canvas.width = W; this.canvas.height = H; this.fresh = true; } // fresh: the canvas is empty and must be drawn
  // Where a picture stands in the window. ey: half its height as a share of the window's; cx, cy: its centre, -1 to 1.
  place(recipe, ey, cx, cy) { const asp = this.w / this.h; return { tanV: recipe.tanV / ey, asp, sx: cx, sy: cy, py: cy + (0.5 - (recipe.lift ?? 0.5)) * 2 * ey, ex: ey * recipe.aspect / asp, ey }; }
  // Like object-fit: cover, keeping the picture's focus point in view.
  cover(recipe, zoom = 1.05) { const asp = this.w / this.h, ey = Math.max(1, asp / recipe.aspect) * zoom, ex = ey * recipe.aspect / asp, [fx, fy] = recipe.focus, mx = Math.max(0, ex - 1.045), my = Math.max(0, ey - 1.045); return this.place(recipe, ey, clamp(-fx * ex, -mx, mx), clamp(fy * ey, -my, my)); }
  open(recipe) { return { tanV: 0.4, asp: this.w / this.h, sx: 0, sy: 0, py: 0, ex: 1, ey: 1 }; }
  rect(p) { const w = p.ex * this.w, h = p.ey * this.h; return { left: (this.w - w) / 2 + p.sx * this.w / 2, top: (this.h - h) / 2 - p.sy * this.h / 2, width: w, height: h }; } // in CSS pixels

  bind(i, tex, loc) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(loc, i); }
  use(P) { const gl = this.gl; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uView, false, this.view); gl.uniformMatrix4fv(P.u.uProj, false, this.proj); return P.u; }

  render(s) {
    if (this.lost) return; const gl = this.gl, a = s.a, b = s.b || a, k = s.blend || 0, L = (n) => lerp(a[n], b[n], k), W = this.canvas.width, H = this.canvas.height;
    this.tanV = L('tanV'); this.proj = perspective(L('tanV'), a.asp, L('sx'), L('py'), 0.05, 400); this.view = orbit(s.cam);
    gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, W, H); gl.clearColor(0.0431, 0.0431, 0.0431, 1); gl.clear(s.keep ? gl.DEPTH_BUFFER_BIT : gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); /* keep: draw over what this frame already holds */
    if (s.clip) { const t = clamp(Math.round(s.clip[0] * this.dpr), 0, H), e = clamp(Math.round(s.clip[1] * this.dpr), 0, H); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, H - e, W, e - t); } // draw only between these two heights, in CSS pixels
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (s.lake) this.drawLake(s.lake, s);
    for (const l of s.lines || []) this.drawLines(l, W, H);
    if (s.towers) this.drawTowers(s.towers, s);
    if (s.gen) this.drawGen(s.gen, W, H);
    if ((s.alpha ?? 0) > 0.004) this.drawPoints(s, W, H); gl.bindVertexArray(null);
  }
  picture(name, P) { const t = this.tex[name], r = t.recipe, u = this.use(P), gl = this.gl; this.bind(0, t.depth, u.uDepth); this.bind(1, t.photo, u.uPhoto); this.bind(2, t.mask, u.uMask); gl.uniform2f(u.uTan, r.tanV * r.aspect, r.tanV); gl.uniform1f(u.uLift, r.lift ?? 0.5); return u; }
  drawLake(l, s) {
    if (!this.tex.lake) return; const gl = this.gl, u = this.picture('lake', this.P.lake), r = RECIPES.lake; gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); this.bind(3, this.brushTex, u.uBrush);
    gl.uniform2f(u.uAspect, r.aspect, 1); gl.uniform2f(u.uCenter, 0.494, 0.49); for (const [n, v] of [['uTime', s.time], ['uDraw', l.draw], ['uPaint', l.paint], ['uLeave', l.leave], ['uMist', l.mist ?? 1], ['uLines', l.lines ?? 1]]) gl.uniform1f(u[n], v);
    gl.bindVertexArray(this.grid.vao); gl.drawElements(gl.TRIANGLES, this.grid.n, gl.UNSIGNED_INT, 0); gl.disable(gl.DEPTH_TEST);
  }
  drawLines({ name, p, alpha = 1, width = 1.1, grow = 0.02, heat = 26, fog = [60, 120] }, W, H) {
    const l = this.lines[name]; if (!l || alpha < 0.004) return; const gl = this.gl, u = this.use(this.P.lines); gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE); gl.uniform2f(u.uRes, W, H); gl.uniform2f(u.uFog, ...fog); gl.uniform1f(u.uP, p); gl.uniform1f(u.uGrow, grow); gl.uniform1f(u.uWidth, width * this.dpr); gl.uniform1f(u.uAlpha, alpha); gl.uniform1f(u.uHeat, heat);
    gl.bindVertexArray(l.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, l.n); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  drawTowers(t, s) { if (!this.tex.bay || t.fade < 0.004) return; const gl = this.gl, u = this.picture('bay', this.P.towers); gl.disable(gl.DEPTH_TEST); for (const [n, v] of [['uBuild', t.build], ['uCity', t.city], ['uTime', s.time], ['uFade', t.fade], ['uSoft', t.soft]]) gl.uniform1f(u[n], v); gl.uniform4f(u.uCrop, ...t.crop); gl.bindVertexArray(this.grid.vao); gl.drawElements(gl.TRIANGLES, this.grid.n, gl.UNSIGNED_INT, 0); }
  // Generated buildings, far to near: a dark skin first, so each one hides what is behind it.
  drawGen(list, W, H) {
    const gl = this.gl, form = (u, t) => { gl.uniform4f(u.uS1, t.height, t.radius, t.taper, t.twist); gl.uniform4f(u.uS2, t.belly, t.round, t.lean, t.stretch); gl.uniform3f(u.uAt, ...t.at); gl.uniform1f(u.uSpin, t.spin); gl.uniform1f(u.uScale, t.scale); gl.uniform1f(u.uRise, t.rise); gl.uniform1f(u.uScan, t.scan ?? -9); };
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    let u = this.use(this.P.skin); gl.bindVertexArray(this.lattice.skin); for (const t of list) { if (t.alpha < 0.01) continue; form(u, t); gl.uniform1f(u.uAlpha, t.alpha); gl.uniform1f(u.uLit, t.lit || 0); gl.drawElements(gl.TRIANGLES, this.lattice.sn, gl.UNSIGNED_SHORT, 0); } gl.disable(gl.POLYGON_OFFSET_FILL);
    u = this.use(this.P.gen); gl.uniform2f(u.uRes, W, H); gl.bindVertexArray(this.lattice.vao); gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE);
    for (const t of list) { if (t.alpha < 0.01) continue; form(u, t); gl.uniform2f(u.uFog, ...(t.fog || [60, 120])); gl.uniform1f(u.uWidth, (t.width || 1) * this.dpr); gl.uniform1f(u.uAlpha, t.alpha * (t.light ?? 1)); gl.uniform1f(u.uFloors, t.floors); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.lattice.n); }
    gl.depthMask(true); gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  drawPoints(s, W, H) {
    const gl = this.gl, F = this.forms, a = F[s.from] || F.noise, b = F[s.to] || a, u = this.use(this.P.points); gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(this.vao);
    const at = (loc, buf, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 0, 0); }; at(0, a.pos, 4); at(1, b.pos, 4); at(2, a.uv, 2); at(3, b.uv, 2); at(4, this.seed, 4);
    gl.uniform2f(u.uRes, W, H); for (const [n, v] of [['uDpr', this.dpr], ['uTime', s.time], ['uMix', s.mix ?? 0], ['uSwirl', s.swirl ?? 1.4], ['uSize', s.size ?? 1.2], ['uAlpha', s.alpha], ['uDof', s.dof ?? 0.8], ['uDrift', s.drift ?? 0.02]]) gl.uniform1f(u[n], v);
    gl.uniform2f(u.uColor, s.colorFrom ?? 0, s.colorTo ?? 0); gl.uniform3f(u.uMouse, ...(s.mouse || [9, 9, 0])); gl.uniform2f(u.uFog, ...(s.fog || [40, 110])); gl.uniform2f(u.uSweep, ...(s.sweep || [0, 0])); gl.uniform4f(u.uQuiet, ...(s.quiet || [9, 9, 9, 9])); gl.uniform1f(u.uQuietK, s.quietK || 0);
    this.bind(0, this.tex[s.from]?.photo || this.blank, u.uTexFrom); this.bind(1, this.tex[s.to]?.photo || this.blank, u.uTexTo); gl.drawArrays(gl.POINTS, 0, Math.min(this.count, s.draw ?? this.count)); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  // World point to CSS pixels, for labels that follow the scene.
  project(x, y, z) { const v = this.view, p = this.proj; if (!v) return null; const a = v[0] * x + v[4] * y + v[8] * z + v[12], b = v[1] * x + v[5] * y + v[9] * z + v[13], c = v[2] * x + v[6] * y + v[10] * z + v[14], cx = p[0] * a + p[8] * c, cy = p[5] * b + p[9] * c, w = -c; if (w <= 0) return null; return { x: (cx / w * 0.5 + 0.5) * this.w, y: (0.5 - cy / w * 0.5) * this.h, d: w }; }
}
export { RECIPES, PIVOT, clamp, lerp };
