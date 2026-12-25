import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { markGone, markReady } from './registry'
import { TIERS } from '../hooks/quality'
import { useStore } from '../state/store'
export const useTier = () => TIERS[useStore((s) => s.quality)]
export function useMark(i: number) {
  const n = useRef(0)
  useFrame(() => { if (++n.current === 4) markReady(i) })
  useEffect(() => () => { markGone(i) }, [])
}
/** Procedural studio environment: reflections with no HDR download */
export function Env({ sky, ground, key: _k, warm, cool, intensity = 1 }: { sky: string; ground: string; key?: string; warm: string; cool: string; intensity?: number }) {
  return <Environment frames={1} resolution={64} environmentIntensity={intensity}>
    <color attach="background" args={[sky]} />
    <mesh scale={50} position={[0, -40, 0]}><boxGeometry /><meshBasicMaterial color={ground} side={THREE.BackSide} /></mesh>
    <Lightformer form="rect" intensity={3} color={warm} position={[0, 3, -8]} scale={[9, 5, 1]} />
    <Lightformer form="rect" intensity={1.6} color={cool} position={[-7, 4, 3]} rotation-y={Math.PI / 2} scale={[6, 6, 1]} />
    <Lightformer form="circle" intensity={2.4} color={warm} position={[6, 5, 4]} target={[0, 0, 0]} scale={2.5} />
  </Environment>
}
export function FogTint({ color, density }: { color: string; density: number }) {
  const { scene } = useThree()
  useEffect(() => { const f = new THREE.FogExp2(color, density); scene.fog = f; return () => { if (scene.fog === f) scene.fog = null } }, [])
  return null
}
export type V3 = [number, number, number]
