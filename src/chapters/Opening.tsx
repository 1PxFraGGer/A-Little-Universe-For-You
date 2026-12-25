import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import gsap from 'gsap'
import { config } from '../config/universe.config'
import { hasProgress, savedAt, useStore } from '../state/store'
import { stage } from '../state/stage'
import { audio } from '../audio/engine'
import { Words } from './Story'
export default function Opening({ ready }: { ready: boolean }) {
  const { scene, set, gotoChapter, transition, reduced } = useStore((s) => s), [step, setStep] = useState(0), tl = useRef<gsap.core.Timeline | null>(null)
  const begin = async (sound: boolean) => { set({ scene: 'intro', soundOn: sound, muted: !sound }); audio.setMuted(!sound); if (sound) { await audio.start(); audio.play(-1) } }
  useEffect(() => {
    if (scene !== 'intro') { tl.current?.kill(); return }
    setStep(0); stage.intro = 0; const t = (tl.current = gsap.timeline()); const D = reduced ? 9 : 13
    t.to(stage, { intro: 1, duration: D, ease: 'sine.inOut' }, 0);[0.1, 0.33, 0.55, 0.84].forEach((x, i) => t.call(() => setStep(i + 1), [], D * x)); return () => { t.kill() }
  }, [scene])
  const skip = () => { tl.current?.kill(); gsap.to(stage, { intro: 1, duration: reduced ? 0.1 : 1.4, ease: 'power2.inOut' }); setStep(4) }
  const enter = () => gotoChapter(0)
  if (scene === 'chapter') return null
  if (scene === 'gate') return <div className="gate"><motion.div initial={{ opacity: 0 }} animate={{ opacity: ready ? 1 : 0.35 }} transition={{ duration: 1.6 }}>
    <p>Best with headphones, in a quiet moment.</p>
    <button className="solid" disabled={!ready} onClick={() => begin(true)}>Open with sound</button>
    <button className="quiet" disabled={!ready} onClick={() => begin(false)}>Open quietly</button>
    {hasProgress && ready && <button className="quiet resume" onClick={async () => { await begin(true); gotoChapter(savedAt.chapter, savedAt.beat) }}>Continue from Chapter {config.chapters[savedAt.chapter].numeral}</button>}
  </motion.div></div>
  return <div className="opening">
    <AnimatePresence mode="wait">
      {!transition && step >= 1 && step <= 3 && <motion.p key={step} className="line" exit={{ opacity: 0, filter: 'blur(6px)' }} transition={{ duration: 0.8 }}><Words text={config.intro.lines[step - 1]} step={0.11} /></motion.p>}
      {!transition && step === 4 && <motion.div key="title" className="titlecard" exit={{ opacity: 0, scale: 1.05, filter: 'blur(8px)' }} transition={{ duration: 0.9 }}>
        <h1><Words text={config.siteTitle} step={0.16} /></h1><motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3, duration: 1.4 }}>{config.dedication}</motion.p>
        {config.recipientName && <motion.p className="name" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.9, duration: 1.4 }}>{config.recipientName}</motion.p>}
        <motion.button className="solid" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2.3, duration: 1.2 }} onClick={enter}>{config.enterLabel}</motion.button></motion.div>}
    </AnimatePresence>
    {step < 4 && !transition && <button className="quiet skip" onClick={skip}>Skip intro</button>}
  </div>
}
