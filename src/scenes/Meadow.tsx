import { useMemo, useRef } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import handUrl from '../assets/models/hand.glb?url'
import { RoseField, useRoseUniforms, type RosePlacement } from '../components/Roses'
import { Butterflies, LightText, Motes, Petals } from '../components/Particles'
import { Glow, Mist, Shaft, Sky, useSky } from '../components/Sky'
import { CameraRig } from '../components/Camera'
import { Spot } from '../components/Spots'
import { Earth, Grass, Ridges } from '../components/Ground'
import { at, box, cyl, diningChair, dissolving, join, lathe, merge } from '../components/build'
import { config } from '../config/universe.config'
import { rng, smooth, stage } from '../state/stage'
import { useStore } from '../state/store'
import { Env, FogTint, useMark, useTier } from './common'

function Hands({ show }: { show: { value: number } }) {
  const g = useLoader(GLTFLoader, handUrl), a = useRef<THREE.Group>(null!), b = useRef<THREE.Group>(null!)
  const geo = useMemo(() => { let o: THREE.BufferGeometry | null = null; g.scene.traverse((n) => { if ((n as THREE.Mesh).isMesh) o = (n as THREE.Mesh).geometry }); return o! as THREE.BufferGeometry }, [g])
  const mat = useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({ color: '#e9b27c', roughness: 0.38, metalness: 0.25, sheen: 0.6, sheenColor: new THREE.Color('#ffe2b0'), clearcoat: 0.35, clearcoatRoughness: 0.4, envMapIntensity: 0.9 })
    m.onBeforeCompile = (s) => {
      s.vertexShader = 'varying float vX;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvX=position.x;')
      s.fragmentShader = 'varying float vX;float hh(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat hk=smoothstep(-1.55,-.55,vX);if(hh(floor(gl_FragCoord.xyx))>hk*1.02)discard;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat hf=pow(max(0.,1.-abs(dot(normalize(normal),normalize(vViewPosition)))),2.2);totalEmissiveRadiance+=vec3(1.,.55,.18)*(hf*.75+(1.-hk)*.6);')
    }
    return m
  }, [])
  useFrame(() => {
    const k = show.value, e = smooth(0, 1, k), T = stage.time
    a.current.visible = b.current.visible = k > 0.01
    a.current.position.set(-0.50 - (1 - e) * 1.1, 1.13 + Math.sin(T * 0.8) * 0.006, 0.0); a.current.rotation.set(Math.PI + 0.25 - (1 - e) * 0.3, 0.10, 0.10)
    b.current.position.set(0.50 + (1 - e) * 1.1, 1.24 + Math.sin(T * 0.8 + 0.4) * 0.007 + (1 - e) * 0.1, 0.0); b.current.rotation.set(0.15, Math.PI - 0.12, -0.06)
  })
  return <><group ref={a}><mesh geometry={geo} material={mat} scale={0.56} castShadow /></group><group ref={b}><mesh geometry={geo} material={mat} scale={0.56} castShadow /></group></>
}

