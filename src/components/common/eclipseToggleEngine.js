// 原生 WebGL 1 + Web Audio API 驱动的 3D 月球日全食切换与螺旋星轨粒子引擎

const RT = 99
const RK = 88
const RS = 83
const OVERFLOW_DRAG = 11
const CRATER_COUNT = 36
const MOON_LON_OFFSET = 2.4
const MOON_LAT_OFFSET = 0.5
const PARTICLE_COUNT = 2000
const HERO_STAR_COUNT = 130

const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v))

const smoothstep = (edge0, edge1, x) => {
  const t = clamp((x - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

function sunVisibleFraction(dist) {
  if (dist >= RK + RS) return 1
  if (dist <= RK - RS) return 0
  const d2 = dist * dist
  const r1 = RS * RS
  const r2 = RK * RK
  const a1 = r1 * Math.acos(clamp((d2 + r1 - r2) / (2 * dist * RS), -1, 1))
  const a2 = r2 * Math.acos(clamp((d2 + r2 - r1) / (2 * dist * RK), -1, 1))
  const tri = 0.5 * Math.sqrt(Math.max(0, (RK + RS - dist) * (dist + RS - RK) * (dist - RS + RK) * (dist + RS + RK)))
  return 1 - (a1 + a2 - tri) / (Math.PI * r1)
}

function springStep(x, v, target, omega, zeta, dt) {
  const alpha = zeta * omega
  const wd = omega * Math.sqrt(Math.max(1e-6, 1 - zeta * zeta))
  const dx = x - target
  const b = (v + alpha * dx) / wd
  const exp = Math.exp(-alpha * dt)
  const cos = Math.cos(wd * dt)
  const sin = Math.sin(wd * dt)
  return [
    target + exp * (dx * cos + b * sin),
    exp * (v * cos - ((alpha * v + omega * omega * dx) / wd) * sin),
  ]
}

function slotSdf(x, y, A) {
  const cx = clamp(x, -A, A)
  return Math.hypot(x - cx, y) - RT
}

function mulberry32(seed) {
  let s = seed | 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ---------- Web Audio 轻柔物理合成音效 ----------

function getAudioContext() {
  if (typeof window === 'undefined') return null
  if (window.__pmEclipseAudioCtx) return window.__pmEclipseAudioCtx
  const Ctor = window.AudioContext || window.webkitAudioContext
  if (!Ctor) return null
  let ctx
  try {
    ctx = new Ctor({ latencyHint: 'interactive' })
  } catch {
    return null
  }
  window.__pmEclipseAudioCtx = ctx

  const unlock = () => {
    if (ctx.state !== 'running') {
      ctx.resume().catch(() => {})
    }
    if (!window.__pmEclipseAudioUnlocked) {
      window.__pmEclipseAudioUnlocked = true
      const silent = ctx.createBufferSource()
      silent.buffer = ctx.createBuffer(1, 1, 22050)
      silent.connect(ctx.destination)
      silent.start(0)
    }
  }
  for (const evt of ['pointerdown', 'touchend', 'click', 'keydown']) {
    window.addEventListener(evt, unlock, { capture: true, passive: true })
  }
  return ctx
}

function normalizeToBuffer(ctx, data, gain) {
  let peak = 1e-9
  for (let i = 0; i < data.length; i++) {
    const abs = Math.abs(data[i])
    if (abs > peak) peak = abs
  }
  const buf = ctx.createBuffer(1, data.length, ctx.sampleRate)
  const channel = buf.getChannelData(0)
  const scale = gain / peak
  for (let i = 0; i < data.length; i++) {
    channel[i] = data[i] * scale
  }
  return buf
}

function createModalBank(sampleRate, modes) {
  const filters = modes.map(([freq, decay, gain]) => {
    const r = Math.exp(-1 / (decay * sampleRate))
    return {
      a1: 2 * r * Math.cos((2 * Math.PI * freq) / sampleRate),
      a2: -r * r,
      y1: 0,
      y2: 0,
      g: gain * (1 - r),
    }
  })
  return (input) => {
    let out = 0
    for (let i = 0; i < filters.length; i++) {
      const f = filters[i]
      const y = f.a1 * f.y1 + f.a2 * f.y2 + input * f.g
      f.y2 = f.y1
      f.y1 = y
      out += y
    }
    return out
  }
}

function buildRollBuffer(ctx) {
  const sr = ctx.sampleRate
  const len = 2 * sr
  const fade = Math.floor(0.15 * sr)
  const rand = mulberry32(7)
  const filter = createModalBank(sr, [
    [145, 0.012, 1],
    [310, 0.008, 2.2],
    [760, 0.003, 3],
    [1600, 0.0015, 3],
  ])
  const raw = new Float32Array(len + fade)
  const out = new Float32Array(len)
  let smooth = 0
  let target = 0
  for (let i = 0; i < len + fade; i++) {
    if (i % 1700 === 0) target = rand()
    smooth += (target - smooth) * 0.0011
    raw[i] = filter(rand() * 2 - 1) * (0.55 + 0.9 * smooth)
  }
  for (let i = 0; i < len; i++) {
    out[i] = i < fade
      ? raw[i] * Math.sqrt(i / fade) + raw[len + i] * Math.sqrt(1 - i / fade)
      : raw[i]
  }
  return normalizeToBuffer(ctx, out, 0.55)
}

function buildKnockBuffer(ctx) {
  const sr = ctx.sampleRate
  const filter = createModalBank(sr, [
    [150, 0.05, 1],
    [312, 0.024, 0.6],
    [780, 0.008, 0.35],
  ])
  const rand = mulberry32(5)
  const out = new Float32Array(Math.floor(sr * 0.4))
  for (let i = 0; i < out.length; i++) {
    out[i] = filter(i < 90 ? (rand() * 2 - 1) * (1 - i / 90) : 0)
  }
  return normalizeToBuffer(ctx, out, 0.55)
}

function buildChordBuffer(ctx, partials, attack, decay, noiseAlpha) {
  const sr = ctx.sampleRate
  const len = Math.floor(sr * (attack + decay * 5))
  const rand = mulberry32(3)
  const out = new Float32Array(len)
  let lp1 = 0
  let lp2 = 0
  for (let i = 0; i < len; i++) {
    const t = i / sr
    const envIn = t < attack ? Math.sin((t / attack) * Math.PI * 0.5) ** 2 : 1
    lp1 += (rand() * 2 - 1 - lp1) * noiseAlpha
    lp2 += (lp1 - lp2) * noiseAlpha
    let sig = lp2 * 1.6
    for (let p = 0; p < partials.length; p++) {
      const [freq, amp, damp] = partials[p]
      sig += amp * Math.sin(2 * Math.PI * freq * t) * Math.exp((-t * damp) / decay)
    }
    out[i] = sig * envIn * Math.exp(-t / decay) * Math.min(1, (len - i) / 2000)
  }
  return normalizeToBuffer(ctx, out, 0.48)
}

function buildSparksBuffer(ctx, reverse) {
  const sr = ctx.sampleRate
  const dur = reverse ? 1.25 : 1.9
  const len = Math.floor(sr * dur)
  const out = new Float32Array(len)
  const rand = mulberry32(reverse ? 9 : 4)
  for (let i = 0; i < 180; i++) {
    const u = rand() ** 1.85 * (dur - 0.12)
    const start = Math.floor((reverse ? dur - 0.12 - u : u) * sr)
    const ratio = reverse ? 1 - u / dur : u / dur
    const freq = (reverse ? 1900 + 3000 * ratio : 5000 - 2500 * ratio) * (0.72 + 0.56 * rand())
    const tau = 0.006 + 0.028 * rand() * rand()
    const amp = (0.14 + rand() * rand()) * (1 - 0.6 * (reverse ? u / dur : ratio))
    const grain = Math.floor(0.1 * sr)
    for (let j = 0; j < grain && start + j < len; j++) {
      out[start + j] +=
        amp *
        Math.min(1, j / 24) *
        Math.exp(-j / (tau * sr)) *
        (Math.sin((2 * Math.PI * freq * j) / sr) + 0.3 * Math.sin((2 * Math.PI * freq * 2.76 * j) / sr))
    }
  }
  return normalizeToBuffer(ctx, out, 0.46)
}

class EclipseAudio {
  constructor() {
    this.ready = null
    this.enabled = true
  }

  ensure() {
    if (!this.enabled || this.ready) return this.ready
    const ctx = getAudioContext()
    if (!ctx) return null
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -16
    comp.ratio.value = 4
    const bus = ctx.createGain()
    bus.gain.value = 0.32
    bus.connect(comp).connect(ctx.destination)

    const rollGain = ctx.createGain()
    rollGain.gain.value = 0
    const rollSrc = ctx.createBufferSource()
    rollSrc.buffer = buildRollBuffer(ctx)
    rollSrc.loop = true
    rollSrc.connect(rollGain).connect(bus)
    rollSrc.start()

    this.ready = {
      ctx,
      bus,
      rollGain,
      rollSrc,
      knock: buildKnockBuffer(ctx),
      dusk: buildChordBuffer(
        ctx,
        [[110, 0.8, 0.5], [164.81, 0.7, 0.8], [220, 0.6, 1.1], [329.63, 0.32, 1.6], [493.88, 0.1, 2.2]],
        0.38,
        1.05,
        0.06,
      ),
      dawn: buildChordBuffer(
        ctx,
        [[220, 0.6, 1], [329.63, 0.5, 1.2], [440, 0.42, 1.6], [554.37, 0.2, 2], [880, 0.1, 3]],
        0.09,
        0.48,
        0.05,
      ),
      out: buildSparksBuffer(ctx, false),
      home: buildSparksBuffer(ctx, true),
    }
    return this.ready
  }

  play(name, volume) {
    const a = this.ready
    if (!a || !this.enabled || a.ctx.state !== 'running') return
    const src = a.ctx.createBufferSource()
    const g = a.ctx.createGain()
    src.buffer = a[name]
    g.gain.value = volume
    src.connect(g).connect(a.bus)
    src.start()
    src.onended = () => g.disconnect()
  }

  setRollSpeed(speed) {
    const a = this.ready
    if (!a) return
    const n = clamp(speed / 620, 0, 1)
    a.rollGain.gain.setTargetAtTime(this.enabled ? 0.5 * n ** 0.9 : 0, a.ctx.currentTime, 0.03)
    a.rollSrc.playbackRate.setTargetAtTime(0.62 + 0.75 * n, a.ctx.currentTime, 0.04)
  }

  dispose() {
    if (!this.ready) return
    try {
      this.ready.rollSrc.stop()
      this.ready.bus.disconnect()
    } catch {
      // ignore already stopped nodes
    }
    this.ready = null
  }
}

// ---------- 3D 球面陨石坑生成 ----------

const MOON_CRATERS = (() => {
  let seed = 7
  const rand = () => (seed = (seed * 16807) % 0x7fffffff) / 0x7fffffff
  const list = []
  for (let i = 0; list.length < CRATER_COUNT && i < 8000; i++) {
    const idx = list.length
    const z = 1 - 2 * rand()
    const theta = rand() * Math.PI * 2
    const sin = Math.sqrt(Math.max(0, 1 - z * z))
    const radius = Math.max(0.032, 0.24 * (idx + 1) ** -0.45 * (0.82 + 0.36 * rand()))
    const cand = [sin * Math.cos(theta), sin * Math.sin(theta), z, radius]
    const ok = list.every(
      (c) => Math.hypot(c[0] - cand[0], c[1] - cand[1], c[2] - cand[2]) > Math.max(c[3], cand[3]) * 1.2 + Math.min(c[3], cand[3]) * 0.2,
    )
    if (ok) list.push(cand)
  }
  return list.map((c, idx) => [...c, idx < 4 ? 6 : idx < 11 ? 5 - (idx % 2) : 2 + (idx % 4)])
})()

const YOUNG_CRATER = [-0.62, -0.42, 0.66]

// ---------- 着色器代码 ----------

const FULLSCREEN_VERT = `
attribute vec2 p;
void main() {
  gl_Position = vec4(p, 0.0, 1.0);
}
`

const buttonFragment = (A) => `
precision highp float;

uniform vec2 uRes, uK, uDir, uHalf;
uniform float uU, uOpen, uThick, uCor, uBead, uT, uEv, uAda, uGlow, uFull;
uniform mat3 uRot;
uniform vec4 uC[${CRATER_COUNT}];
uniform vec4 uY;

const float A = ${A.toFixed(6)}, RT = ${RT}.0, RK = ${RK}.0, RS = ${RS}.0;
const vec2 S = vec2(A, 0.0);
const vec3 KEY = vec3(-0.40, 0.72, 0.567);
const int N = 12;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float hash3(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1130, 0.1370));
  p += dot(p, p.yzx + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 4; i++) {
    s += a * noise(p);
    p = p * 2.03 + 7.1;
    a *= 0.5;
  }
  return s;
}

vec4 noised(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  vec3 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec3 du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  float a = hash3(i), b = hash3(i + vec3(1.0, 0.0, 0.0));
  float c = hash3(i + vec3(0.0, 1.0, 0.0)), d = hash3(i + vec3(1.0, 1.0, 0.0));
  float e = hash3(i + vec3(0.0, 0.0, 1.0)), g = hash3(i + vec3(1.0, 0.0, 1.0));
  float h = hash3(i + vec3(0.0, 1.0, 1.0)), k = hash3(i + vec3(1.0, 1.0, 1.0));
  float k1 = b - a, k2 = c - a, k3 = e - a;
  float k4 = a - b - c + d, k5 = a - c - e + h, k6 = a - b - e + g;
  float k7 = -a + b + c - d + e - g - h + k;
  return vec4(
    a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z,
    du * vec3(
      k1 + k4 * u.y + k6 * u.z + k7 * u.y * u.z,
      k2 + k5 * u.z + k4 * u.x + k7 * u.z * u.x,
      k3 + k6 * u.x + k5 * u.y + k7 * u.x * u.y
    )
  );
}

float flood(vec2 p) {
  if (uOpen * uFull <= 0.0) return 0.0;
  vec2 sp = S - p;
  float ds = max(length(sp), 1e-3);
  vec2 dn = sp / ds, pe = vec2(-dn.y, dn.x), kp = uK - p;
  float w = clamp(2.0 * RS / float(N) * length(kp) / ds, 3.0, 22.0);
  float d2 = ds * ds, k0 = dot(kp, dn), k1 = dot(kp, pe), e = 0.0;
  float allSeen = asin(min(RS / ds, 1.0)) * 0.63662;

  if (abs(k1) > max(k0, 0.0) * RS / ds + (RK + w) * sqrt(1.0 + RS * RS / d2)) {
    vec2 u = RS * vec2(0.9267, 0.7841);
    u *= u;
    vec2 g = exp(-sqrt(max(RS * RS - d2 * u / (d2 + u), 0.0)) / 8.0);
    return allSeen * (1.0 - (g.x + g.y) / 7.0);
  }

  for (int i = 0; i < N / 2; i++) {
    float u = (float(i) + 0.5) / float(N) * 2.0 * RS * 0.998;
    float il = inversesqrt(d2 + u * u), c = ds * il, s = u * il;
    float hs = sqrt(max(RS * RS - ds * s * ds * s, 0.0));
    float t0 = max(ds * c - hs, 0.0), len = ds * c + hs - t0;
    vec2 bk = abs(vec2(k1, -k1) * c - k0 * s);
    vec2 mk = k0 * c + vec2(k1, -k1) * s;
    vec2 tk = mk - sqrt(max(RK * RK - bk * bk, 0.0));
    vec2 hit = smoothstep(RK + w, RK - w, bk) * smoothstep(-8.0, 8.0, mk);
    vec2 g = exp(-mix(vec2(len), clamp(min(vec2(t0 + len), tk) - t0, 0.0, len), hit) / 16.0);
    e += 2.0 - g.x - g.y;
  }
  return e / float(N) * allSeen;
}

float slot(vec2 p) {
  p.x -= clamp(p.x, -A, A);
  return length(p) - RT;
}

float shoulder(float c) {
  return c / pow(1.0 + pow(max(c, 0.0), 3.2), 1.0 / 3.2);
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uU;
  float px = 1.0 / uU;
  float day = smoothstep(0.0, 1.0, uOpen);
  float sd = slot(p);
  float inT = smoothstep(px, -px, sd);
  float rs = length(p - S);
  float rk = length(p - uK);
  float x = max(rk / RK, 1e-3);
  float E = flood(p);
  vec2 kd = (p - uK) / max(rk, 1e-3);

  // 凹槽外径向羽化（保证画布四边 alpha 归零，贝利珠强光也绝不出现方形边）
  float radialDist = length(p / max(uHalf, vec2(1.0)));
  float canvasFade = smoothstep(0.98, 0.56, radialDist);

  // ---- 凹槽基色与光照（暖纸浅色 / 深暖炭黑，贴合站点气质） ----
  float gr = noise(p * 0.9) * 0.6 + noise(p * 2.1) * 0.4 - 0.5;
  vec3 albDay = vec3(0.84, 0.81, 0.765) * (1.0 + gr * 0.02);
  vec3 albNight = vec3(0.016, 0.014, 0.013) * (1.0 + gr * 0.04);
  vec3 alb = mix(albNight, albDay, uAda);

  vec3 sky = mix(vec3(0.42, 0.52, 0.88), vec3(0.99, 0.985, 0.97), day) * (1.0 - pow(1.0 - uOpen, 1.6)) * 0.92;
  vec3 sun = mix(vec3(1.0, 0.42, 0.14), vec3(1.0, 0.70, 0.34), smoothstep(0.0, 0.6, uOpen)) *
    mix(2.6, 1.48, smoothstep(0.0, 0.55, uOpen)) * uFull;

  vec2 gd = p - vec2(clamp(p.x, -A, A), 0.0);
  gd /= max(length(gd), 1e-3);
  float wall = smoothstep(-16.0, -0.5, sd) * smoothstep(2.0, 0.0, sd);
  vec3 n = normalize(vec3(-gd * wall * 1.75, 1.0));
  float kl = 0.62 + 0.38 * max(dot(n, KEY), 0.0) / KEY.z;
  float brow = smoothstep(-16.0, 5.0, slot(p + KEY.xy * 24.0)) * inT * smoothstep(0.0, -7.0, sd);
  float under = smoothstep(RK + 26.0, RK - 22.0, length(p - uK + KEY.xy * 28.0));
  float ao = kl * (1.0 - 0.28 * brow) * (1.0 - 0.06 * inT) * (1.0 - 0.32 * under) *
    (1.0 - 0.4 * exp(-max(rk - RK, 0.0) / 11.0) * inT);

  float low = mix(0.82, 0.62, inT * smoothstep(90.0, 0.0, rs - RS));
  vec3 ambientCol = mix(vec3(0.18, 0.17, 0.19), sky, uAda);
  vec3 slotCol = alb * (ambientCol * ao +
    sun * E * (low * (1.0 + gr * 0.1) + wall * max(dot(n.xy, normalize(S - p)), 0.0) * 0.95));

  // 深色态保留极细腻的凹槽轮廓边，既沉稳又不糊成一团
  float innerRim = smoothstep(-8.0, -0.6, sd) * smoothstep(0.8, -0.6, sd);
  slotCol += mix(vec3(0.032, 0.029, 0.026), vec3(0.016, 0.015, 0.014), uAda) * innerRim;

  // ---- 日冕（环绕黑月的流动丝状光晕） ----
  vec3 cc = mix(vec3(1.0, 0.94, 0.84), vec3(0.62, 0.68, 0.98), smoothstep(1.0, 2.35, x));
  float far = 0.14 + 0.66 * uGlow;
  float strm = 0.0;
  float corIntensity = 0.0;
  if (uCor > 0.0) {
    float a = 0.10 * sin(uT * 0.16 + x * 1.3) * (x - 1.0);
    vec2 kr = vec2(kd.x * cos(a) - kd.y * sin(a), kd.x * sin(a) + kd.y * cos(a));
    float ray = fbm(kr * 2.4 + vec2(uT * 0.055, x * 0.42 - uT * 0.09));
    float fine = noise(kr * 13.0 + vec2(uT * 0.11, x * 1.1));
    strm = 0.34 + 1.52 * smoothstep(0.24, 0.8, ray) + 0.40 * fine * smoothstep(1.0, 1.6, x);
    corIntensity = (0.42 + 0.68 * uGlow) * exp(-(x - 1.0) * mix(38.0, 18.0, uGlow)) +
      (0.36 * exp(-(x - 1.0) * 5.8) * strm + 0.045 * pow(max(x, 1.0), -2.2) * (0.55 + strm * 0.5)) * far;
    slotCol += cc * corIntensity * uCor * mix(0.88, 1.0, inT) * (1.0 + wall * (dot(n.xy, -kd) * 0.55 - 0.35));
  }

  // ---- 太阳 ----
  float inS = smoothstep(px, -px, rs - RS) * inT;
  float off = max(rs - RS, 0.0);
  vec3 sf = mix(vec3(1.45, 0.62, 0.12), vec3(2.8, 2.15, 1.08), pow(max(1.0 - (rs * rs) / (RS * RS), 0.0), 0.36));
  sf *= mix(vec3(3.1, 1.95, 1.08), vec3(1.0), smoothstep(0.0, 0.35, uOpen)) *
    mix(vec3(0.05, 0.02, 0.012), vec3(1.0), pow(uFull, 1.6));
  slotCol *= 1.0 - 0.30 * exp(-abs(rs - RS - 1.6) / 1.5) * inT * day * (1.0 - inS);
  slotCol = mix(slotCol, sf, inS);

  float seen = clamp(E / max(asin(min(RS / max(rs, 1e-3), 1.0)) * 0.63662, 1e-3), 0.0, 1.0);
  float sunHaloAmt = (exp(-off / 26.0) * 0.28 + exp(-off / 90.0) * 0.14) * seen * smoothstep(0.0, 0.2, uOpen) * uFull;
  slotCol += vec3(1.0, 0.60, 0.24) * sunHaloAmt * (1.0 - inS);

  // ---- 3D 立体月球（带陨石坑、年轻撞击射线、太阳盈亏光相位） ----
  float inK = smoothstep(px, -px, rk - RK);
  if (inK > 0.0) {
    vec2 q = (p - uK) / RK;
    float r2 = dot(q, q);
    float z = sqrt(max(1.0 - r2, 0.0004));
    vec3 nw = normalize(vec3(q, z));
    vec3 nl = nw * uRot;

    vec4 n1 = noised(nl * 2.1 + 11.0);
    vec4 n2 = noised(nl * 5.3 + 3.0);
    vec4 n3 = noised(nl * 13.0);
    vec4 n4 = noised(nl * 31.0 + 7.0);
    vec3 g = uRot * (n2.yzw * 0.044 + n3.yzw * 0.034 + n4.yzw * 0.024);

    float mare = smoothstep(0.40, 0.62, n1.x * 0.70 + n2.x * 0.30);
    float al = 1.0;

    for (int i = 0; i < ${CRATER_COUNT}; i++) {
      vec3 v = nw - uC[i].xyz;
      float d2 = dot(v, v);
      float r = fract(uC[i].w);
      float k = floor(uC[i].w) / 7.5;
      if (d2 < r * r * 4.0) {
        float d = sqrt(d2) / max(r, 1e-4);
        float a = (d - 0.70) / 0.30;
        float b = (d - 1.16) / 0.22;
        g += (v / (d * r + 1e-4)) * (exp(-a * a) - 0.22 * exp(-b * b)) * k;
        al *= 1.0 - 0.20 * smoothstep(1.02, 0.60, d) * k;
      }
    }

    vec3 yv = nw - uY.xyz;
    float yl = max(length(yv), 1e-4);
    float yd = yl / max(uY.w, 1e-4);
    float rays = smoothstep(0.40, 0.78, noised((yv * uRot) / yl * 4.6 + 2.0).x) *
      exp(-yd * 0.20) * smoothstep(0.9, 1.6, yd) + 0.55 * exp(-yd * yd * 0.45);
    al += 0.42 * rays;

    g -= nw * dot(g, nw);
    vec3 nn = normalize(nw - g * smoothstep(0.06, 0.42, z));
    vec3 ma = vec3(0.80, 0.785, 0.76) * mix(1.0, 0.64, mare * (1.0 - 0.6 * rays)) * al * (0.90 + 0.18 * n3.x);

    float hemi = 0.5 + 0.5 * dot(nn, normalize(vec3(-0.15, 0.50, 0.85)));
    vec3 m = ma * sky * (0.18 + 0.44 * hemi * hemi + 0.36 * max(dot(nn, KEY), 0.0) +
      vec3(0.18, 0.15, 0.13) * max(-nn.y, 0.0));

    float ds = length(S - uK);
    float mid = 0.5 * (max(ds - RS, RK) + ds + RS);
    vec3 L = vec3(uDir * mid / RK, mix(-0.34, 0.42, smoothstep(105.0, 2.0 * A, ds))) - nw;
    float dl = max(length(L), 1e-4);
    L /= dl;
    float lam = smoothstep(-0.10, 1.05, dot(nn, L)) * smoothstep(-0.22, 0.20, dot(nw, L));
    m += ma * mix(sun, vec3(dot(sun, vec3(0.34))), 0.28 * day) * lam *
      (1.0 - exp(-uThick / 14.0)) * 4.6 / (0.55 + dl * dl * 0.34);

    // 夜晚微弱冷暖反光 + 日冕攀上月球边缘
    m += ma * vec3(0.008, 0.0085, 0.012) * (0.14 + 0.95 * max(dot(nn, normalize(vec3(-0.50, 0.62, 0.60))), 0.0)) * (1.0 - uAda) * uCor;
    float ed = 1.0 - sqrt(min(r2, 1.0));
    m += cc * (exp(-ed * 55.0) * (0.20 + 0.46 * uGlow) + exp(-ed * 9.0) * 0.03 * far) * uCor * max(strm, 0.45);

    slotCol = mix(slotCol, m, inK);
  }

  // ---- 日全食临界瞬间的贝利珠 ----
  vec3 beadCol = vec3(0.0);
  if (uBead * uFull > 0.0) {
    vec2 b = p - (uK + uDir * (RK + 0.8));
    float bd2 = dot(b, b);
    float core = exp(-bd2 / 44.0) * 4.2 + 1.15 / pow(1.0 + bd2 / 190.0, 1.4) + 0.32 / pow(1.0 + bd2 / 1500.0, 1.5);
    float arc = exp(-abs(rk - RK - 0.4) / 1.9) * exp(-max(1.0 - dot(kd, uDir), 0.0) * 10.0);
    beadCol = (vec3(1.0, 0.82, 0.56) * core + vec3(1.0, 0.28, 0.05) * (arc * 1.65 + 0.32 / pow(1.0 + bd2 / 4200.0, 1.5))) * uBead * uFull;
    slotCol += beadCol;
  }

  slotCol *= uEv;
  slotCol = pow(vec3(shoulder(slotCol.r), shoulder(slotCol.g), shoulder(slotCol.b)), vec3(1.0 / 2.2));
  slotCol += (hash(gl_FragCoord.xy + fract(uT) * 61.0) + hash(gl_FragCoord.xy * 1.7 + 9.1) - 1.0) / 255.0;

  // ---- 凹槽外部透明区域：只保留柔和投影、描边、太阳暖晕与日冕散射 ----
  float pillAlpha = max(inT, inK);
  float outerMask = (1.0 - pillAlpha) * canvasFade;

  // 药丸外极细腻的立体描边与接触投影
  float rimShadow = exp(-max(sd, 0.0) / 10.0) * (1.0 - inT) * mix(0.45, 0.14, uAda);
  float rimEdge = exp(-abs(sd - 1.4) / 1.6) * mix(0.32, 0.54, uAda);
  vec3 outerShadowCol = mix(vec3(0.01, 0.009, 0.008), vec3(0.16, 0.13, 0.10), uAda);
  vec3 outerEdgeCol = mix(vec3(0.36, 0.32, 0.28), vec3(1.0, 0.99, 0.97), uAda);

  // 太阳外溢柔光（浅色态与黎明瞬间）
  float extSunGlow = exp(-max(off, 0.0) / 36.0) * 0.42 * smoothstep(0.0, 0.25, uOpen) * uFull * seen;
  vec3 extSunCol = vec3(1.0, 0.72, 0.36) * extSunGlow;

  // 日冕外散光晕（深色态与日食瞬间）
  float extCorAmt = clamp(corIntensity * uCor * 0.92, 0.0, 1.0);
  vec3 extCorCol = cc * extCorAmt;

  // 贝利珠外散耀斑
  vec3 extBeadMapped = pow(vec3(shoulder(beadCol.r), shoulder(beadCol.g), shoulder(beadCol.b)), vec3(1.0 / 2.2));
  float extBeadAmt = clamp(max(extBeadMapped.r, max(extBeadMapped.g, extBeadMapped.b)), 0.0, 1.0);

  // 合成外部预乘 alpha
  float outA = clamp(rimShadow + rimEdge * 0.5 + extSunGlow * 0.75 + extCorAmt * 0.78 + extBeadAmt * 0.9, 0.0, 1.0) * outerMask;
  vec3 outRgb = (
    outerShadowCol * rimShadow +
    outerEdgeCol * (rimEdge * 0.48) +
    extSunCol * 0.72 +
    extCorCol * 0.78 +
    extBeadMapped * 0.9
  ) * outerMask;
  outRgb = clamp(outRgb, vec3(0.0), vec3(outA));

  // 将不透明的药丸主体叠放在外部柔光之上（Premultiplied Over）
  float finalA = pillAlpha + outA * (1.0 - pillAlpha);
  vec3 finalRgb = clamp(slotCol * pillAlpha + outRgb * (1.0 - pillAlpha), vec3(0.0), vec3(finalA));
  gl_FragColor = vec4(finalRgb, finalA);
}
`

const PARTICLE_VERT = `
precision highp float;

attribute vec4 a;
attribute float f;

uniform vec2 uRes;
uniform vec2 uViewport;
uniform vec2 uOrigin;
uniform float uDpr;
uniform float uT;
uniform float uGlobalAlpha;
uniform float uLightBg;

varying vec3 vC;
varying vec4 vS;
varying vec4 vP;
varying vec3 vG;

vec2 path(float prog, vec2 target, float targetDist, float baseAngle) {
  float k = 1.0 - clamp(prog, 0.0, 1.0);
  float e = 1.0 - pow(k, 2.5);
  float swirl = (2.15 + 0.25 * a.z) * mix(1.0, 0.68, smoothstep(260.0, 1450.0, targetDist));
  float w = baseAngle - swirl * pow(k, 1.75);
  w += 0.08 * sin(w * 3.0 + e * 4.0) * k;
  float r = mix(18.0, targetDist, e);
  return uOrigin + r * vec2(cos(w), sin(w));
}

vec3 hue(float t) {
  vec3 c = mix(vec3(1.0, 0.76, 0.28), vec3(1.0, 0.36, 0.06), smoothstep(0.0, 0.20, t));
  c = mix(c, vec3(1.0, 0.14, 0.32), smoothstep(0.18, 0.42, t));
  c = mix(c, vec3(0.44, 0.32, 1.0), smoothstep(0.40, 0.66, t));
  vec3 tailCol = mix(
    vec3(0.76, 0.86, 1.0),
    vec3(1.0, 0.90, 0.74),
    step(0.6, fract(a.z * 7.0))
  );
  vec3 tailLight = mix(
    vec3(0.30, 0.38, 0.88),
    vec3(0.92, 0.44, 0.12),
    step(0.55, fract(a.z * 7.0))
  );
  return mix(c, mix(tailCol, tailLight, uLightBg), smoothstep(0.64, 0.92, t));
}

void main() {
  vec2 target = a.xy * uViewport;
  vec2 d = target - uOrigin;
  float rawDist = length(d);
  float targetDist = max(rawDist, 26.0);
  float baseAngle = rawDist > 1e-3 ? atan(d.y, d.x) : 0.0;

  vec2 q = path(f, target, targetDist, baseAngle);
  vec2 v = q - path(max(0.0, f - 0.015), target, targetDist, baseAngle);

  float own = fract(a.z * 13.0);
  float star = smoothstep(0.62, 1.0, f);
  float still = smoothstep(0.80, 1.0, f);
  float arrive = smoothstep(0.78, 0.94, f) * (1.0 - smoothstep(0.94, 1.0, f));
  float beat = 0.5 + 0.5 * sin(uT * (1.2 + 2.5 * own) + a.z * 90.0) * sin(uT * (0.6 + 1.2 * a.z) + own * 40.0);
  float gleam = still * pow(max(0.0, sin(uT * (0.28 + 0.22 * own) + a.z * 50.0)), 36.0);

  float l = length(v);
  float len = min(l * (0.76 + 0.60 * a.z), 28.0) * (1.0 - smoothstep(0.72, 0.94, f));
  float wid = mix(0.68 + 0.45 * own, 0.65 + 0.96 * a.w, star);

  float nearFade = smoothstep(14.0, 30.0, rawDist);
  float power = pow(max(a.w, 0.16), 0.50) * (1.0 - 0.32 * beat * (1.2 - a.w)) * (1.1 + 1.15 * arrive + 0.75 * gleam);
  vG = vec3(
    5.0 + 10.0 * a.w,
    0.52 * still * smoothstep(0.20, 0.85, a.w),
    still * smoothstep(0.70, 1.0, a.w) * (0.62 + 0.34 * beat + 0.85 * gleam)
  );

  float boxSize = 2.0 * max(len + wid * 4.0, still * max(vG.x * 2.5 * step(0.20, a.w), 24.0 * step(0.01, vG.z)));
  vec2 dir = l > 1e-3 ? v / l : vec2(1.0, 0.0);
  q -= dir * len * 0.62;

  vec2 ndc = (q * uDpr * 2.0) / uRes - 1.0;
  gl_Position = vec4(ndc, 0.0, 1.0);
  gl_PointSize = max(boxSize * uDpr, 2.0);

  vC = hue(clamp(f * 1.10 + (a.z - 0.5) * 0.16, 0.0, 1.0));
  vS = vec4(dir, len, wid);
  float edgeIn = smoothstep(0.0, 0.08, f);
  vP = vec4(q, boxSize, nearFade * edgeIn * mix(0.42 + 0.56 * fract(a.z * 29.0), power, star) * uGlobalAlpha);
}
`

const PARTICLE_FRAG = `
precision highp float;

uniform float uLightBg;

varying vec3 vC;
varying vec4 vS;
varying vec4 vP;
varying vec3 vG;

void main() {
  vec2 u = (gl_PointCoord - 0.5) * vec2(1.0, -1.0) * vP.z;
  vec2 k = abs(u);

  float x = dot(u, vS.xy);
  float y = dot(u, vec2(-vS.y, vS.x));
  float fast = smoothstep(0.2, 2.2, vS.z / max(vS.w, 0.1));
  float t = smoothstep(-1.0, 0.95, x / max(vS.z, 0.01));

  float w = vS.w * mix(1.0, 0.34 + 0.72 * t, fast);
  float e = max(abs(x) - vS.z, 0.0);
  float d = (e * e + y * y) / max(w * w, 0.01);

  float core = exp(-d * 1.38) * mix(1.0, t * t, fast);
  float r = length(u);
  float far = 1.0 - smoothstep(0.36, 0.5, r / max(vP.z, 0.1));
  float halo = vG.y * (0.55 * exp(-r / max(0.23 * vG.x, 0.1)) + 0.20 * exp(-r / max(0.62 * vG.x, 0.1)));
  float rays = vG.z * 0.68 * (exp(-k.y * 2.4 - k.x * 0.18) + exp(-k.x * 2.4 - k.y * 0.18)) * smoothstep(24.0, 4.0, k.x + k.y);

  float i = (core + (halo + rays) * far) * vP.w;
  if (i <= 0.002) discard;

  vec3 darkCol = mix(
    vC,
    vec3(1.0, 0.96, 0.88),
    mix(0.26, 0.72, step(vS.z, 0.01)) * exp(-d * mix(4.8, 2.0, step(vS.z, 0.01)))
  );
  vec3 saturated = clamp(vC * vec3(0.95, 0.72, 0.88) * 0.88, 0.0, 1.0);
  vec3 lightCol = mix(
    saturated,
    mix(saturated, vec3(1.0, 0.82, 0.58), 0.32),
    exp(-d * 3.6) * 0.45
  );
  vec3 col = mix(darkCol, lightCol, uLightBg);
  float alpha = clamp(i * mix(1.0, 0.92, uLightBg), 0.0, 1.0);
  gl_FragColor = vec4(clamp(col * alpha, vec3(0.0), vec3(alpha)), alpha);
}
`

function compileShader(gl, type, src) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, src)
  gl.compileShader(shader)
  return shader
}

function linkProgram(gl, vertSrc, fragSrc, attribs) {
  const prog = gl.createProgram()
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc)
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc)
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  attribs.forEach((name, idx) => gl.bindAttribLocation(prog, idx, name))
  gl.linkProgram(prog)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    return null
  }
  return prog
}

