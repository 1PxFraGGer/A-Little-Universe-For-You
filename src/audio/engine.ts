import { scores, bird } from './scores'
import { bell, heart, noise, reverb } from './instruments'
import { config } from '../config/universe.config'
import { stage } from '../state/stage'
/** Real music. Drop files into src/assets/music and rebuild:
 *  music.mp3                      plays through the whole journey
 *  intro.mp3, chapter-1.mp3 ... chapter-5.mp3   optional, replace it for that part
 *  Any part without a file keeps its generated music. */
const FILES = import.meta.glob('../assets/music/*.{mp3,m4a,ogg,wav}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const songFor = (ch: number) => { const find = (n: string) => Object.entries(FILES).find(([k]) => k.toLowerCase().replace(/^.*\//, '').replace(/\.\w+$/, '') === n)?.[1]; return find(ch < 0 ? 'intro' : `chapter-${ch + 1}`) || find('music') || '' }
interface Song { url: string; gain: GainNode; src?: AudioBufferSourceNode; dead?: boolean }
interface Track { i: number; gain: GainNode; dry: GainNode; send: GainNode; next: number; bar: number; amb: AudioNode[]; rain?: GainNode; stopAt?: number; real?: boolean }
class Engine {
  ctx: AudioContext | null = null; master!: GainNode; duck!: GainNode; verb!: ConvolverNode; tracks: Track[] = []; timer = 0; heat = 0; vol = config.music.startVolume; muted = false; birds = 0; analyser!: AnalyserNode; song: Song | null = null
  async start() {
    if (!this.ctx) {
      const A = window.AudioContext || (window as any).webkitAudioContext; if (!A) return false
      try { (navigator as any).audioSession && ((navigator as any).audioSession.type = 'playback') } catch { /* older iOS */ }
      const c = (this.ctx = new A({ latencyHint: 'playback' })); this.master = c.createGain(); this.master.gain.value = 0; this.duck = c.createGain(); const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.02; comp.release.value = 0.4
      this.verb = reverb(c); const wet = c.createGain(); wet.gain.value = 1.5; this.verb.connect(wet); wet.connect(this.duck); this.duck.connect(comp); comp.connect(this.master); this.analyser = c.createAnalyser(); this.master.connect(this.analyser); this.master.connect(c.destination)
      document.addEventListener('visibilitychange', () => { if (document.hidden) c.suspend(); else if (!this.muted) c.resume() })
    }
    await this.ctx.resume(); this.setVolume(this.vol); clearInterval(this.timer); this.timer = window.setInterval(() => this.tick(), 120); return this.ctx.state === 'running'
  }
  setVolume(v: number) { this.vol = v; if (this.ctx) this.master.gain.setTargetAtTime(this.muted ? 0 : v * v * 1.7, this.ctx.currentTime, 0.12) }
  setMuted(m: boolean) { this.muted = m; this.setVolume(this.vol) }
  /** -1 intro, 0..4 chapters */
  play(ch: number) {
    const c = this.ctx; if (!c) return; const i = ch + 1; if (this.tracks.some((t) => t.i === i && !t.stopAt)) return
    const now = c.currentTime, X = config.music.crossfadeSeconds, s = scores[i]
    for (const t of this.tracks) if (!t.stopAt) { t.gain.gain.cancelScheduledValues(now); t.gain.gain.setTargetAtTime(0, now, X / 3.2); t.stopAt = now + X * 1.6 }
    const gain = c.createGain(), dry = c.createGain(), send = c.createGain(); gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(s.level, now + (i ? X : 1.2)); gain.connect(dry); gain.connect(send); send.gain.value = s.wet; dry.connect(this.duck); send.connect(this.verb)
    const t: Track = { i, gain, dry, send, next: now + (i ? X * 0.35 : 0.25), bar: 0, amb: [] }; this.ambience(t, s.ambience); this.tracks.push(t); this.heat = 0; const url = songFor(ch); t.real = !!url; this.setSong(url, t)
  }
  /** crossfades to a music file; if the same file continues, it simply keeps playing */
  async setSong(url: string, t: Track) {
    const c = this.ctx!, X = config.music.crossfadeSeconds, old = this.song
    if (old && old.url === url) return
    if (old) { old.dead = true; old.gain.gain.cancelScheduledValues(c.currentTime); old.gain.gain.setTargetAtTime(0, c.currentTime, X / 3.2); this.song = null; setTimeout(() => { try { old.src?.stop() } catch { /* never started */ } old.gain.disconnect() }, X * 1600) }
    if (!url) return
    const song: Song = { url, gain: c.createGain() }; this.song = song; song.gain.gain.value = 0; song.gain.connect(this.duck)
    try {
      const data = await (await fetch(url)).arrayBuffer()
      // decoding at 32 kHz keeps memory low on phones
      const buf = await new OfflineAudioContext(2, 1, 32000).decodeAudioData(data); if (song.dead) return
      let sum = 0, n = 0; const a = buf.getChannelData(0); for (let i = 0; i < a.length; i += 37) { sum += a[i] * a[i]; n++ }
      const level = Math.min(2.5, 0.7 / Math.max(0.01, Math.sqrt(sum / n))) // even out loud and quiet recordings
      const src = c.createBufferSource(); src.buffer = buf; src.loop = true; src.connect(song.gain); src.start(); song.src = src
      song.gain.gain.setValueAtTime(0, c.currentTime); song.gain.gain.linearRampToValueAtTime(level, c.currentTime + X)
    } catch { if (this.song === song) this.song = null; t.real = false } // unreadable file: generated music takes over
  }
  ambience(t: Track, kind?: string) {
    const c = this.ctx!; const mk = (type: BiquadFilterType, f: number, q: number, g: number, pink = true) => { const n = noise(c, pink), b = c.createBiquadFilter(), v = c.createGain(); b.type = type; b.frequency.value = f; b.Q.value = q; v.gain.value = g; n.connect(b); b.connect(v); v.connect(t.gain); n.start(); t.amb.push(n); return { b, v } }
    if (kind === 'wind') { for (const [f, r] of [[380, 0.07], [760, 0.11]]) { const w = mk('bandpass', f, 0.9, 0.05), l = c.createOscillator(), g = c.createGain(), l2 = c.createOscillator(), g2 = c.createGain(); l.frequency.value = r; g.gain.value = f * 0.4; l.connect(g); g.connect(w.b.frequency); l.start(); l2.frequency.value = r * 0.63; g2.gain.value = 0.035; l2.connect(g2); g2.connect(w.v.gain); l2.start(); t.amb.push(l, l2) } }
    if (kind === 'night') mk('lowpass', 260, 0.3, 0.05); if (kind === 'room') mk('lowpass', 420, 0.3, 0.02)
    if (t.i === 3) { const a = mk('highpass', 1100, 0.2, 0, false); const b = mk('bandpass', 520, 0.5, 0); t.rain = c.createGain(); (t as any).rainNodes = [a.v, b.v] }
  }
  tick() {
    const c = this.ctx!; if (c.state !== 'running') return; const now = c.currentTime
    this.tracks = this.tracks.filter((t) => { if (t.stopAt && now > t.stopAt) { t.amb.forEach((a) => { try { (a as any).stop() } catch { /* already stopped */ } }); t.gain.disconnect(); t.send.disconnect(); t.dry.disconnect(); return false } return true })
    for (const t of this.tracks) {
      const s = scores[t.i], b = 60 / s.bpm; if (t.next < now - 1) t.next = now + 0.1
      while (!t.stopAt && t.next < now + 0.6) { if (!t.real) s.bar(c, t.gain, t.next, t.bar++, b, this.heat); t.next += s.beats * b }
      const rn = (t as any).rainNodes as GainNode[] | undefined; if (rn) { rn[0].gain.setTargetAtTime(stage.rain * 0.034, now, 0.5); rn[1].gain.setTargetAtTime(stage.rain * 0.17, now, 0.5) }
      if (s.ambience === 'birds' && !t.stopAt && now > this.birds && stage.rain < 0.3) { bird(c, t.gain, now + 0.1, Math.floor(now * 10)); this.birds = now + 1.6 + Math.random() * 4.5 }
    }
    this.heat += ((stage.finale > 0 ? 0.3 + stage.finale * 0.7 : stage.heart) - this.heat) * 0.04
  }
  /** a little chime whenever something opens */
  touch(ch: number, k = 0) { const c = this.ctx; if (!c || c.state !== 'running' || this.muted) return; const S = [[86, 90, 93], [83, 86, 91], [84, 89, 93], [81, 86, 89], [88, 92, 95]][Math.max(0, ch)]; const t = this.tracks.find((x) => !x.stopAt); if (t) S.forEach((m, i) => bell(c, t.gain, c.currentTime + i * 0.085, m + (k % 2 ? 0 : 0), 0.34)) }
  beat() { const c = this.ctx, t = this.tracks.find((x) => !x.stopAt); if (c && t && !this.muted) for (let i = 0; i < 3; i++) heart(c, t.gain, c.currentTime + 0.05 + i * 0.95, 0.8) }
}
export const audio = new Engine()