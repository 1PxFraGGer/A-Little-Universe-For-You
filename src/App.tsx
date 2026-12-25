import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import Opening from './chapters/Opening'
import Story from './chapters/Story'
import Hotspots, { Message } from './chapters/Hotspots'
import { Finale, Letter } from './chapters/Letter'
import Chrome from './components/Chrome'
import { config, beatCount } from './config/universe.config'
import { useStore } from './state/store'
import { stage } from './state/stage'
import { audio } from './audio/engine'
const Experience = lazy(() => import('./components/Experience'))
const hasGL = () => { try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false } }
const fromHash = () => { const m = location.hash.match(/^#\/chapter\/([1-5])$/); return m ? +m[1] - 1 : -1 }
export default function App() {
  const s = useStore((x) => x), { scene, chapter, transition, webgl, muted, soundOn } = s, [ready, setReady] = useState(false), down = useRef<{ x: number; y: number; t: number } | null>(null), wheel = useRef(0)
  useEffect(() => {
    if (!hasGL() || new URLSearchParams(location.search).has('flat')) useStore.setState({ webgl: false })
    const fonts = ['600 40px "Cormorant Garamond"', 'italic 400 40px "Bodoni Moda"', '400 40px "Fraunces"', 'italic 500 40px "Cormorant Infant"', '400 40px "Marcellus"', '400 40px "Newsreader"', '400 40px "Petit Formal Script"']
    Promise.race([Promise.all([import('./components/Experience'), ...fonts.map((f) => document.fonts.load(f).catch(() => null))]), new Promise((r) => setTimeout(r, 7000))]).then(() => setReady(true))
  }, [])
  // chapter routing: every chapter has its own address, and the phone's back button works
  useEffect(() => { if (scene === 'chapter') { const h = `#/chapter/${chapter + 1}`; if (location.hash !== h) history.pushState(null, '', h) } else if (location.hash && scene === 'intro') history.replaceState(null, '', location.pathname + location.search) }, [scene, chapter])
  useEffect(() => { const f = () => { const c = fromHash(), x = useStore.getState(); if (x.scene === 'chapter' && c >= 0 && c !== x.chapter) { if (x.open || x.letter) x.set({ open: null, letter: false }); x.gotoChapter(c) } }; addEventListener('popstate', f); return () => removeEventListener('popstate', f) }, [])
  // music follows the story and begins crossfading as the petals close in
  useEffect(() => { if (muted || (!soundOn && !audio.ctx)) return; if (transition) audio.play(transition.to); else if (scene === 'chapter') audio.play(chapter); else if (scene === 'intro') audio.play(-1) }, [transition?.id, scene, chapter, muted])
  // no 3D: chapters still change
  useEffect(() => { if (!webgl && transition) { const id = setTimeout(() => { useStore.getState().arrive(transition.to, transition.to === 2 && useStore.getState().letterRead ? 0 : 0); useStore.setState({ transition: null }) }, 700); return () => clearTimeout(id) } }, [transition?.id, webgl])
  useEffect(() => { const k = (e: KeyboardEvent) => { const x = useStore.getState(); if (e.key === 'Escape' && x.open) return x.set({ open: null }); if (x.scene !== 'chapter' || x.panel !== 'none' || x.open || x.letter || x.finale || /INPUT/.test((e.target as HTMLElement).tagName)) return; if (e.key === 'ArrowRight' || e.key === 'ArrowDown') x.next(); else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') x.prev(); else if (e.key === ' ' && !/BUTTON|A/.test((e.target as HTMLElement).tagName)) { e.preventDefault(); x.set({ playing: !x.playing }) } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [])
  const free = () => { const x = useStore.getState(); return x.scene === 'chapter' && !x.open && !x.letter && !x.finale && !x.transition && x.panel === 'none' }
  const up = (e: React.PointerEvent) => { const d = down.current; down.current = null; if (!d || !free()) return; const x = useStore.getState(), explore = x.beat === beatCount(x.chapter) - 1; if (explore) return; const dx = e.clientX - d.x, dy = e.clientY - d.y, ax = Math.abs(dx), ay = Math.abs(dy); if (ax < 12 && ay < 12 && performance.now() - d.t < 450) return x.next(); if (Math.max(ax, ay) > 50) (ax > ay ? dx < 0 : dy < 0) ? x.next() : x.prev() }
  const onWheel = (e: React.WheelEvent) => { if (!free() || performance.now() - wheel.current < 900 || Math.abs(e.deltaY) < 12) return; wheel.current = performance.now(); const x = useStore.getState(); if (e.deltaY > 0) { if (x.beat < beatCount(x.chapter) - 1) x.next() } else x.prev() }
  return <main className={`app ${scene === 'chapter' ? config.chapters[chapter].mood : 'dark'} ${webgl ? '' : 'flat'}`} data-chapter={scene === 'chapter' ? chapter + 1 : 0}>
    <div className="stage" onPointerDown={(e) => { down.current = { x: e.clientX, y: e.clientY, t: performance.now() } }} onPointerUp={up} onPointerCancel={() => { down.current = null }} onWheel={onWheel}>
      {webgl ? <Suspense fallback={null}><Experience /></Suspense> : <div className="flatworld" style={{ backgroundImage: scene === 'chapter' ? `url(./textures/chapter-${chapter + 1}.webp)` : undefined }} />}
      {webgl && scene === 'chapter' && <div className="shade" aria-hidden="true" />}
    </div>
    <Opening ready={ready} />
    {scene === 'chapter' && <><Story /><Hotspots /><Message /><Letter /><Finale /></>}
    <Chrome />
  </main>
}
void stage
