import { Component, Suspense, useEffect, type ReactNode } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Scenes } from '../scenes/registry'
import Intro from '../scenes/Intro'
import { Effects } from './Effects'
import { Transition } from './Transition'
import { SpotProjector } from './Spots'
import { audio } from '../audio/engine'
import { TIERS } from '../hooks/quality'
import { useStore } from '../state/store'
import { stage, U, clamp01 } from '../state/stage'

const still = new URLSearchParams(location.search).has('still')
class Boundary extends Component<{ children: ReactNode }, { bad: boolean }> { state = { bad: false }; static getDerivedStateFromError() { return { bad: true } } componentDidCatch() { useStore.setState({ webgl: false }) } render() { return this.state.bad ? null : this.props.children } }

let acc = 0, frames = 0, lastMove = -10
function Clock() {
  useFrame((_, raw) => {
    const s = useStore.getState(), dt = Math.min(raw, 0.066), run = s.playing || s.scene !== 'chapter' || s.beat > 0 && s.open ? 1 : 0.0
    const paused = s.scene === 'chapter' && !s.playing && !s.open && !s.letter && !s.finale ? 0.12 : 1; void run
    stage.dt = dt * paused; stage.time += stage.dt; U.uTime.value = stage.time
    // critically damped glide towards the current story beat
    const T = s.reduced ? 0.25 : 1.0, o = 2 / T, x = o * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), d = stage.t - stage.tTarget, tmp = (stage.tVel + o * d) * dt
    stage.tVel = (stage.tVel - o * tmp) * e; stage.t = clamp01(stage.tTarget + (d + tmp) * e)
    const k = 1 - Math.exp(-dt * 3); stage.pointerSmooth.lerp(stage.pointer, k); const want = performance.now() / 1000 - lastMove < 1.3 ? 1 : 0; stage.pointerActive += (want - stage.pointerActive) * (1 - Math.exp(-dt * (want ? 7 : 1.6)))
    U.uPointer.value.lerp(stage.pointerWorld, 1 - Math.exp(-dt * 9)); U.uPointerAmt.value = stage.pointerActive * (s.reduced ? 0.3 : 1)
    // step graphics down if the phone is struggling
    if (!still && s.autoQuality && !s.transition && !document.hidden && s.scene !== 'gate') { acc += raw; frames++; if (acc > 3.5) { const fps = frames / acc; acc = frames = 0; if (fps < 25 && s.quality !== 'low') s.set({ quality: s.quality === 'high' ? 'medium' : 'low' }) } } else { acc = frames = 0 }
  }, -10)
  return null
}
export default function Experience() {
  const { quality, scene, chapter, webgl } = useStore((s) => s), tier = TIERS[quality]
  useEffect(() => {
    const move = (e: PointerEvent) => { if (e.pointerType !== 'mouse' && !e.isPrimary) return; stage.pointer.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); lastMove = performance.now() / 1000 }
    addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', move, { passive: true }); return () => { removeEventListener('pointermove', move); removeEventListener('pointerdown', move) }
  }, [])
  if (!webgl) return null
  const S = Scenes[chapter]
  return <Boundary><Canvas className="world" frameloop={still ? 'never' : 'always'} shadows={tier.shadows ? { type: THREE.PCFShadowMap } : false} dpr={Math.min(window.devicePixelRatio || 1, tier.dpr)} camera={{ fov: 55, near: 0.05, far: 700, position: [0, 0, 7] }}
    gl={{ antialias: !tier.post, powerPreference: 'high-performance', alpha: false, stencil: false, toneMapping: THREE.ACESFilmicToneMapping }}
    onCreated={({ gl, advance, scene: sc }) => { if (still) (window as any).__scene = sc; gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); useStore.setState({ webgl: false }) }); gl.setClearColor('#030208'); if (still) (window as any).__step = (n = 1, dt = 0.05) => { let t = (window as any).__t || 0; for (let i = 0; i < n; i++) { t += dt; advance(t) } (window as any).__t = t } }}>
    <Clock />
    <Suspense fallback={null}>{scene === 'chapter' ? <S key={chapter} /> : <Intro />}</Suspense>
    <SpotProjector /><Transition /><Effects />
  </Canvas></Boundary>
}
if (still || new URLSearchParams(location.search).has('test')) Object.assign(window as any, { __stage: stage, __store: useStore, __audio: audio })
