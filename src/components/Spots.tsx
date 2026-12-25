import { useEffect } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
/** 3D anchors for the accessible HTML buttons that sit over touchable objects */
export const spots = new Map<string, { p: THREE.Vector3; on: () => boolean; x: number; y: number; vis: boolean }>()
export function Spot({ id, p, on = () => true }: { id: string; p: [number, number, number]; on?: () => boolean }) {
  useEffect(() => { spots.set(id, { p: new THREE.Vector3(...p), on, x: 0, y: 0, vis: false }); return () => { spots.delete(id) } }, [id, p.join()])
  return null
}
const v = new THREE.Vector3()
export function SpotProjector() {
  const { camera, size } = useThree()
  useFrame(() => { spots.forEach((s) => { v.copy(s.p).project(camera); s.x = (v.x * 0.5 + 0.5) * size.width; s.y = (-v.y * 0.5 + 0.5) * size.height; s.vis = v.z < 1 && s.on() }) }, -3)
  return null
}
