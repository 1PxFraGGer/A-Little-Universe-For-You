import { Vector2, Vector3, Color } from 'three'
/** Per-frame values. Kept outside React so animation never re-renders the tree. */
export const stage = {
  time: 0, dt: 0.016,
  t: 0, tTarget: 0, tVel: 0,           // smoothed chapter progress 0..1
  pointer: new Vector2(0, 0), pointerSmooth: new Vector2(0, 0), pointerActive: 0,
  pointerWorld: new Vector3(0, 1, 0),
  veil: 0, veilColor: new Color('#000'),
  finale: 0, dome: 0, call: 0, heart: 0, rain: 0, starsLit: 0, bloomPulse: 0,
  intro: 0, introExit: 0,
}
/** Uniform objects shared by every material */
export const U = {
  uTime: { value: 0 },
  uPointer: { value: new Vector3(0, -50, 0) },
  uPointerAmt: { value: 0 },
}
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
export const smooth = (a: number, b: number, x: number) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k) }
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k
export function rng(seed: number) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