export default function Meadow() {
  useMark(1)
  const q = useTier(), dis = useMemo(() => ({ value: 0 }), []), pet = useMemo(() => ({ value: 0 }), []), fly = useMemo(() => ({ value: 0 }), []), date = useMemo(() => ({ value: 0 }), []), dateA = useMemo(() => ({ value: 1 }), []), hands = useMemo(() => ({ value: 0 }), []), shaft = useMemo(() => ({ value: 1 }), [])
  const sky = useSky({ top: '#86aed6', mid: '#f5a673', low: '#ffb052', sun: '#ffb03c', dir: [-0.13, 0.17, -1], size: 0.0018, cloud: 0.95, cloudCol: '#ffd6ae', glow: 0.6 })
  const u = useRoseUniforms({ grow: 0, bloom: 0, sun: [-0.16, 0.35, -1], glow: 0.03 }), vase = useRoseUniforms({ grow: 1, bloom: 1, wind: 0.15, sun: [-0.2, 0.4, -1], glow: 0.03 })
  const geo = useMemo(() => {
    const c = diningChair(), f = join([{ parts: c, p: [-0.98, 0, -0.1], ry: Math.PI / 2 }, { parts: c, p: [0.98, 0, -0.1], ry: -Math.PI / 2 }])
    const cloth = new THREE.CylinderGeometry(0.64, 0.74, 0.42, 96, 6, true), p = cloth.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = p.getY(i), a = Math.atan2(x, z), k = (0.21 - y) / 0.42; const s = 1 + k * 0.07 * Math.sin(a * 14) + k * 0.03 * Math.sin(a * 5 + 1); p.setX(i, x * s); p.setZ(i, z * s); p.setY(i, y - k * 0.05 * Math.sin(a * 7)) } cloth.computeVertexNormals(); cloth.translate(0, 0.565, 0)
    const top = new THREE.CircleGeometry(0.645, 64); top.rotateX(-Math.PI / 2); top.translate(0, 0.776, 0)
    const plate = (x: number, z: number) => lathe([[0.001, 0.004], [0.08, 0.004], [0.13, 0.018], [0.132, 0.022], [0.08, 0.01], [0.001, 0.01]], 40, [x, 0.777, z])
    const glass = (x: number, z: number) => lathe([[0.001, 0], [0.034, 0.002], [0.006, 0.01], [0.005, 0.1], [0.028, 0.125], [0.038, 0.16], [0.032, 0.215]], 28, [x, 0.777, z])
    const cut = (x: number, z: number) => [box(0.01, 0.004, 0.17, [x, 0.78, z]), box(0.024, 0.004, 0.045, [x, 0.78, z - 0.1])]
    const vs = lathe([[0.001, 0], [0.045, 0], [0.062, 0.05], [0.05, 0.11], [0.028, 0.15], [0.036, 0.18]], 28, [0, 0.777, -0.27])
    const frame: THREE.BufferGeometry[] = []; for (let x = -4; x <= 4; x += 1) frame.push(box(0.05, 3.2, 0.08, [x, 1.6, -3.2])); for (const y of [0.05, 0.9, 2.3, 3.2]) frame.push(box(8, 0.06, 0.08, [0, y, -3.2]))
    const arch = [-2, 0, 2].map((x) => at(new THREE.TorusGeometry(1, 0.035, 6, 32, Math.PI), [x, 2.3, -3.2]))
    const bulbs: [number, number, number][] = [], r = rng(6); for (let i = 0; i < 13; i++) bulbs.push([-2.6 + (i % 7) * 0.87 + r() * 0.3, 2.35 + r() * 0.5 - (i > 6 ? 0.1 : 0), -2.6 + (i > 6 ? 1.5 : 0) + r() * 0.5])
    return { f, cloth: merge([cloth, top]), china: merge([plate(-0.36, 0.02), plate(0.36, 0.02)]), glass: merge([glass(-0.25, -0.24), glass(0.25, -0.24), vs]), cut: merge([...cut(-0.53, 0.02), ...cut(0.53, 0.02)]), frame: merge([...frame, ...arch]), wall: merge([box(0.2, 3.4, 8, [-3.4, 1.7, 0]), box(0.2, 3.4, 8, [3.4, 1.7, 0]), box(7, 0.1, 8, [0, 3.4, 0]), box(7, 0.4, 0.12, [0, 0.2, -3.2])]), cords: merge(bulbs.map((b) => cyl(0.004, 0.004, 3.4 - b[1], [b[0], b[1] + (3.4 - b[1]) / 2 + 0.06, b[2]], 4))), bulbs, bulbG: merge(bulbs.map((b) => lathe([[0.001, -0.06], [0.03, -0.05], [0.045, -0.015], [0.035, 0.025], [0.014, 0.05], [0.014, 0.075]], 14, b))) }
  }, [])
  const m = useMemo(() => ({
    wood: dissolving({ color: '#8a5228', roughness: 0.45, pattern: 'grain', edge: '#ffc040' }, dis), cushion: dissolving({ color: '#e8c179', roughness: 0.95, pattern: 'cloth', edge: '#ffc040' }, dis), cloth: dissolving({ color: '#fbefd9', roughness: 0.9, pattern: 'cloth', side: THREE.DoubleSide, edge: '#ffc040' }, dis), china: dissolving({ color: '#fffaf0', roughness: 0.18, edge: '#ffc040', side: THREE.DoubleSide }, dis),
    metal: dissolving({ color: '#e6b45c', metalness: 1, roughness: 0.25, edge: '#ffc040' }, dis), frame: dissolving({ color: '#4d2c14', roughness: 0.6, edge: '#ffc040' }, dis), wall: dissolving({ color: '#c98f52', roughness: 0.95, edge: '#ffc040', pattern: 'cloth' }, dis), floor: dissolving({ color: '#8c5527', roughness: 0.38, pattern: 'plank', edge: '#ffc040', envMapIntensity: 0.9 }, dis), bulb: dissolving({ color: '#fff1cf', emissive: '#ffb347', emissiveIntensity: 2.6, edge: '#ffc040' }, dis),
  }), [])
  const roses = useMemo(() => { const r = rng(5), a: RosePlacement[] = [], n = Math.round(60 * (0.5 + q.count * 0.5)); for (let i = 0; i < n; i++) { const z = 2.0 - Math.pow(r(), 1.3) * 11, sp = 0.65 + (2.4 - z) * 0.42, sd = i % 2 ? 1 : -1; a.push({ p: [sd * (0.55 + r() * sp * 1.25), -0.02, z], s: 0.62 + r() * 0.45, ry: (r() - 0.5) * 2 - sd * 0.2, tilt: 0.45 + r() * 0.55, bloom: 0.8 + r() * 0.25 }) } return a }, [q.count])
  const front = useMemo<RosePlacement[]>(() => [{ p: [-0.46, 0, 1.45], s: 1.0, ry: 0.3, tilt: 0.9, delay: 0.3 }, { p: [0.5, 0, 1.3], s: 1.12, ry: -0.25, tilt: 0.8, delay: 0.4 }, { p: [0.05, 0, 1.75], s: 0.74, ry: 0, tilt: 0.75, delay: 0.6 }, { p: [-0.12, 0, 0.7], s: 1.1, ry: 0.1, tilt: 0.7, delay: 0.2 }], [])
  const vaseItems = useMemo<RosePlacement[]>(() => [{ p: [0, 0.8, -0.27], s: 0.42, tilt: 0.5, delay: 0 }, { p: [0.03, 0.8, -0.25], s: 0.36, ry: 1.2, tilt: 0.8, delay: 0 }, { p: [-0.03, 0.8, -0.25], s: 0.37, ry: -1.1, tilt: 0.8, delay: 0 }], [])
  const room = useRef<THREE.Group>(null!), sun = useRef<THREE.DirectionalLight>(null!), vaseG = useRef<THREE.Group>(null!), beat = useStore((s) => s.beat)
  useFrame(() => {
    const t = stage.t; dis.value = smooth(0.66, 0.88, t); u.uGrow.value = smooth(0.66, 0.95, t); u.uBloom.value = smooth(0.74, 1, t); pet.value = smooth(0.66, 0.9, t); fly.value = smooth(0.7, 0.9, t)
    date.value = smooth(0.01, 0.1, t) * (1 - smooth(0.13, 0.21, t)); dateA.value = 1 - smooth(0.15, 0.22, t); hands.value = smooth(0.4, 0.55, t) * (1 - smooth(0.72, 0.78, t)); shaft.value = 1 - dis.value * 0.8
    room.current.visible = dis.value < 0.995; vaseG.current.visible = dis.value < 0.4; vase.uGrow.value = 1 - smooth(0.05, 0.4, dis.value) + 0.001
  })
  return <>
    <Sky u={sky} /><FogTint color="#f7b070" density={0.028} /><Env sky="#d8a868" ground="#6e431c" warm="#ffd27a" cool="#ffe9c4" intensity={0.8} />
    <directionalLight ref={sun} position={[-2.4, 4.4, -9]} intensity={4} color="#ffc877" castShadow={q.shadows} shadow-mapSize={[1024, 1024]} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-3} shadow-camera-far={20} shadow-bias={-0.0008} shadow-normalBias={0.03} shadow-radius={6} />
    <hemisphereLight args={['#ffe3b0', '#7d4e20', 1.0]} /><directionalLight position={[2.5, 4, 6]} intensity={1.0} color="#ffe2b8" />
    <group ref={room}>
      <mesh geometry={geo.f.wood} material={m.wood} castShadow receiveShadow /><mesh geometry={geo.f.cushion} material={m.cushion} castShadow /><mesh geometry={geo.cloth} material={m.cloth} castShadow receiveShadow /><mesh geometry={geo.china} material={m.china} receiveShadow /><mesh geometry={geo.cut} material={m.metal} />
      <mesh geometry={geo.glass}><meshPhysicalMaterial color="#fff6e2" transparent opacity={0.28} roughness={0.04} envMapIntensity={2.4} side={THREE.DoubleSide} depthWrite={false} /></mesh>
      <mesh geometry={geo.frame} material={m.frame} castShadow /><mesh geometry={geo.wall} material={m.wall} receiveShadow /><mesh geometry={geo.cords} material={m.frame} /><mesh geometry={geo.bulbG} material={m.bulb} />
      {geo.bulbs.map((b, i) => <Glow key={i} position={b} size={0.7} color="#ffb24a" opacity={0.4} />)}
      <mesh position={[0, 0.005, 0]} rotation-x={-Math.PI / 2} material={m.floor} receiveShadow><planeGeometry args={[7, 8.4]} /></mesh>
    </group>
    <group ref={vaseG}><RoseField kind="yellow" items={vaseItems} u={vase} detail={2.2} foliage={false} /></group>
    <Hands show={hands} />
    <Shaft position={[-0.8, 1.4, -1.5]} rotation={[-1.0, 0.1, 0.12]} size={[1.6, 5]} color="#ffcf7a" opacity={0.2} alpha={shaft} /><Shaft position={[1.1, 1.4, -1.6]} rotation={[-1.0, 0, 0.06]} size={[1.3, 5]} color="#ffd88f" opacity={0.17} alpha={shaft} />
    <LightText lines={config.dates.fellParticles} count={Math.round(2600 * (0.5 + q.count * 0.5))} form={date} alpha={dateA} color="#ffcf6a" position={[0, 1.72, 0.9]} width={1.25} size={0.02} spread={2} />
    <Ridges color="#a87a48" z={-20} h={2.1} seed={5} /><Earth y={-0.03} r={120} a="#7d6a26" b="#b8923c" />
    <Grass count={Math.round(13000 * q.count)} area={[12, 15]} center={[0, -0.03, -3.4]} h={0.4} base="#6f7030" tip="#ffc65a" grow={u.uGrow} />
    <RoseField kind="yellow" items={roses} u={u} detail={q.seg * 0.9} green="#6c7a30" /><RoseField kind="yellow" items={front} u={u} detail={q.seg * 1.9} green="#6c7a30" />
    <Butterflies count={Math.round(18 * (0.5 + q.count * 0.5))} center={[0, 1.55, 0.6]} spread={[2.4, 1.3, 2.4]} alpha={fly} size={0.105} />
    <Petals count={Math.round(110 * q.count) + 20} box={[7, 4.5, 8]} center={[0, 1.9, 0]} color="#fcc53a" rim="#fff2b8" alpha={pet} size={0.075} wind={0.4} glow={0.2} />
    <Motes count={Math.round(560 * q.count)} box={[7, 3.4, 8]} center={[0, 1.6, 0]} color="#ffd98c" size={0.018} drift={[0.05, 0.03, 0.02]} />
    <Mist position={[0, 1.0, -11]} size={[34, 5]} color="#ffe0a6" opacity={0.8} />
    <CameraRig orbit={0.05} depth={3} keys={[
      { t: 0, p: [0, 1.75, 4.7], l: [0, 1.0, 0], f: 50 }, { t: 0.111, p: [0, 1.7, 4.0], l: [0, 1.2, 0], f: 50 }, { t: 0.24, p: [0.9, 1.6, 3.4], l: [0, 0.72, -0.2], f: 48 }, { t: 0.42, p: [0.35, 1.85, 2.7], l: [0, 0.8, -0.1], f: 47 }, { t: 0.56, p: [0.12, 1.75, 2.75], l: [0, 0.98, 0], f: 48 }, { t: 0.68, p: [0, 1.7, 2.7], l: [0, 1.15, 0], f: 49 }, { t: 0.82, p: [0.1, 1.9, 4.2], l: [0, 1.0, -0.5], f: 52 }, { t: 1, p: [0, 1.85, 4.3], l: [0, 0.86, 0], f: 52 }]} />
    {beat >= 9 && <><Spot id="yellow1" p={[-0.46, 1.1, 1.55]} /><Spot id="yellow2" p={[0.5, 1.2, 1.4]} /><Spot id="yellow3" p={[-0.12, 1.2, 0.8]} /><Spot id="hiddenDay" p={[0.2, 0.74, 1.3]} /></>}
  </>
}
