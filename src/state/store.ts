import { create } from 'zustand'
import { beatCount, config, type HotspotContent } from '../config/universe.config'
import { stage } from './stage'
import { detectQuality, type Quality } from '../hooks/quality'

export type Scene = 'gate' | 'intro' | 'chapter'
interface State {
  scene: Scene; chapter: number; beat: number; playing: boolean
  transition: { from: number; to: number; id: number } | null
  open: HotspotContent | null; found: Record<string, true>
  letter: boolean; letterRead: boolean; finale: boolean
  panel: 'none' | 'settings' | 'keep'
  quality: Quality; autoQuality: boolean; reduced: boolean
  volume: number; muted: boolean; soundOn: boolean
  webgl: boolean; furthest: number
  set: (p: Partial<State>) => void
  gotoBeat: (b: number) => void
  next: () => void; prev: () => void
  gotoChapter: (c: number, beat?: number) => void
  arrive: (c: number, beat?: number) => void
  openSpot: (h: HotspotContent) => void
}
const KEY = 'little-universe-v1'
const load = (): any => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch { return {} } }
const saved = load()
export const hasProgress = typeof saved.chapter === 'number' && (saved.chapter > 0 || saved.beat > 0)
export const savedAt = { chapter: Math.min(4, saved.chapter || 0), beat: saved.beat || 0 }
const prefersReduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
let pendingBeat = 0
export const takePendingBeat = () => { const b = pendingBeat; pendingBeat = 0; return b }

export const useStore = create<State>((set, get) => ({
  scene: 'gate', chapter: 0, beat: 0, playing: true, transition: null, open: null,
  found: saved.found || {}, letter: false, letterRead: !!saved.letterRead, finale: false, panel: 'none',
  quality: saved.quality || detectQuality(), autoQuality: saved.autoQuality ?? true,
  reduced: saved.reduced ?? prefersReduced,
  volume: saved.volume ?? config.music.startVolume, muted: false, soundOn: false,
  webgl: true, furthest: saved.furthest || 0,
  set: (p) => set(p),
  gotoBeat: (b) => {
    const n = beatCount(get().chapter); const beat = Math.max(0, Math.min(n - 1, b))
    stage.tTarget = beat / (n - 1); set({ beat, open: null })
  },
  next: () => {
    const s = get(); if (s.transition || s.letter || s.finale) return
    if (s.beat < beatCount(s.chapter) - 1) s.gotoBeat(s.beat + 1)
    else if (s.chapter < 4) s.gotoChapter(s.chapter + 1)
  },
  prev: () => {
    const s = get(); if (s.transition || s.letter || s.finale) return
    if (s.beat > 0) s.gotoBeat(s.beat - 1)
    else if (s.chapter > 0) s.gotoChapter(s.chapter - 1)
  },
  gotoChapter: (c, beat = 0) => {
    const s = get(); if (s.transition) return
    pendingBeat = beat
    set({ transition: { from: s.scene === 'chapter' ? s.chapter : -1, to: c, id: Date.now() }, open: null, letter: false, panel: 'none' })
  },
  arrive: (c, beat = 0) => {
    const n = beatCount(c); const b = Math.min(beat, n - 1)
    stage.t = stage.tTarget = b / (n - 1); stage.tVel = 0
    stage.finale = 0; stage.dome = 0; stage.call = 0; stage.rain = 0; stage.starsLit = 0
    set({ scene: 'chapter', chapter: c, beat: b, open: null, letter: false, finale: false, playing: true, furthest: Math.max(get().furthest, c) })
  },
  openSpot: (h) => set({ open: h, found: { ...get().found, [h.id]: true } }),
}))

let last = ''
useStore.subscribe((s) => {
  if (s.scene !== 'chapter') return
  const d = JSON.stringify({ chapter: s.chapter, beat: s.beat, found: s.found, letterRead: s.letterRead, quality: s.autoQuality ? undefined : s.quality, autoQuality: s.autoQuality, reduced: s.reduced, volume: s.volume, furthest: s.furthest })
  if (d !== last) { last = d; try { localStorage.setItem(KEY, d) } catch { /* private mode */ } }
})
