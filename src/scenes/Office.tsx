import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoseField, useRoseUniforms, type RosePlacement } from '../components/Roses'
import { Motes, Petals } from '../components/Particles'
import { Glow, Mist, Shaft, Sky, useSky } from '../components/Sky'
import { CameraRig } from '../components/Camera'
import { Spot } from '../components/Spots'
import { Earth, Grass, Ridges } from '../components/Ground'
import { box, chairParts, cyl, deskParts, dissolving, join, lathe, merge, rbox, at } from '../components/build'
import { rng, smooth, stage } from '../state/stage'
import { useStore } from '../state/store'
import { Env, FogTint, useMark, useTier } from './common'

function Crown({ show }: { show: { value: number } }) {
  const ref = useRef<THREE.Group>(null!)
  const [gold, gems, big] = useMemo(() => {
    const N = 120, pos: number[] = [], idx: number[] = [], rows = 8
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2, k = Math.abs(((i / N) * 8) % 1 - 0.5) * 2, front = 0.75 + 0.35 * Math.pow(Math.max(0, Math.cos(a)), 2)
      const top = 0.13 + front * 0.26 * Math.pow(k, 2.2), y = (j / rows) * top, r = 0.3 + y * 0.18
      pos.push(Math.sin(a) * r, y, Math.cos(a) * r)
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; const k = Math.abs(((i / N) * 8) % 1 - 0.5) * 2; if (j > 1 && j < 5 && k > 0.45 && k < 0.8) continue; idx.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1) }
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); s.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); s.setIndex(idx); s.computeVertexNormals()
    const g: THREE.BufferGeometry[] = [s, at(new THREE.TorusGeometry(0.3, 0.018, 10, 72), [0, 0, 0], [Math.PI / 2, 0, 0]), at(new THREE.TorusGeometry(0.313, 0.01, 8, 72), [0, 0.075, 0], [Math.PI / 2, 0, 0])], j: THREE.BufferGeometry[] = [], b: THREE.BufferGeometry[] = []
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, f = 0.75 + 0.35 * Math.pow(Math.max(0, Math.cos(a)), 2), y = 0.13 + f * 0.26, r = 0.3 + y * 0.18; j.push(at(new THREE.IcosahedronGeometry(0.024, 1), [Math.sin(a) * r, y + 0.02, Math.cos(a) * r])); b.push(at(new THREE.OctahedronGeometry(0.026, 0), [Math.sin(a) * 0.318, 0.038, Math.cos(a) * 0.318], [0, a, 0], [0.8, 1, 0.6])) }
    return [merge(g), merge(j), merge(b)]
  }, [])
  useFrame(() => { const k = show.value; ref.current.visible = k > 0.01; ref.current.scale.setScalar(k * 0.8 + 0.0001); ref.current.rotation.set(0.22, Math.sin(stage.time * 0.35) * 0.5, 0.06); ref.current.position.y = 1.86 + Math.sin(stage.time * 0.9) * 0.04 })
  return <group ref={ref} position={[0, 1.86, 0]}>
    <mesh geometry={gold}><meshStandardMaterial color="#ffcf9f" metalness={1} roughness={0.2} emissive="#c8703c" emissiveIntensity={0.22} side={THREE.DoubleSide} envMapIntensity={1.7} /></mesh>
    <mesh geometry={gems}><meshPhysicalMaterial color="#fff3ee" roughness={0.12} clearcoat={1} envMapIntensity={1.6} emissive="#ffd9d0" emissiveIntensity={0.25} /></mesh>
    <mesh geometry={big}><meshPhysicalMaterial color="#ff6f98" roughness={0.05} metalness={0.2} flatShading clearcoat={1} envMapIntensity={2.4} emissive="#e0346a" emissiveIntensity={0.35} /></mesh>
    <Glow position={[0, 0.15, -0.35]} size={2.1} color="#ffb48a" opacity={0.32} />
  </group>
}
function Phone({ show }: { show: { value: number } }) {
  const ref = useRef<THREE.Group>(null!), scr = useRef<THREE.MeshBasicMaterial>(null!)
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d')!
    const g = x.createLinearGradient(0, 0, 80, 512); g.addColorStop(0, '#5a2440'); g.addColorStop(0.55, '#d77b86'); g.addColorStop(1, '#f7c7a4'); x.fillStyle = g; x.fillRect(0, 0, 256, 512)
    const b = (y: number, w: number, r: boolean, o: number) => { x.globalAlpha = o; x.fillStyle = r ? '#fff4ee' : '#ffdcd4'; x.beginPath(); x.roundRect(r ? 236 - w : 20, y, w, 46, 22); x.fill() }
    b(120, 130, false, 0.5); b(184, 160, true, 0.55); b(248, 96, false, 0.75); b(312, 178, true, 0.8); b(376, 150, false, 1)
    x.globalAlpha = 1; x.fillStyle = '#b4486a'; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(66 + i * 26, 399, 6, 0, 7); x.fill() }
    x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(128, 66, 26, 0, 7); x.fill()
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
  }, [])
  const body = useMemo(() => rbox(0.17, 0.35, 0.014, 0.007, [0, 0, 0]), [])
  useFrame(() => { const k = show.value; ref.current.visible = k > 0.01; ref.current.position.y = 0.96 + k * 0.33 + Math.sin(stage.time * 1.1) * 0.012; ref.current.rotation.set(-0.12, 0.22 + Math.sin(stage.time * 0.7) * 0.08, Math.sin(stage.time * 46) * 0.018 * smooth(0.985, 1, Math.sin(stage.time * 1.3))); ref.current.scale.setScalar(0.001 + k); scr.current.color.setScalar(0.6 + 0.35 * Math.pow(Math.max(0, Math.sin(stage.time * 1.3)), 6)) })
  return <group ref={ref} position={[-0.42, 1.2, 1.15]}>
    <mesh geometry={body}><meshStandardMaterial color="#e9b79a" metalness={0.9} roughness={0.25} /></mesh>
    <mesh position={[0, 0, 0.0085]}><planeGeometry args={[0.155, 0.335]} /><meshBasicMaterial ref={scr} map={tex} /></mesh>
    <Glow position={[0, 0, -0.05]} size={0.95} color="#ff9db0" opacity={0.35} />
  </group>
}