// ---------- 全局单例星轨粒子旋涡 ----------

let particleSystem = null

function createParticleSystem() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.position = 'fixed'
  canvas.style.inset = '0'
  canvas.style.width = '100vw'
  canvas.style.height = '100vh'
  canvas.style.pointerEvents = 'none'
  canvas.style.zIndex = '1200'
  canvas.style.display = 'none'
  document.body.appendChild(canvas)

  const gl = canvas.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
  })
  const prog = gl && linkProgram(gl, PARTICLE_VERT, PARTICLE_FRAG, ['f', 'a'])
  if (!gl || !prog) {
    canvas.remove()
    return null
  }

  const rand = mulberry32(19)
  const attrs = new Float32Array(PARTICLE_COUNT * 4)
  const progress = new Float32Array(PARTICLE_COUNT)
  const delays = new Float32Array(PARTICLE_COUNT)
  const durations = new Float32Array(PARTICLE_COUNT)
  const randDur = new Float32Array(PARTICLE_COUNT)

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    let u = 0
    let v = 0
    if (i < HERO_STAR_COUNT) {
      let bestMinDist = -1
      for (let c = 0; c < 10; c++) {
        const cu = rand() * 1.06 - 0.03
        const cv = rand() * 1.06 - 0.03
        let minDist = 9
        for (let j = 0; j < i; j++) {
          const d = Math.hypot((attrs[j * 4] - cu) * 1.5, attrs[j * 4 + 1] - cv)
          if (d < minDist) minDist = d
        }
        if (minDist > bestMinDist) {
          bestMinDist = minDist
          u = cu
          v = cv
        }
      }
    } else if (rand() < 0.15) {
      // 少量星点柔和偏向右上源头附近，增强爆发层次又不破坏全屏铺满感
      u = 0.56 + rand() ** 0.75 * 0.47
      v = 0.48 + rand() ** 0.75 * 0.55
    } else {
      u = rand() * 1.06 - 0.03
      v = rand() * 1.06 - 0.03
    }
    const seed = rand()
    const brightness = i < HERO_STAR_COUNT ? 0.58 + 0.42 * rand() ** 2.0 : 0.24 + 0.42 * ((i * 0.618) % 1)
    attrs.set([u, v, seed, brightness], i * 4)
    randDur[i] = rand()
  }

  const attrBuf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, attrBuf)
  gl.bufferData(gl.ARRAY_BUFFER, attrs, gl.STATIC_DRAW)

  const progBuf = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, progBuf)
  gl.bufferData(gl.ARRAY_BUFFER, progress, gl.DYNAMIC_DRAW)

  gl.enableVertexAttribArray(0)
  gl.enableVertexAttribArray(1)
  gl.bindBuffer(gl.ARRAY_BUFFER, attrBuf)
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0)

  gl.useProgram(prog)
  const locRes = gl.getUniformLocation(prog, 'uRes')
  const locViewport = gl.getUniformLocation(prog, 'uViewport')
  const locOrigin = gl.getUniformLocation(prog, 'uOrigin')
  const locDpr = gl.getUniformLocation(prog, 'uDpr')
  const locT = gl.getUniformLocation(prog, 'uT')
  const locGlobalAlpha = gl.getUniformLocation(prog, 'uGlobalAlpha')
  const locLightBg = gl.getUniformLocation(prog, 'uLightBg')

  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

  let rafId = 0
  let mode = 'toDark'
  let startTime = 0
  let originX = 0
  let originY = 0
  let viewW = 1280
  let viewH = 800
  let dpr = 1

  const resize = () => {
    viewW = window.innerWidth
    viewH = window.innerHeight
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.max(1, Math.round(viewW * dpr))
    canvas.height = Math.max(1, Math.round(viewH * dpr))
    gl.viewport(0, 0, canvas.width, canvas.height)
  }

  const computeTiming = () => {
    const ox = originX
    const oyGl = viewH - originY
    const diag = Math.max(Math.hypot(viewW, viewH), 1)
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const tx = attrs[i * 4] * viewW
      const ty = attrs[i * 4 + 1] * viewH
      const seed = attrs[i * 4 + 2]
      const distNorm = clamp(Math.hypot(tx - ox, ty - oyGl) / diag, 0, 1)
      if (mode === 'toDark') {
        delays[i] = seed * 0.14 + distNorm * 0.18
        durations[i] = 0.72 + distNorm * 0.48 + randDur[i] * 0.22
      } else {
        delays[i] = (1 - distNorm) * 0.12 + seed * 0.08
        durations[i] = 0.85 + distNorm * 0.28 + randDur[i] * 0.14
      }
    }
  }

  const tick = (now) => {
    rafId = 0
    const elapsed = Math.max(0, (now - startTime) / 1000)
    const totalDur = mode === 'toDark' ? 2.55 : 1.45

    if (elapsed >= totalDur) {
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      canvas.style.display = 'none'
      return
    }

    let globalAlpha
    if (mode === 'toDark') {
      globalAlpha = 1 - smoothstep(1.65, 2.52, elapsed)
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        progress[i] = clamp((elapsed - delays[i]) / durations[i], 0, 1)
      }
    } else {
      globalAlpha = smoothstep(0, 0.15, elapsed) * (1 - smoothstep(1.22, 1.45, elapsed))
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const local = clamp((elapsed - delays[i]) / durations[i], 0, 1)
        progress[i] = 1 - local
      }
    }

    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.useProgram(prog)
    gl.bindBuffer(gl.ARRAY_BUFFER, progBuf)
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, progress)
    gl.vertexAttribPointer(0, 1, gl.FLOAT, false, 0, 0)

    gl.uniform2f(locRes, canvas.width, canvas.height)
    gl.uniform2f(locViewport, viewW, viewH)
    gl.uniform2f(locOrigin, originX, viewH - originY)
    gl.uniform1f(locDpr, dpr)
    gl.uniform1f(locT, elapsed)
    gl.uniform1f(locGlobalAlpha, globalAlpha)
    gl.uniform1f(locLightBg, mode === 'toLight' ? 1 : 0)
    gl.drawArrays(gl.POINTS, 0, PARTICLE_COUNT)

    rafId = window.requestAnimationFrame(tick)
  }

  return {
    trigger(x, y, toDark) {
      resize()
      originX = x
      originY = y
      mode = toDark ? 'toDark' : 'toLight'
      computeTiming()
      startTime = performance.now()
      canvas.style.display = 'block'
      if (!rafId) rafId = window.requestAnimationFrame(tick)
    },
  }
}

