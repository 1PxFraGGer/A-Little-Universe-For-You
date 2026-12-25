/** Offline support. "Ready" is only ever reported after every file has been found in the cache. */
export const isStandalone = (globalThis as any).__LU_STANDALONE__ === true
export const canCache = !isStandalone && 'serviceWorker' in navigator && 'caches' in window && location.protocol !== 'file:'
export type Offline = { state: 'unsupported' | 'idle' | 'saving' | 'ready' | 'error'; done: number; total: number }
let promptEvt: any = null; const subs = new Set<() => void>()
export const onInstallable = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const installable = () => !!promptEvt
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); promptEvt = e; subs.forEach((f) => f()) })
addEventListener('appinstalled', () => { promptEvt = null; subs.forEach((f) => f()) })
export async function install() { if (!promptEvt) return false; promptEvt.prompt(); const r = await promptEvt.userChoice; promptEvt = null; subs.forEach((f) => f()); return r.outcome === 'accepted' }
export function registerSW() { if (canCache && import.meta.env.PROD) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {})) ; if (document.readyState === 'complete' && canCache && import.meta.env.PROD) navigator.serviceWorker.register('./sw.js').catch(() => {}) }
const list = async (): Promise<{ cache: string; files: string[] }> => { const r = await caches.match('./precache.json', { ignoreVary: true }) || await fetch('./precache.json'); if (!r.ok) throw new Error('no list'); return r.json() }
export async function verify(): Promise<Offline> {
  if (!canCache) return { state: 'unsupported', done: 0, total: 0 }
  try { const l = await list(); if (!(await caches.has(l.cache))) return { state: 'idle', done: 0, total: l.files.length }; const c = await caches.open(l.cache); const done = (await Promise.all(l.files.map((f) => c.match(f, { ignoreVary: true })))).filter(Boolean).length; return { state: done === l.files.length && !!navigator.serviceWorker.controller ? 'ready' : 'idle', done, total: l.files.length } } catch { return { state: 'idle', done: 0, total: 0 } }
}
export async function save(progress: (o: Offline) => void): Promise<Offline> {
  if (!canCache) return { state: 'unsupported', done: 0, total: 0 }
  try {
    const now = await verify(); if (now.state === 'ready') return now
    await navigator.serviceWorker.register('./sw.js'); const l = await list(), c = await caches.open(l.cache); let done = 0
    for (const f of l.files) { if (!(await c.match(f, { ignoreVary: true }))) { const r = await fetch(f, { cache: 'reload' }); if (!r.ok) throw new Error(f); await c.put(f, r) } progress({ state: 'saving', done: ++done, total: l.files.length }) }
    await navigator.serviceWorker.ready; for (let i = 0; i < 40 && !navigator.serviceWorker.controller; i++) await new Promise((r) => setTimeout(r, 150))
    try { await navigator.storage?.persist?.() } catch { /* optional */ }
    const v = await verify(); return v.state === 'ready' ? v : { ...v, state: 'error' }
  } catch { const v = await verify(); return { ...v, state: 'error' } }
}
