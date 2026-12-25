import { lazy, type ComponentType } from 'react'
const loaders: Array<() => Promise<{ default: ComponentType }>> = [() => import('./Office'), () => import('./Meadow'), () => import('./Fort'), () => import('./Rooftop'), () => import('./Kashmir')]
export const Scenes = loaders.map((l) => lazy(l))
export const preloadScene = (i: number) => { loaders[i]?.() }
const ready = new Set<number>(), waits: Array<{ i: number; f: () => void }> = []
export const markReady = (i: number) => { ready.add(i); for (const w of waits.splice(0)) (w.i === i ? w.f() : waits.push(w)) }
export const markGone = (i: number) => ready.delete(i)
/** resolves once the chapter has mounted and drawn a few frames, so shader compilation hides behind the veil */
export const sceneReady = (i: number) => new Promise<void>((f) => { if (ready.has(i)) f(); else { waits.push({ i, f }); setTimeout(f, 9000) } })