export function triggerEclipseParticles({ originX, originY, toDark, reducedMotion }) {
  if (reducedMotion || typeof window === 'undefined') return
  if (!particleSystem) particleSystem = createParticleSystem()
  particleSystem?.trigger(originX, originY, toDark)
}

// ---------- 按钮本体 WebGL 渲染与物理控制 ----------

export function createEclipseButtonRenderer(canvas, button, options) {
  const {
    initialDark = false,
    sound = true,
    onRequestTheme,
    onFallback,
  } = options

  const gl = canvas.getContext('webgl', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
  })
  // 轨道两端保持正圆，仅拉长中间的滑动距离。手机菜单沿用原始比例。
  const style = getComputedStyle(button)
  const trackWidth = parseFloat(style.getPropertyValue('--toggle-width')) || 76
  const trackHeight = parseFloat(style.getPropertyValue('--toggle-height'))
  const A = trackHeight ? RT * (trackWidth / trackHeight - 1) : 112
  const logicalWidth = 2 * (A + RT)
  const prog = gl && linkProgram(gl, FULLSCREEN_VERT, buttonFragment(A), ['p'])
  if (!gl || !prog) {
    onFallback?.()
    return null
  }

  const quad = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, quad)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  gl.useProgram(prog)
  const uniforms = {}
  for (const name of [
    'uRes',
    'uK',
    'uDir',
    'uHalf',
    'uU',
    'uOpen',
    'uThick',
    'uCor',
    'uBead',
    'uT',
    'uEv',
    'uAda',
    'uGlow',
    'uFull',
    'uRot',
    'uC',
    'uY',
  ]) {
    uniforms[name] = gl.getUniformLocation(prog, name)
  }

  const reducedMotion = typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const audio = new EclipseAudio()
  audio.enabled = sound

  const restX = (dark) => (dark ? A : -A)
  const state = {
    night: initialDark,
    x: restX(initialDark),
    y: 0,
    vx: 0,
    vy: 0,
    lx: 0,
    ly: 0,
    go: 9,
    still: true,
    hand: null,
    dragged: false,
    movedAt: -9,
    dir: [1, 0],
    ada: initialDark ? 0 : 1,
    glow: 0,
    full: initialDark ? 0 : 1,
    loose: initialDark,
    t: 4,
    out: initialDark,
    pendingBurst: false,
    u: trackWidth / logicalWidth,
    uu: trackWidth / logicalWidth,
    halfW: 366,
    halfH: 255,
  }

  let rafId = 0
  let lastTime = 0
  let lastDrawTime = 0
  let isVisible = true
  let disposed = false

  const rotMat = new Float32Array(9)
  const craterBuf = new Float32Array(CRATER_COUNT * 4)

  const getSunScreenPos = () => {
    const rect = button.getBoundingClientRect()
    return {
      originX: rect.left + rect.width * 0.5 + rect.width * A / logicalWidth,
      originY: rect.top + rect.height * 0.5,
    }
  }

  const toLogical = (event) => {
    const rect = button.getBoundingClientRect()
    return [
      (event.clientX - rect.left - rect.width * 0.5) / state.u,
      (rect.top + rect.height * 0.5 - event.clientY) / state.u,
    ]
  }

  const draw = () => {
    if (disposed || canvas.width === 0 || canvas.height === 0) return
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.useProgram(prog)
    gl.bindBuffer(gl.ARRAY_BUFFER, quad)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

    const dx = A - state.x
    const dy = -state.y
    const dist = Math.hypot(dx, dy)
    const openRaw = sunVisibleFraction(dist)
    const open = openRaw * state.full ** 2.4
    const thick = clamp(dist + RS - RK, 0, 166)
    if (dist > 0.01) state.dir = [dx / dist, dy / dist]

    gl.uniform2f(uniforms.uRes, canvas.width, canvas.height)
    gl.uniform2f(uniforms.uHalf, state.halfW, state.halfH)
    gl.uniform1f(uniforms.uU, state.uu)
    gl.uniform2f(uniforms.uK, state.x, state.y)
    gl.uniform2f(uniforms.uDir, state.dir[0], state.dir[1])
    gl.uniform1f(uniforms.uOpen, open)
    gl.uniform1f(uniforms.uFull, state.full)
    gl.uniform1f(uniforms.uThick, thick)
    gl.uniform1f(uniforms.uCor, 1 - smoothstep(0, 0.18, openRaw))
    gl.uniform1f(uniforms.uBead, smoothstep(0, 2.2, thick) * (1 - smoothstep(4, 26, thick)))
    gl.uniform1f(uniforms.uT, state.t)
    gl.uniform1f(uniforms.uEv, 1 + 0.1 * (1 - state.ada) * smoothstep(0.02, 0.6, open))
    gl.uniform1f(uniforms.uAda, state.ada)
    gl.uniform1f(uniforms.uGlow, state.glow)

    const lon = (state.x + A) / RK + MOON_LON_OFFSET
    const lat = MOON_LAT_OFFSET - state.y / RK
    const cl = Math.cos(lon)
    const sl = Math.sin(lon)
    const ca = Math.cos(lat)
    const sa = Math.sin(lat)
    rotMat.set([
      cl, 0, -sl,
      sl * sa, ca, cl * sa,
      sl * ca, -sa, cl * ca,
    ])
    gl.uniformMatrix3fv(uniforms.uRot, false, rotMat)

    const rotate = (v) => [
      rotMat[0] * v[0] + rotMat[3] * v[1] + rotMat[6] * v[2],
      rotMat[1] * v[0] + rotMat[4] * v[1] + rotMat[7] * v[2],
      rotMat[2] * v[0] + rotMat[5] * v[1] + rotMat[8] * v[2],
    ]

    let count = 0
    for (let i = 0; i < MOON_CRATERS.length && count < CRATER_COUNT; i++) {
      const c = MOON_CRATERS[i]
      const rv = rotate(c)
      if (rv[2] > -c[3] * 1.6) {
        craterBuf.set([rv[0], rv[1], rv[2], c[3] + c[4]], count * 4)
        count++
      }
    }
    for (; count < CRATER_COUNT; count++) {
      craterBuf.set([0, 0, 9, 0.01], count * 4)
    }
    gl.uniform4fv(uniforms.uC, craterBuf)

    const yv = rotate(YOUNG_CRATER)
    gl.uniform4f(uniforms.uY, yv[0], yv[1], yv[2], 0.075)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  const step = (dt) => {
    const hand = state.hand
    let targetX = restX(state.night) + state.lx
    let targetY = state.ly
    const nowSec = performance.now() / 1000

    if (hand?.drag) {
      const clampedX = clamp(hand.x + hand.ox, -A, A)
      const overX = hand.x + hand.ox - clampedX
      const overY = hand.y + hand.oy
      const overDist = Math.hypot(overX, overY)
      const scale = overDist > OVERFLOW_DRAG ? OVERFLOW_DRAG / overDist : 1
      targetX = clampedX + overX * scale
      targetY = overY * scale
    } else if (state.night && (state.lx || state.ly) && nowSec - state.movedAt > 1.3) {
      state.lx = 0
      state.ly = 0
    }

    state.go += dt
    const omega = hand?.drag ? 48 : state.still ? 12 : 4.2 + 6.2 * smoothstep(0, 0.32, state.go)
    const zeta = hand?.drag ? 0.95 : 0.985
    ;[state.x, state.vx] = springStep(state.x, state.vx, targetX, omega, zeta, dt)
    ;[state.y, state.vy] = springStep(state.y, state.vy, targetY, omega, zeta, dt)

    const distToTarget = Math.hypot(state.x - targetX, state.y - targetY)
    const speed = Math.hypot(state.vx, state.vy)
    if (!state.still && !hand?.drag && distToTarget < 1.2 && speed < 12) {
      state.still = true
      audio.play('knock', 0.34)
    }

    const settled = distToTarget < 0.02 && speed < 0.08 && !hand?.drag
    if (settled) {
      state.x = targetX
      state.y = targetY
      state.vx = 0
      state.vy = 0
    }

    const openRaw = sunVisibleFraction(Math.hypot(A - state.x, state.y))
    const fullTarget = openRaw < 0.01 ? 0 : 1
    state.full += (fullTarget - state.full) * (1 - Math.exp(-dt / (fullTarget < state.full ? 0.14 : 0.24)))
    if (Math.abs(state.full - fullTarget) < 0.005) state.full = fullTarget
    state.glow = clamp((1 - openRaw) * 1.15 - Math.abs(state.full - 0.5) * 0.2, 0, 1) * (1 - state.full * 0.65)

    const adaTarget = smoothstep(0, 0.32, openRaw * state.full ** 2.2)
    state.ada += (adaTarget - state.ada) * (1 - Math.exp(-dt / (adaTarget < state.ada ? 0.72 : 0.24)))
    const adaSettled = Math.abs(state.ada - adaTarget) < 0.004
    if (adaSettled) state.ada = adaTarget

    if (openRaw < 0.2) state.t += dt

    if (state.pendingBurst && state.night && openRaw < 0.3) {
      state.pendingBurst = false
      const { originX, originY } = getSunScreenPos()
      triggerEclipseParticles({ originX, originY, toDark: true, reducedMotion })
    }

    if (state.loose !== openRaw < (state.loose ? 0.6 : 0.4)) {
      state.loose = !state.loose
      audio.play(state.loose ? 'out' : 'home', 0.16)
    }
    if (!state.out && openRaw < 0.003) {
      state.out = true
      audio.play('dusk', 0.4)
    } else if (state.out && openRaw > 0.04) {
      state.out = false
      audio.play('dawn', 0.22)
    }
    audio.setRollSpeed(speed)

    return !settled || !adaSettled || Math.abs(state.full - fullTarget) > 0 || (state.night && (state.lx !== 0 || state.ly !== 0))
  }

  const loop = (now) => {
    rafId = 0
    if (disposed) return
    const dt = Math.min((now - lastTime) / 1000, 0.05)
    lastTime = now
    const active = step(dt)
    const breathe = state.night && !reducedMotion

    if (active || now - lastDrawTime > 33) {
      draw()
      lastDrawTime = now
    }
    if ((active || breathe) && isVisible) {
      rafId = window.requestAnimationFrame(loop)
    }
  }

  const wake = () => {
    if (disposed || rafId || !isVisible) return
    lastTime = performance.now()
    rafId = window.requestAnimationFrame(loop)
  }

  const resize = () => {
    const bw = button.clientWidth || trackWidth
    const cw = canvas.clientWidth || 192
    const ch = canvas.clientHeight || 148
    if (cw <= 0 || ch <= 0) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.max(1, Math.round(cw * dpr))
    canvas.height = Math.max(1, Math.round(ch * dpr))
    gl.viewport(0, 0, canvas.width, canvas.height)
    state.u = bw / logicalWidth
    state.uu = state.u * (canvas.width / cw)
    state.halfW = cw * 0.5 / state.u
    state.halfH = ch * 0.5 / state.u
    draw()
  }

  const place = (dark) => {
    state.night = dark
    state.x = restX(dark)
    state.y = 0
    state.vx = 0
    state.vy = 0
    state.lx = 0
    state.ly = 0
    state.still = true
    state.ada = dark ? 0 : 1
    state.full = dark ? 0 : 1
    state.glow = dark ? 0.35 : 0
    state.out = dark
    state.loose = dark
    state.pendingBurst = false
    draw()
    wake()
  }

  const turn = (dark, emitEffects = true) => {
    audio.ensure()
    if (reducedMotion) {
      place(dark)
      return
    }
    state.night = dark
    state.lx = 0
    state.ly = 0
    state.go = 0
    state.still = false
    if (emitEffects) {
      if (dark) {
        state.pendingBurst = true
      } else {
        state.pendingBurst = false
        const { originX, originY } = getSunScreenPos()
        triggerEclipseParticles({ originX, originY, toDark: false, reducedMotion })
      }
    } else {
      state.pendingBurst = false
    }
    wake()
  }

  const ro = new ResizeObserver(resize)
  ro.observe(button)
  const io = new IntersectionObserver(([entry]) => {
    isVisible = entry.isIntersecting
    if (isVisible) wake()
  })
  io.observe(button)

  const handleContextLost = (e) => {
    e.preventDefault()
    onFallback?.()
  }
  canvas.addEventListener('webglcontextlost', handleContextLost)

  resize()
  wake()

  return {
    place,
    turn,
    setSound(enabled) {
      audio.enabled = enabled
    },
    wasDragged() {
      return state.dragged
    },
    clearDragged() {
      state.dragged = false
    },
    pointerDown(event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      audio.ensure()
      const [lx, ly] = toLogical(event)
      state.dragged = false
      state.hand = {
        id: event.pointerId,
        x: lx,
        y: ly,
        x0: lx,
        y0: ly,
        ox: state.x - lx,
        oy: state.y - ly,
        on: Math.hypot(state.x - lx, state.y - ly) < 120,
        drag: false,
      }
      button.setPointerCapture(event.pointerId)
    },
    pointerMove(event) {
      const [lx, ly] = toLogical(event)
      const hand = state.hand
      if (hand) {
        if (hand.id !== event.pointerId) return
        hand.x = lx
        hand.y = ly
        if (!hand.drag && hand.on && !reducedMotion && Math.hypot(lx - hand.x0, ly - hand.y0) > 5) {
          hand.drag = true
          state.dragged = true
          state.still = false
          state.lx = 0
          state.ly = 0
        }
        if (hand.drag) wake()
      } else if (event.pointerType !== 'touch' && !reducedMotion && state.still) {
        if (state.night) {
          const ex = lx - A
          const ey = ly
          const d = Math.hypot(ex, ey) || 1
          const push = 6.5 * smoothstep(0.2 * RK, 0.65 * RK, d) * (1 - smoothstep(1.3 * RK, 1.9 * RK, d))
          state.lx = (-ex / d) * push
          state.ly = (-ey / d) * push
          state.movedAt = performance.now() / 1000
        } else {
          state.lx = slotSdf(lx, ly, A) < 18 ? 7 : 0
        }
        wake()
      }
    },
    pointerUp(event) {
      const hand = state.hand
      if (!hand || hand.id !== event.pointerId) return
      if (button.hasPointerCapture(event.pointerId)) {
        button.releasePointerCapture(event.pointerId)
      }
      state.hand = null
      if (!hand.drag) return
      const targetDark = state.x + state.vx * 0.14 > 0
      const changed = targetDark !== state.night
      turn(targetDark, changed)
      if (changed) {
        onRequestTheme?.(targetDark)
      }
    },
    pointerLeave() {
      state.lx = 0
      state.ly = 0
      wake()
    },
    dispose() {
      disposed = true
      if (rafId) window.cancelAnimationFrame(rafId)
      ro.disconnect()
      io.disconnect()
      canvas.removeEventListener('webglcontextlost', handleContextLost)
      audio.dispose()
    },
  }
}
