import { useEffect, useMemo, useRef } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { config, beatCount } from '../config/universe.config'
import { useStore } from '../state/store'

/** Words settle one after another, like a thought arriving. */
export function Words({ text, delay = 0, step = 0.055, className }: { text: string; delay?: number; step?: number; className?: string }) {
  const reduced = useStore((s) => s.reduced), w = useMemo(() => text.split(' '), [text])
  return <span className={className} aria-label={text} role="text">{w.map((x, i) => <motion.span aria-hidden key={i} className="w" initial={{ opacity: 0, y: reduced ? 0 : 10, filter: reduced ? 'none' : 'blur(6px)' }} animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }} transition={{ duration: reduced ? 0.4 : 1.1, delay: delay + (reduced ? 0 : i * step), ease: [0.2, 0.7, 0.2, 1] }}>{x}{i < w.length - 1 ? ' ' : ''}</motion.span>)}</span>
}
export const readTime = (text: string, hold = 0) => config.pacing.baseSeconds + text.split(/\s+/).filter(Boolean).length * config.pacing.secondsPerWord + hold

export default function Story() {
  const { chapter, beat, playing, open, panel, transition, letter, finale, next, reduced } = useStore((s) => s)
  const ch = config.chapters[chapter], n = beatCount(chapter), explore = beat === n - 1, title = beat === 0, b = !title && !explore ? ch.beats[beat - 1] : null
  const secs = title ? 3.5 : b ? readTime(b.text, b.hold) : 0, bar = useRef<HTMLDivElement>(null)
  const go = playing && !open && panel === 'none' && !transition && !letter && !finale && !explore
  useEffect(() => { // auto-advance that keeps its place when paused
    let left = secs, last = performance.now(), id = 0
    const f = (t: number) => { const s = useStore.getState(), run = s.playing && !s.open && s.panel === 'none' && !s.transition && !document.hidden; if (run) left -= Math.min(0.1, (t - last) / 1000); last = t; if (bar.current) bar.current.style.transform = `scaleX(${explore ? 0 : 1 - left / secs})`; if (left <= 0 && !explore) { next(); return } id = requestAnimationFrame(f) }
    if (!explore && !letter && !finale) id = requestAnimationFrame(f); return () => cancelAnimationFrame(id)
  }, [chapter, beat, secs, explore, letter, finale]); void go
  if (letter || finale) return null
  return <>
    <div className={`story ${ch.mood} ${title ? 'is-title' : ''} ${beat % 2 ? 'odd' : 'even'} ${b?.style || ''}`} aria-live="polite">
      <AnimatePresence mode="wait">
        {!transition && title && <motion.h1 key={'t' + chapter} exit={{ opacity: 0, filter: 'blur(8px)' }} transition={{ duration: 0.7 }}><motion.small initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.4, delay: 0.3 }}>Chapter {ch.numeral}</motion.small><Words text={ch.title} delay={0.6} step={0.12} /></motion.h1>}
        {!transition && b && b.text && <motion.p key={chapter + '-' + beat} exit={{ opacity: 0, y: reduced ? 0 : -8, filter: 'blur(5px)' }} transition={{ duration: 0.55 }}><Words text={b.text} delay={0.25} step={b.text.length > 110 ? 0.045 : 0.075} /></motion.p>}
      </AnimatePresence>
    </div>
    <div className="readbar" aria-hidden="true" style={{ opacity: explore || open ? 0 : 1 }}><div ref={bar} /></div>
  </>
}
