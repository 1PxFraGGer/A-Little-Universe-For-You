import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { Motes, petalGeometry } from '../components/Particles'
import { Glow } from '../components/Sky'
import { config } from '../config/universe.config'
import { smooth, stage, lerp } from '../state/stage'
import { useStore } from '../state/store'
import { Env, useTier } from './common'
/** five petals in the dark, one for every chapter */
export default function Intro() {
  const q = useTier(), g = useMemo(() => petalGeometry(18), []), refs = useRef<(THREE.Mesh | null)[]>([]), a = useMemo(() => ({ value: 0 }), []), glow = useRef<THREE.Group>(null!)
  const cols = [config.roses.pink, config.roses.yellow, config.roses.white, config.roses.red, config.roses.blue]
  useFrame(({ camera, size }) => {
    const k = stage.intro, T = stage.time, asp = size.width / size.height, c = camera as THREE.PerspectiveCamera, calm = useStore.getState().reduced ? 0 : 1; c.fov = asp < 1 ? 58 : 44; c.updateProjectionMatrix(); a.value = smooth(0.02, 0.35, k)
    camera.position.set(Math.sin(T * 0.1) * 0.25 * calm + stage.pointerSmooth.x * 0.2, 0.1 * Math.cos(T * 0.13) + stage.pointerSmooth.y * 0.12, 7.2 - k * 2.2); camera.lookAt(0, 0, 0)
    glow.current.visible = k > 0.7; const ring = smooth(0.68, 1, k), W = Math.min(1.55, 2.6 * asp)
    refs.current.forEach((m, i) => { if (!m) return; const e = smooth(0.12 + i * 0.09, 0.5 + i * 0.09, k), ang = i * 1.2566 + T * 0.1 + 0.3; const fx = Math.sin(i * 2.1 + T * 0.13) * W * 0.95, fy = lerp(3.8, 1.1 - i * 0.55 + Math.sin(T * 0.4 + i) * 0.14, e), fz = Math.sin(i * 3.7) * 1.1
      m.position.set(lerp(fx, Math.sin(ang) * W * 0.92, ring), lerp(fy, Math.cos(ang) * 1.95 + 0.1, ring), lerp(fz, -0.6 + Math.sin(ang * 2) * 0.3, ring)); m.rotation.set(T * 0.23 + i * 2 + Math.sin(T * 0.4 + i) * 0.4, T * 0.17 + i * 1.7, T * 0.12 + i); m.visible = e > 0.001; m.scale.setScalar(lerp(0.62, 0.5, ring) * Math.min(1, asp + 0.5)) })
  })
  return <>
    <color attach="background" args={['#030208']} /><Env sky="#141021" ground="#05040a" warm="#ffd8bd" cool="#8fa6ff" intensity={0.8} />
    <directionalLight position={[2, 3, -4]} intensity={4.5} color="#ffe0c9" /><directionalLight position={[-3, 1, 5]} intensity={1.7} color="#c6ccff" />
    {cols.map((c, i) => <mesh key={i} ref={(m) => { refs.current[i] = m }} geometry={g}><meshPhysicalMaterial color={c.body} roughness={0.5} side={THREE.DoubleSide} sheen={0.7} sheenColor={c.rim} emissive={c.body} emissiveIntensity={0.14} /></mesh>)}
    <Motes count={Math.round(750 * (0.4 + q.count * 0.6))} box={[9, 9, 12]} color="#ffe2c4" size={0.032} drift={[0.02, 0.05, 0.16]} alpha={a} />
    <group ref={glow}><Glow position={[0, 0, -3]} size={9} color="#5a3a5e" opacity={0.3} /></group>
  </>
}