export default function Office() {
  useMark(0)
  const q = useTier(), { scene } = useThree()
  const dis = useMemo(() => ({ value: 0 }), []), pet = useMemo(() => ({ value: 0 }), []), shaft = useMemo(() => ({ value: 1 }), []), crown = useMemo(() => ({ value: 0 }), []), phone = useMemo(() => ({ value: 0 }), [])
  const sky = useSky({ top: '#7a6aa0', mid: '#d9827a', low: '#f2a565', sun: '#ff9a4a', dir: [0.1, 0.11, -1], size: 0.0016, cloud: 0.95, cloudCol: '#e79a98', glow: 0.5 })
  const u = useRoseUniforms({ grow: 0, bloom: 0, sun: [0.12, 0.3, -1], glow: 0.03 })
  const geo = useMemo(() => {
    const d = deskParts(), c = chairParts()
    const f = join([{ parts: d, p: [-1.05, 0, 0.9], ry: 0.12 }, { parts: c, p: [-1.0, 0, 1.75], ry: 0.35 }, { parts: d, p: [1.15, 0, -2.6], ry: -0.16 }, { parts: c, p: [1.05, 0, -1.7], ry: -0.5 }])
    const frame: THREE.BufferGeometry[] = [], W = 9
    for (let x = -W / 2; x <= W / 2 + 0.01; x += 1.5) frame.push(box(0.07, 4.7, 0.12, [x, 2.35, -5]))
    for (const y of [0.35, 1.1, 2.9, 4.66]) frame.push(box(W, 0.07, 0.12, [0, y, -5]))
    const wall = [box(0.2, 4.8, 10, [-3.6, 2.4, -0.2]), box(0.2, 4.8, 10, [3.6, 2.4, -0.2]), box(W, 0.36, 0.2, [0, 0.17, -5]), box(8, 0.12, 10.5, [0, 4.76, 0])]
    const shelf = [box(0.28, 0.03, 1.6, [-3.36, 1.5, -2.4]), box(0.28, 0.03, 1.6, [-3.36, 1.95, -2.4])], r = rng(3), books: THREE.BufferGeometry[] = []
    for (const y of [1.52, 1.97]) for (let z = -3.1; z < -1.8; z += 0.06) { const h = 0.2 + r() * 0.12; if (r() > 0.18) books.push(box(0.18, h, 0.04, [-3.36, y + h / 2, z])) }
    const pot = lathe([[0.001, 0], [0.15, 0], [0.2, 0.36], [0.18, 0.37], [0.16, 0.33], [0.001, 0.33]], 24, [2.5, 0, -4.2])
    const lv: THREE.BufferGeometry[] = []; for (let i = 0; i < 22; i++) { const a = i * 2.4, h = 0.5 + r() * 0.8, g = new THREE.PlaneGeometry(0.13, 0.55, 2, 6), p = g.getAttribute('position'); for (let k = 0; k < p.count; k++) { const v = p.getY(k) / 0.55 + 0.5; p.setX(k, p.getX(k) * Math.sin(Math.PI * (0.05 + v * 0.93))); p.setZ(k, v * v * 0.28) } g.computeVertexNormals(); lv.push(at(g, [2.5 + Math.sin(a) * 0.12, 0.3 + h, -4.2 + Math.cos(a) * 0.12], [0.55, a, 0])) }
    const blinds = Array.from({ length: 6 }, (_, i) => cyl(0.018, 0.018, 1.2, [-0.9 + i * 0.36, 3.2, 1.2], 6))
    const pend = [lathe([[0.02, 0.2], [0.04, 0.18], [0.2, 0.0], [0.19, 0.0], [0.03, 0.16]], 24, [-1.05, 2.35, 0.8]), cyl(0.006, 0.006, 2.2, [-1.05, 3.65, 0.8], 5), lathe([[0.02, 0.2], [0.04, 0.18], [0.2, 0.0], [0.19, 0.0], [0.03, 0.16]], 24, [1.15, 2.35, -2.5]), cyl(0.006, 0.006, 2.2, [1.15, 3.65, -2.5], 5)]
    void blinds
    return { ...f, frame: merge(frame), wall: merge(wall), shelf: merge(shelf), books: merge(books), pot, plant: merge(lv), pend: merge(pend) } as Record<string, THREE.BufferGeometry>
  }, [])
  const mats = useMemo(() => ({
    wood: dissolving({ color: '#a8714c', roughness: 0.42, pattern: 'grain' }, dis), metal: dissolving({ color: '#caa08a', metalness: 0.9, roughness: 0.35 }, dis), dark: dissolving({ color: '#2a2024', roughness: 0.35 }, dis), light: dissolving({ color: '#f6ebe2', roughness: 0.6 }, dis),
    screen: dissolving({ color: '#1b1420', roughness: 0.12, emissive: '#c98a86', emissiveIntensity: 0.28 }, dis), fabric: dissolving({ color: '#c58f8e', roughness: 0.95, side: THREE.DoubleSide, pattern: 'cloth' }, dis), floor: dissolving({ color: '#a06a48', roughness: 0.36, pattern: 'plank', envMapIntensity: 0.9 }, dis),
    wall: dissolving({ color: '#ecd3c4', roughness: 0.95 }, dis), frame: dissolving({ color: '#5b3d38', roughness: 0.5 }, dis), book: dissolving({ color: '#b8707c', roughness: 0.8, pattern: 'cloth' }, dis), plant: dissolving({ color: '#4e6b3e', roughness: 0.55, side: THREE.DoubleSide }, dis), pot: dissolving({ color: '#e8cdbd', roughness: 0.6 }, dis), pend: dissolving({ color: '#d99c7c', metalness: 0.8, roughness: 0.3, side: THREE.DoubleSide }, dis),
  }), [])
  const roses = useMemo(() => {
    const r = rng(21), a: RosePlacement[] = [], n = Math.round(46 * (0.55 + q.count * 0.45))
    for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1, z = 2.7 - r() * 8, w = 0.75 + Math.max(0, 2 - z) * 0.1; a.push({ p: [side * (w + r() * 1.7) + 0.1, -0.02, z], s: 0.75 + r() * 0.5, ry: (r() - 0.5) * 1.6 - side * 0.35, tilt: 0.5 + r() * 0.5, bloom: 0.75 + r() * 0.3, delay: r() * 0.8 }) }
    return a
  }, [q.count])
  const front = useMemo<RosePlacement[]>(() => [{ p: [-0.5, 0, 1.4], s: 1.08, ry: 0.25, tilt: 0.85, delay: 0.3 }, { p: [0.5, 0, 1.5], s: 0.98, ry: -0.3, tilt: 0.8, delay: 0.5 }, { p: [0.03, 0, 0.8], s: 1.3, ry: 0, tilt: 0.75, delay: 0.1 }, { p: [-0.28, 0, 1.95], s: 0.72, ry: 0.1, tilt: 0.7, delay: 0.6, bloom: 0.7 }, { p: [0.32, 0, 2.05], s: 0.66, ry: -0.2, tilt: 0.75, delay: 0.7, bloom: 0.85 }], [])
  const sun = useRef<THREE.DirectionalLight>(null!), room = useRef<THREE.Group>(null!)
  useEffect(() => { scene.background = null }, [])
  useFrame(() => {
    const t = stage.t
    dis.value = smooth(0.6, 0.86, t); u.uGrow.value = smooth(0.58, 0.92, t); u.uBloom.value = smooth(0.7, 0.98, t); pet.value = 0.12 * smooth(0.1, 0.3, t) + 0.88 * smooth(0.45, 0.85, t)
    shaft.value = 1 - 0.75 * dis.value; crown.value = smooth(0.84, 0.97, t); phone.value = smooth(0.5, 0.6, t) * (1 - smooth(0.76, 0.84, t)); room.current.visible = dis.value < 0.995
    sky.mid.value.set('#d9827a').lerp(C1, dis.value); sky.top.value.set('#7a6aa0').lerp(C2, dis.value)
  })
  const beat = useStore((s) => s.beat)
  return <>
    <Sky u={sky} /><FogTint color="#eda287" density={0.045} />
    <Env sky="#d99a8e" ground="#7a4038" warm="#ffc07a" cool="#e6a5bd" intensity={0.75} />
    <directionalLight ref={sun} position={[1.4, 3.1, -11]} intensity={4.2} color="#ffb070" castShadow={q.shadows} shadow-mapSize={[1024, 1024]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-4} shadow-camera-far={24} shadow-bias={-0.0008} shadow-normalBias={0.03} shadow-radius={6} />
    <hemisphereLight args={['#ffd2c4', '#b07a68', 1.0]} /><directionalLight position={[-2, 4, 6]} intensity={0.9} color="#ffd6cf" />
    <group ref={room}>
      {(['wood', 'metal', 'dark', 'light', 'screen', 'fabric'] as const).map((k) => <mesh key={k} geometry={geo[k]} material={mats[k]} castShadow receiveShadow />)}
      <mesh geometry={geo.frame} material={mats.frame} castShadow /><mesh geometry={geo.wall} material={mats.wall} receiveShadow castShadow /><mesh geometry={geo.shelf} material={mats.wood} /><mesh geometry={geo.books} material={mats.book} /><mesh geometry={geo.pot} material={mats.pot} castShadow /><mesh geometry={geo.plant} material={mats.plant} castShadow /><mesh geometry={geo.pend} material={mats.pend} />
      <mesh position={[0, 0.005, 0]} rotation-x={-Math.PI / 2} material={mats.floor} receiveShadow><planeGeometry args={[7.4, 11]} /></mesh>
    </group>
    <Shaft position={[-1.2, 1.35, -2.4]} rotation={[-1.12, 0.12, 0.05]} size={[1.5, 6]} color="#ffb980" opacity={0.2} alpha={shaft} />
    <Shaft position={[0.8, 1.3, -2.2]} rotation={[-1.1, -0.06, -0.03]} size={[1.3, 6]} color="#ffc894" opacity={0.18} alpha={shaft} />
    <Shaft position={[2.2, 1.35, -2.6]} rotation={[-1.12, -0.2, -0.05]} size={[1.2, 6]} color="#ffb980" opacity={0.16} alpha={shaft} />
    <Ridges color="#a8687c" z={-18} h={1.7} seed={2} /><Earth y={-0.03} r={120} a="#6a6a4c" b="#a5836c" />
    <Grass count={Math.round(12000 * q.count)} area={[9, 11]} center={[0, -0.03, -1]} h={0.24} base="#5a6e44" tip="#e3b79c" grow={u.uGrow} />
    <RoseField kind="pink" items={roses} u={u} detail={q.seg * 0.9} green="#56713f" /><RoseField kind="pink" items={front} u={u} detail={q.seg * 1.9} green="#56713f" />
    <Crown show={crown} /><Phone show={phone} />
    <Petals count={Math.round(150 * q.count) + 30} box={[6, 4.5, 8]} center={[0, 1.9, 0]} color="#ef8aa6" rim="#ffe0e2" alpha={pet} size={0.085} glow={0.2} />
    <Motes count={Math.round(520 * q.count)} box={[6, 3, 9]} center={[0, 1.5, 0]} color="#ffd9ae" size={0.016} drift={[0.03, 0.02, 0.02]} opacity={0.85} />
    <Mist position={[0, 0.7, -7]} size={[22, 3.4]} color="#ffc9b4" opacity={0.7} />
    <CameraRig orbit={0.05} depth={3.4} keys={[
      { t: 0, p: [0.15, 1.75, 6.6], l: [0, 1.15, -1], f: 52 }, { t: 0.2, p: [-0.1, 1.5, 5.0], l: [0.1, 1.05, -2], f: 50 }, { t: 0.36, p: [0.75, 1.36, 3.6], l: [0.55, 0.98, -2.6], f: 48 },
      { t: 0.57, p: [-0.1, 1.38, 2.75], l: [-0.36, 1.16, 1.1], f: 46 }, { t: 0.71, p: [0.0, 1.4, 2.95], l: [-0.3, 1.14, 1.1], f: 48 }, { t: 0.86, p: [0.2, 1.72, 4.0], l: [0, 1.25, 0], f: 50 }, { t: 1, p: [0, 1.78, 4.15], l: [0, 1.32, 0.6], f: 50 }]} />
    <Spot id="phone" p={[-0.42, 1.28, 1.15]} on={() => phone.value > 0.8} />
    {beat >= 7 && <><Spot id="crown" p={[0, 1.98, 0]} /><Spot id="pink1" p={[-0.5, 1.16, 1.55]} /><Spot id="pink2" p={[0.5, 1.06, 1.65]} /><Spot id="pink3" p={[0.03, 1.37, 0.95]} /></>}
  </>
}
const C1 = new THREE.Color('#ef93a4'), C2 = new THREE.Color('#a583bd')
