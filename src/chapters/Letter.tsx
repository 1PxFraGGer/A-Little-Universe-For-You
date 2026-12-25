import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import gsap from 'gsap'
import { config } from '../config/universe.config'
import { useStore } from '../state/store'
import { stage } from '../state/stage'
import { Words } from './Story'

export function Letter() {
  const { letter, reduced } = useStore((s) => s), root = useRef<HTMLDivElement>(null), L = config.letter
  useEffect(() => { if (letter) root.current?.focus() }, [letter])
  const done = () => { useStore.setState({ letterRead: true, letter: false, finale: true }) }
  return <AnimatePresence>{letter && <motion.div className="letter" ref={root} tabIndex={-1} role="dialog" aria-modal="true" aria-label="A letter for you" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.1 }}>
    <motion.article initial={{ y: reduced ? 0 : 70, rotate: reduced ? 0 : -1.2, opacity: 0 }} animate={{ y: 0, rotate: 0, opacity: 1 }} transition={{ duration: 1.5, ease: [0.2, 0.8, 0.2, 1] }}>
      <motion.h2 className="hand" initial={{ clipPath: 'inset(-20% 100% -30% 0)' }} animate={{ clipPath: 'inset(-20% -5% -30% 0)' }} transition={{ duration: reduced ? 0 : 2.6, delay: reduced ? 0 : 0.9, ease: 'easeInOut' }}>{L.greeting}</motion.h2>
      {L.paragraphs.map((p, i) => <Ink key={i} text={p} delay={i === 0 ? 2.9 : 0.15} />)}
      <Ink text={L.closing} delay={0.2} cls="hand closing" />{config.senderName && <Ink text={config.senderName} delay={1.2} cls="hand sender" />}
      <motion.button className="solid" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 1.4, duration: 1 }} onClick={done}>Look up at the sky</motion.button>
    </motion.article>
  </motion.div>}</AnimatePresence>
}
/** each paragraph writes itself, left to right, when it is scrolled into view */
function Ink({ text, delay, cls = '' }: { text: string; delay: number; cls?: string }) {
  const reduced = useStore((s) => s.reduced), w = text.split(' '), st = Math.min(0.075, 3.4 / w.length)
  return <motion.p className={cls} initial="a" whileInView="b" viewport={{ once: true, amount: 0.25 }} aria-label={text}>{w.map((x, i) => <motion.span key={i} aria-hidden className="ink" variants={{ a: { opacity: 0, clipPath: 'inset(-20% 100% -30% -5%)' }, b: { opacity: 1, clipPath: 'inset(-20% -10% -30% -5%)' } }} transition={{ duration: reduced ? 0.01 : 0.42, delay: reduced ? 0 : delay + i * st, ease: 'linear' }}>{x}{i < w.length - 1 ? ' ' : ''}</motion.span>)}</motion.p>
}
export function Finale() {
  const { finale, reduced, set, gotoChapter, webgl } = useStore((s) => s), [step, setStep] = useState(0), tl = useRef<gsap.core.Timeline | null>(null), F = config.finale
  useEffect(() => {
    if (!finale) { setStep(0); tl.current?.kill(); return }
    stage.finale = Math.max(stage.finale, 0.001); const d = reduced ? 1 : 13
    const t = (tl.current = gsap.timeline()); t.to(stage, { finale: 1, duration: d, ease: 'sine.inOut' }, 0); [0.72, 1.06, 1.42, 1.74].forEach((x, i) => t.call(() => setStep(i + 1), [], reduced ? 1 + i * 3 : d * x)); return () => { t.kill() }
  }, [finale])
  if (!finale) return null
  const skip = () => { if (step < 4) { const t = tl.current; if (t && t.time() < t.duration()) { const at = [0.72, 1.06, 1.42, 1.74].map((x, i) => (reduced ? 1 + i * 3 : 13 * x)).find((x) => x > t.time() + 0.05); if (at) gsap.to(t, { time: at + 0.02, duration: 0.9, ease: 'power2.inOut', onComplete: () => { t.play() } }) } } }
  return <div className="finale" onClick={skip}>
    {!webgl && <div className="flatname">{config.recipientName || config.nicknames.main}</div>}
    <span className="sr">{config.recipientName || config.nicknames.main}</span>
    <div className="fin-lines" aria-live="polite"><AnimatePresence mode="wait">{step > 0 && step < 3 && <motion.p key={step} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}><Words text={F.lines[step - 1]} step={0.14} /></motion.p>}{step >= 3 && <motion.p key="last" className="last"><Words text={F.lines[2]} step={0.16} /></motion.p>}</AnimatePresence></div>
    <AnimatePresence>{step >= 4 && <motion.div className="fin-actions" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.4 }} onClick={(e) => e.stopPropagation()}>
      <button className="solid" onClick={() => set({ panel: 'keep' })}>{F.keep}</button>
      <button className="quiet" onClick={() => { gsap.to(stage, { finale: 0, duration: reduced ? 0.1 : 3, ease: 'sine.inOut' }); set({ finale: false, letter: true }) }}>{F.again}</button>
      <button className="quiet" onClick={() => gotoChapter(2, 10)}>{F.memories}</button>
      <button className="quiet" onClick={() => { stage.finale = 0; stage.intro = 0; set({ scene: 'intro', finale: false, letter: false, chapter: 0, beat: 0 }) }}>{F.replay}</button>
    </motion.div>}</AnimatePresence>
  </div>
}
