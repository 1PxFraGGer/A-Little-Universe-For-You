import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { config, beatCount, type HotspotContent } from '../config/universe.config'
import { useStore } from '../state/store'
import { stage } from '../state/stage'
import { spots } from '../components/Spots'
import { audio } from '../audio/engine'
import gsap from 'gsap'
import { Words } from './Story'

const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p) } catch { /* unsupported */ } }
export function touch(h: HotspotContent) {
  const s = useStore.getState(), c = s.chapter
  if (h.kind === 'heart') { stage.heart = 1; audio.beat(); buzz([60, 210, 40, 640, 60, 210, 40]) } else audio.touch(c)
  if (h.kind === 'call') stage.call = 1
  if (h.kind === 'stars') { gsap.to(stage, { starsLit: 1, duration: 0.01 }); s.set({ found: { ...s.found, stars: true } }); return }
  if (h.kind === 'hero') { s.set({ found: { ...s.found, hero: true } }); gsap.to(stage, { dome: 1, duration: s.reduced ? 0.6 : 3.4, ease: 'power1.inOut', onComplete: () => useStore.setState({ letter: true }) }); return }
  s.openSpot(h)
}
export default function Hotspots() {
  const { chapter, beat, open, transition, found, webgl, letter, finale, panel } = useStore((s) => s), refs = useRef<Record<string, HTMLButtonElement | null>>({}), ch = config.chapters[chapter], explore = beat === beatCount(chapter) - 1
  useEffect(() => { let id = 0; const f = () => { for (const h of ch.hotspots) { const b = refs.current[h.id], s = spots.get(h.id); if (!b) continue; const on = !!s && s.vis && !useStore.getState().open; b.style.visibility = on ? 'visible' : 'hidden'; if (s) b.style.transform = `translate3d(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px,0) translate(-50%,-50%)` } id = requestAnimationFrame(f) }; if (webgl) id = requestAnimationFrame(f); return () => cancelAnimationFrame(id) }, [chapter, webgl])
  if (letter || finale || transition) return null
  const list = ch.hotspots.filter((h) => h.kind !== 'stars')
  if (!webgl) return explore && !open ? <div className="flatspots">{list.map((h) => <button key={h.id} className={found[h.id] ? 'found' : ''} onClick={() => touch(h)}>{h.title || h.label}</button>)}</div> : null
  return <div className={`spots ${ch.mood}`} aria-hidden={!!open || panel !== 'none'}>{list.map((h) => <button key={h.id} data-spot={h.id} ref={(e) => { refs.current[h.id] = e }} className={`spot at-${h.kind} ${found[h.id] ? 'found' : ''}`} style={{ visibility: 'hidden' }} aria-label={h.label} onClick={(e) => { e.stopPropagation(); touch(h) }}><i /></button>)}</div>
}
export function Message() {
  const { open, chapter, set, found, reduced } = useStore((s) => s), ch = config.chapters[chapter], ref = useRef<HTMLButtonElement>(null)
  const mem = ch.hotspots.filter((h) => h.kind === 'memory'), nF = mem.filter((h) => found[h.id]).length, back = useRef<HTMLElement | null>(null)
  useEffect(() => { if (open) { back.current = document.activeElement as HTMLElement; setTimeout(() => ref.current?.focus({ preventScroll: true }), 60) } else back.current?.focus?.({ preventScroll: true }) }, [open])
  const close = () => set({ open: null })
  return <AnimatePresence>{open && <motion.div key={open.id} className={`message ${ch.mood} k-${open.kind}`} role="dialog" aria-modal="true" aria-label={open.title || open.label} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.55 }} onClick={close}>
    {open.kind === 'letter' ? <Envelope text={open.message} reduced={reduced} /> : <div className="bloomtext">
      {!reduced && <div className="petalring" aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <motion.span key={i} style={{ rotate: i * 40 }} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 0.34 }} transition={{ duration: 1.5, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}><b /></motion.span>)}</div>}
      {open.title && <motion.h2 initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.9, delay: 0.25 }}>{open.title}</motion.h2>}
      <p><Words text={open.message} delay={open.title ? 0.55 : 0.35} step={0.08} /></p>
      {open.kind === 'memory' && <motion.small initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 }}>{nF === mem.length ? 'All six memories found' : `${nF} of ${mem.length} memories`}</motion.small>}
    </div>}
    <button ref={ref} className="quiet close" onClick={(e) => { e.stopPropagation(); close() }}>Close</button>
  </motion.div>}</AnimatePresence>
}
function Envelope({ text, reduced }: { text: string; reduced: boolean }) {
  const d = reduced ? 0 : 1
  return <div className="envelope" onClick={(e) => e.stopPropagation()}>
    <motion.div className="env-back" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8 * d }} />
    <motion.div className="env-paper" initial={{ y: 60, height: 60, opacity: 0 }} animate={{ y: -30, height: 'auto', opacity: 1 }} transition={{ duration: 1.4 * d, delay: 1.35 * d, ease: [0.2, 0.8, 0.2, 1] }}>{text.split('\n\n').map((p, i) => <p key={i} className={i ? '' : 'lead'}><Words text={p} delay={(2.3 + i * 1.0) * d} step={0.06} /></p>)}</motion.div>
    <motion.div className="env-front" initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.8 * d }} />
    <motion.div className="env-flap" initial={{ y: 40, opacity: 0, rotateX: 0 }} animate={{ y: 0, opacity: 1, rotateX: 180, zIndex: 0 }} transition={{ duration: 0.8 * d, rotateX: { duration: 0.9 * d, delay: 0.85 * d }, zIndex: { delay: 1.3 * d, duration: 0 } }} />
    {!reduced && Array.from({ length: 14 }, (_, i) => <motion.i key={i} className="env-petal" initial={{ x: 0, y: 20, opacity: 0, rotate: 0, scale: 0.4 }} animate={{ x: Math.sin(i * 2.4) * (90 + (i % 4) * 34), y: -140 - (i % 5) * 52 + (i % 3) * 190, opacity: [0, 1, 1, 0], rotate: 200 + i * 60, scale: 1 }} transition={{ duration: 4.2, delay: 1.0 + i * 0.05, ease: 'easeOut' }} />)}
  </div>
}
