/** Every sound is synthesised here. No samples, no licences, nothing to download. */
export type Ctx = BaseAudioContext
export const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12)
const waves = new WeakMap<Ctx, PeriodicWave>()
const pianoWave = (c: Ctx) => { let w = waves.get(c); if (!w) { const a = [0, 1, 0.42, 0.2, 0.13, 0.07, 0.05, 0.025, 0.012]; w = c.createPeriodicWave(new Float32Array(a.length), new Float32Array(a)); waves.set(c, w) } return w }
export function piano(c: Ctx, out: AudioNode, t: number, m: number, v = 0.5, len = 2.6) {
  const f = hz(m), g = c.createGain(), lp = c.createBiquadFilter(), d = len * (m > 76 ? 0.7 : m < 52 ? 1.35 : 1)
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(9000, f * 5 + 900 * v), t); lp.frequency.exponentialRampToValueAtTime(Math.max(260, f * 1.4), t + d * 0.7)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 0.3, t + 0.008); g.gain.exponentialRampToValueAtTime(v * 0.11, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0004, t + d)
  for (const det of [-2.4, 2.1]) { const o = c.createOscillator(); o.setPeriodicWave(pianoWave(c)); o.frequency.value = f; o.detune.value = det; o.connect(lp); o.start(t); o.stop(t + d + 0.05) }
  lp.connect(g); g.connect(out)
}
const ks = new Map<string, AudioBuffer>()
export function guitar(c: Ctx, out: AudioNode, t: number, m: number, v = 0.5) {
  const key = m + ':' + c.sampleRate; let b = ks.get(key)
  if (!b) {
    const sr = c.sampleRate, N = Math.max(2, Math.round(sr / hz(m) - 0.5)), n = Math.floor(sr * 2.8), a = new Float32Array(n), d = new Float32Array(N); let s = m * 9301 + 7, lp = 0
    for (let i = 0; i < N; i++) { s = (s * 16807) % 2147483647; const w = (s / 2147483647) * 2 - 1; lp += (w - lp) * 0.42; d[i] = lp }
    const mean = d.reduce((x, y) => x + y, 0) / N; for (let i = 0; i < N; i++) d[i] -= mean
    const pick = Math.round(N * 0.18), e = d.slice(); for (let i = 0; i < N; i++) d[i] = e[i] - 0.7 * e[(i - pick + N) % N]
    const damp = Math.pow(0.001, 1 / (hz(m) * (m > 64 ? 2.2 : 3.4))); let k = 0, body = 0, pk = 0
    for (let i = 0; i < n; i++) { const x = d[k], y = d[(k + 1) % N]; d[k] = (x * 0.52 + y * 0.48) * damp; k = (k + 1) % N; body += (x - body) * 0.12; a[i] = x * 0.75 + body * 0.6; pk = Math.max(pk, Math.abs(a[i])) }
    for (let i = 0; i < n; i++) a[i] = (a[i] / pk) * Math.min(1, (n - i) / (sr * 0.3)); b = c.createBuffer(1, n, sr); b.copyToChannel(a, 0); ks.set(key, b)
  }
  const s = c.createBufferSource(), g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800 + 3200 * v; s.buffer = b; g.gain.value = v * 0.42; s.connect(lp); lp.connect(g); g.connect(out); s.start(t)
}
export function bell(c: Ctx, out: AudioNode, t: number, m: number, v = 0.3, d = 3.2) {
  const f = hz(m), g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 0.16, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0002, t + d)
  const o = c.createOscillator(), mo = c.createOscillator(), mg = c.createGain(); o.frequency.value = f; mo.frequency.value = f * 3.51; mg.gain.setValueAtTime(f * 1.5 * v, t); mg.gain.exponentialRampToValueAtTime(1, t + d * 0.4); mo.connect(mg); mg.connect(o.frequency); o.connect(g)
  const h = c.createOscillator(), hg = c.createGain(); h.frequency.value = f * 2.01; hg.gain.value = 0.25; h.connect(hg); hg.connect(g); g.connect(out); for (const x of [o, mo, h]) { x.start(t); x.stop(t + d + 0.05) }
}
export function strings(c: Ctx, out: AudioNode, t: number, notes: number[], d: number, v = 0.3, bright = 1) {
  const g = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.4; lp.frequency.setValueAtTime(420 * bright, t); lp.frequency.linearRampToValueAtTime(1250 * bright, t + d * 0.5); lp.frequency.linearRampToValueAtTime(480 * bright, t + d + 1.4)
  const a = Math.min(1.8, d * 0.4); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime((v * 0.13) / Math.sqrt(notes.length), t + a); g.gain.setValueAtTime((v * 0.13) / Math.sqrt(notes.length), t + d - 0.2); g.gain.linearRampToValueAtTime(0, t + d + 1.6)
  for (const m of notes) for (const det of [-7, 0.5, 6.5]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = det + (m % 3); o.connect(lp); o.start(t); o.stop(t + d + 1.7) }
  lp.connect(g); g.connect(out)
}
export function cello(c: Ctx, out: AudioNode, t: number, m: number, d: number, v = 0.5) {
  const f = hz(m), g = c.createGain(), lp = c.createBiquadFilter(), pk = c.createBiquadFilter(), vib = c.createOscillator(), vg = c.createGain()
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(1150 + 700 * v, t + 0.4); pk.type = 'peaking'; pk.frequency.value = 260; pk.gain.value = 5; pk.Q.value = 1
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * 0.15, t + Math.min(0.32, d * 0.35)); g.gain.linearRampToValueAtTime(v * 0.12, t + d * 0.8); g.gain.linearRampToValueAtTime(0, t + d + 0.35)
  vib.frequency.value = 5.1; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * 0.0062, t + Math.min(1, d * 0.6)); vib.connect(vg); vib.start(t); vib.stop(t + d + 0.4)
  for (const [ty, det, k] of [['sawtooth', -3, 0.6], ['sawtooth', 4, 0.5], ['triangle', 0, 0.7]] as const) { const o = c.createOscillator(), q = c.createGain(); q.gain.value = k; o.type = ty; o.frequency.setValueAtTime(f * 0.992, t); o.frequency.linearRampToValueAtTime(f, t + 0.09); o.detune.value = det; vg.connect(o.frequency); o.connect(q); q.connect(lp); o.start(t); o.stop(t + d + 0.4) }
  lp.connect(pk); pk.connect(g); g.connect(out)
}
export function heart(c: Ctx, out: AudioNode, t: number, v = 0.6) {
  for (const [dt, k, f0] of [[0, 1, 74], [0.27, 0.68, 62]] as const) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f0 * 1.35, t + dt); o.frequency.exponentialRampToValueAtTime(f0 * 0.6, t + dt + 0.16); g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(v * k * 0.55, t + dt + 0.016); g.gain.exponentialRampToValueAtTime(0.0005, t + dt + 0.27); o.connect(g); g.connect(out); o.start(t + dt); o.stop(t + dt + 0.32) }
}
export function bird(c: Ctx, out: AudioNode, t: number, seed: number) {
  const r = (n: number) => { const x = Math.sin(seed * 91.7 + n * 47.3) * 43758.5; return x - Math.floor(x) }, n = 2 + Math.floor(r(1) * 4), base = 2300 + r(2) * 1700, p = c.createStereoPanner(); p.pan.value = r(3) * 1.6 - 0.8; p.connect(out)
  for (let i = 0; i < n; i++) { const o = c.createOscillator(), g = c.createGain(), s = t + i * (0.1 + r(4) * 0.09), d = 0.06 + r(5 + i) * 0.07, up = r(9 + i) > 0.45; o.frequency.setValueAtTime(base * (up ? 0.9 : 1.2), s); o.frequency.exponentialRampToValueAtTime(base * (up ? 1.28 : 0.88), s + d); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.022 + 0.015 * r(6), s + d * 0.3); g.gain.linearRampToValueAtTime(0, s + d); o.connect(g); g.connect(p); o.start(s); o.stop(s + d + 0.02) }
}
export function noise(c: Ctx, pink = true) { const n = c.sampleRate * 4, b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const a = b.getChannelData(ch); let l = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; l = pink ? 0.985 * l + 0.12 * w : w; a[i] = pink ? l : w } const k = 4000; for (let i = 0; i < k; i++) a[i] = a[i] * (i / k) + a[n - k + i] * (1 - i / k) } const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = (n - 4000) / c.sampleRate; return s }
export function reverb(c: Ctx, sec = 3.4) { const n = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, n, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const a = b.getChannelData(ch); let l = 0; for (let i = 0; i < n; i++) { const x = i / n, k = 0.55 - 0.45 * x; l += ((Math.random() * 2 - 1) - l) * k; a[i] = l * Math.pow(1 - x, 2.6) * (i < 300 ? i / 300 : 1) } } const v = c.createConvolver(); v.buffer = b; return v }
