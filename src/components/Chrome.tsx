import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { config, beatCount } from '../config/universe.config'
import { useStore } from '../state/store'
import { stage } from '../state/stage'
import { audio } from '../audio/engine'
import { touch } from '../chapters/Hotspots'
import { RoseIcon } from './RoseIcon'
import { canCache, install, installable, isStandalone, onInstallable, save, verify, type Offline } from '../data/offline'
const I = ({ d, fill }: { d: string; fill?: boolean }) => <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill={fill ? 'currentColor' : 'none'} stroke={fill ? 'none' : 'currentColor'} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
export default function Chrome() {
  const st = useStore((s) => s), { scene, chapter, beat, playing, muted, transition, letter, finale, panel, found } = st, [idle, setIdle] = useState(false), n = beatCount(chapter), explore = beat === n - 1, ch = config.chapters[chapter]
  useEffect(() => { let id = 0; const wake = () => { setIdle(false); clearTimeout(id); id = window.setTimeout(() => setIdle(true), 4200) }; wake(); for (const e of ['pointermove', 'pointerdown', 'keydown'] as const) addEventListener(e, wake, { passive: true }); return () => { clearTimeout(id); for (const e of ['pointermove', 'pointerdown', 'keydown'] as const) removeEventListener(e, wake) } }, [])
  const mute = async () => { const m = !muted; st.set({ muted: m }); if (!m) await audio.start(); audio.setMuted(m); if (!m) audio.play(scene === 'chapter' ? chapter : -1) }
  if (scene === 'gate') return null
  const quiet = idle && !explore && panel === 'none'
  return <div className={`chrome ${scene === 'chapter' ? ch.mood : 'dark'} ${quiet ? 'idle' : ''} ${st.open ? 'hush' : ''}`}>
    <div className="top">
      <button onClick={mute} aria-label={muted ? 'Turn sound on' : 'Turn sound off'} aria-pressed={!muted}>{muted ? <I d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4zM16 9.5l5 5M21 9.5l-5 5" /> : <I d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />}</button>
      <button onClick={() => st.set({ panel: 'settings' })} aria-label="Settings"><I d="M4 8h9M17 8h3M4 16h3M11 16h9M15 6v4M9 14v4" /></button>
    </div>
    {scene === 'chapter' && !letter && !finale && <>
      <AnimatePresence>{explore && !transition && chapter < 4 && !st.open && <motion.div className="explore" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.9, delay: 0.7 }}>
        {chapter === 3 && !found.stars ? <p>{ch.exploreHint} <button className="inline" onClick={() => touch(ch.hotspots[0])}>Or light them all</button></p> : chapter === 3 ? <p className="sr">{ch.hotspots[0].message}</p> : <p>{ch.exploreHint}</p>}
        <button className="solid" onClick={() => st.gotoChapter(chapter + 1)}>Continue to Chapter {config.chapters[chapter + 1].numeral}</button></motion.div>}
        {explore && !transition && chapter === 4 && !found.__x && stage.dome === 0 && <motion.div className="explore" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 1.2, delay: 1.2 }}><p className="big">{ch.exploreHint}</p></motion.div>}
      </AnimatePresence>
      <nav className="bottom" aria-label="Chapters">
        <button onClick={st.prev} aria-label="Previous" disabled={!!transition || (chapter === 0 && beat === 0)}><I d="M14.5 5.5L8 12l6.5 6.5" /></button>
        <div className="roses">{config.chapters.map((c, i) => <button key={c.id} onClick={() => st.gotoChapter(i)} disabled={!!transition} aria-label={`Chapter ${c.numeral}: ${c.title}`} aria-current={i === chapter ? 'step' : undefined} style={{ ['--c' as any]: c.rose }}><RoseIcon c={c.rose} /></button>)}</div>
        <button onClick={() => st.set({ playing: !playing })} aria-label={playing ? 'Pause' : 'Resume'} disabled={explore}>{playing ? <I d="M9 6v12M15 6v12" /> : <I d="M8 5.5v13l10.5-6.5z" fill />}</button>
        <button onClick={st.next} aria-label="Next" disabled={!!transition || (chapter === 4 && explore)}><I d="M9.5 5.5L16 12l-6.5 6.5" /></button>
      </nav></>}
    <AnimatePresence>{panel !== 'none' && <Panel key={panel} kind={panel} />}</AnimatePresence>
  </div>
}
function Panel({ kind }: { kind: 'settings' | 'keep' }) {
  const s = useStore((x) => x), close = () => s.set({ panel: 'none' })
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [])
  return <motion.div className="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} onClick={close}>
    <motion.div className="panel" role="dialog" aria-modal="true" aria-label={kind === 'keep' ? config.finale.keep : 'Settings'} initial={{ y: 40 }} animate={{ y: 0 }} exit={{ y: 40 }} transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }} onClick={(e) => e.stopPropagation()}>
      {kind === 'keep' && <h2>{config.finale.keep}</h2>}
      {kind === 'settings' && <>
        <label className="row"><span>Volume</span><input type="range" min="0" max="1" step="0.01" value={s.volume} onChange={(e) => { const v = +e.target.value; s.set({ volume: v }); audio.setVolume(v) }} /></label>
        <div className="row"><span id="gq">Graphics</span><div className="seg" role="radiogroup" aria-labelledby="gq">{(['auto', 'low', 'medium', 'high'] as const).map((q) => <button key={q} role="radio" aria-checked={q === 'auto' ? s.autoQuality : !s.autoQuality && s.quality === q} onClick={() => s.set(q === 'auto' ? { autoQuality: true } : { autoQuality: false, quality: q })}>{q[0].toUpperCase() + q.slice(1)}</button>)}</div></div>
        <label className="row"><span>Reduced motion</span><input type="checkbox" role="switch" checked={s.reduced} onChange={(e) => s.set({ reduced: e.target.checked })} /></label>
        <div className="row two">{s.scene === 'chapter' && <button className="quiet" onClick={() => { close(); s.gotoChapter(s.chapter) }}>Replay this chapter</button>}<button className="quiet" onClick={() => { stage.finale = 0; stage.intro = 0; s.set({ panel: 'none', scene: 'intro', finale: false, letter: false, chapter: 0, beat: 0, open: null }) }}>Replay from the beginning</button></div></>}
      <Keep /><button className="quiet done" onClick={close}>Done</button>
    </motion.div></motion.div>
}
function Keep() {
  const [o, setO] = useState<Offline>({ state: canCache ? 'idle' : 'unsupported', done: 0, total: 0 }), [inst, setInst] = useState(installable())
  useEffect(() => { let on = true; const f = () => verify().then((v) => on && setO((p) => (p.state === 'saving' ? p : v))); f(); const id = setInterval(f, 2500), un = onInstallable(() => setInst(installable())); return () => { on = false; clearInterval(id); un() } }, [])
  const app = matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone, ios = /iPhone|iPad/i.test(navigator.userAgent)
  if (isStandalone) return <section className="keep"><h3>Saved with you</h3><p>This copy is already complete. It opens from this file without any internet.</p></section>
  return <section className="keep"><h3>{o.state === 'ready' ? 'Ready without internet' : 'Save for offline use'}</h3>
    {o.state === 'unsupported' && <p>This browser can’t store the site. Download the single-file copy below and it will open without internet.</p>}
    {o.state === 'ready' && <p>All {o.total} files are saved on this phone. It will open in the mountains, even with no signal.</p>}
    {o.state === 'idle' && <p>Keep every chapter, the music and the letter on this phone.</p>}{o.state === 'error' && <p>That didn’t finish. Check the connection and try again.</p>}
    {o.state === 'saving' && <div className="prog" role="progressbar" aria-valuenow={o.done} aria-valuemax={o.total}><i style={{ transform: `scaleX(${o.done / Math.max(1, o.total)})` }} /></div>}
    <div className="keepbtns">{(o.state === 'idle' || o.state === 'error') && <button className="solid" onClick={async () => { setO((p) => ({ ...p, state: 'saving' })); setO(await save(setO)) }}>Save for offline use</button>}
      {inst && !app && <button className={o.state === 'ready' ? 'solid' : 'quiet'} onClick={() => install()}>Add to home screen</button>}
      <a className="quiet" href="./a-little-universe.html" download="a-little-universe.html">Download a single-file copy</a></div>
    {!inst && !app && ios && <p className="tip">On iPhone: tap Share, then Add to Home Screen. Open it once from the icon while you still have internet.</p>}
  </section>
}
