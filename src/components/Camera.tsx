import { useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { stage, smooth, lerp } from '../state/stage'
import { useStore } from '../state/store'
export interface Key { t: number; p: [number, number, number]; l: [number, number, number]; f?: number; cut?: boolean }
const herm = (k: Key[], i: number, get: (k: Key) => number, x: number) => {
  const a = k[i], b = k[i + 1], h = b.t - a.t, u = (x - a.t) / h
  const pa = i > 0 && !a.cut ? k[i - 1] : a, nb = i + 2 < k.length && !k[i + 2].cut ? k[i + 2] : b
  const m0 = pa === a ? 0 : (get(b) - get(pa)) / (b.t - pa.t), m1 = nb === b ? 0 : (get(nb) - get(a)) / (nb.t - a.t)
  const u2 = u * u, u3 = u2 * u
  return (2 * u3 - 3 * u2 + 1) * get(a) + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * get(b) + (u3 - u2) * h * m1
}
/** Drives the camera along a filmed path. Position depends only on story progress, so it can always be paused, skipped or rewound. */
export function CameraRig({ keys, finale, orbit = 0, depth = 4 }: { keys: Key[]; finale?: Key; orbit?: number; depth?: number }) {
  const { camera } = useThree()
  const v = useMemo(() => ({ p: new THREE.Vector3(), l: new THREE.Vector3(), r: new THREE.Raycaster(), n: new THREE.Vector2(), d: new THREE.Vector3() }), [])
  useFrame(({ size }) => {
    const x = Math.min(0.99999, Math.max(0, stage.t)); let i = 0
    while (i < keys.length - 2 && x >= keys[i + 1].t) i++
    if (keys[i + 1]?.cut) { /* hold until the hidden cut */ }
    const G = (g: (k: Key) => number) => (keys[i + 1].cut ? g(keys[i]) + (g(keys[i]) - g(keys[Math.max(0, i - 1)])) * 0.25 * ((x - keys[i].t) / (keys[i + 1].t - keys[i].t)) : herm(keys, i, g, x))
    v.p.set(G((k) => k.p[0]), G((k) => k.p[1]), G((k) => k.p[2])); v.l.set(G((k) => k.l[0]), G((k) => k.l[1]), G((k) => k.l[2])); let f = G((k) => k.f ?? 55)
    if (finale && stage.finale > 0) { const k = smooth(0, 1, stage.finale); v.p.lerp(v.d.set(...finale.p), k); v.l.lerp(v.d.set(...finale.l), k); f = lerp(f, finale.f ?? 60, k) }
    const calm = useStore.getState().reduced ? 0 : 1, T = stage.time, px = stage.pointerSmooth.x, py = stage.pointerSmooth.y, dist = v.p.distanceTo(v.l)
    const ang = (orbit * Math.sin(T * 0.09) + px * 0.05 + Math.sin(T * 0.21) * 0.012) * calm
    v.d.copy(v.p).sub(v.l).applyAxisAngle(THREE.Object3D.DEFAULT_UP, ang); v.p.copy(v.l).add(v.d)
    v.p.y += (py * 0.03 * dist * 0.5 + Math.sin(T * 0.33) * 0.012 * Math.min(dist, 6)) * calm
    camera.position.copy(v.p); camera.lookAt(v.l); camera.rotateZ(Math.sin(T * 0.17) * 0.006 * calm)
    const asp = size.width / size.height, c = camera as THREE.PerspectiveCamera, fov = asp < 0.62 ? f + (0.62 - asp) * 22 : asp > 1 ? f * 0.74 : lerp(f, f * 0.74, (asp - 0.62) / 0.38)
    if (Math.abs(c.fov - fov) > 0.01) { c.fov = fov; c.updateProjectionMatrix() }
    v.r.setFromCamera(stage.pointer, camera); stage.pointerWorld.copy(v.r.ray.origin).addScaledVector(v.r.ray.direction, depth)
  }, -5)
  return null
}
