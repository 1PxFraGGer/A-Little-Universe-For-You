import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { RoseField, useRoseUniforms, type RosePlacement } from '../components/Roses'
import { Motes, Petals, Rain } from '../components/Particles'
import { Glow, Mist, Sky, useSky } from '../components/Sky'
import { CameraRig } from '../components/Camera'
import { Spot } from '../components/Spots'
import { Earth, Grass } from '../components/Ground'
import { at, box, chairParts, cyl, deskParts, dissolving, fbmJ, join, lathe, merge, ridged, terrain } from '../components/build'
import { rng, smooth, stage, lerp } from '../state/stage'
import { useStore } from '../state/store'
import { Env, FogTint, useMark, useTier } from './common'

const merlonShape = () => { const s = new THREE.Shape(); s.moveTo(-0.26, 0); s.lineTo(0.26, 0); s.lineTo(0.26, 0.42); s.quadraticCurveTo(0.24, 0.66, 0, 0.84); s.quadraticCurveTo(-0.24, 0.66, -0.26, 0.42); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 5 }); g.translate(0, 0, -0.15); return g }
/** rampart along the ridge: [x, z, groundY] */
const PATH: [number, number, number][] = [[7.5, 3, 0], [4.6, -2.5, 0], [4.9, -9, 0.2], [1.8, -16, 0.9], [-4.2, -21, 1.7], [-9.5, -29, 2.7], [-9, -40, 3.8], [-16, -52, 5.2]]
function Rampart() {
  const [stone, shade] = useMemo(() => {
    const g: THREE.BufferGeometry[] = [], d: THREE.BufferGeometry[] = [], mer = merlonShape()
    for (let i = 0; i < PATH.length - 1; i++) {
      const [ax, az, ay] = PATH[i], [bx, bz, by] = PATH[i + 1], L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(-(bz - az), bx - ax), n = Math.floor(L / 0.66)
      const sl = Math.ceil(L / 2.4); for (let k = 0; k < sl; k++) { const u = (k + 0.5) / sl; g.push(box(L / sl + 0.05, 5.2, 0.8, [ax + (bx - ax) * u, ay + (by - ay) * u - 1.4, az + (bz - az) * u], [0, ry, 0])); g.push(box(L / sl + 0.05, 0.12, 0.96, [ax + (bx - ax) * u, ay + (by - ay) * u + 1.12, az + (bz - az) * u], [0, ry, 0])) }
      for (let k = 0; k < n; k++) { const u = (k + 0.5) / n; g.push(at(mer.clone(), [ax + (bx - ax) * u, ay + Math.floor(u * sl) / sl * (by - ay) + (by - ay) / sl / 2 + 1.16, az + (bz - az) * u], [0, ry, 0])); if (k % 2) d.push(box(0.09, 0.34, 0.99, [ax + (bx - ax) * u, ay + (by - ay) * u + 0.55, az + (bz - az) * u], [0, ry, 0])) }
      const R = i === 0 ? 1.0 : 1.35; g.push(cyl(R, R * 1.16, 6, [bx, by - 1.5, bz], 22), cyl(R + 0.1, R + 0.1, 0.16, [bx, by + 1.4, bz], 22)); const mm = Math.round((R * 6.28) / 0.7); for (let k = 0; k < mm; k++) { const a = (k / mm) * 6.28; g.push(at(mer.clone(), [bx + Math.sin(a) * (R - 0.08), by + 1.48, bz + Math.cos(a) * (R - 0.08)], [0, a, 0])) }
    }
    // a small chhatri, the domed pavilion of Rajasthan's forts
    const c = (x: number, y: number, z: number, s: number) => { const l: THREE.BufferGeometry[] = [cyl(1.25, 1.35, 0.3, [0, 0.15, 0], 8), cyl(1.3, 1.45, 0.14, [0, 2.22, 0], 24), lathe([[1.08, 0], [1.12, 0.22], [1.0, 0.6], [0.7, 0.98], [0.3, 1.2], [0.1, 1.3], [0.13, 1.4], [0.05, 1.5], [0.02, 1.85], [0.001, 1.86]], 32, [0, 2.28, 0])]; for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283 + 0.39; l.push(cyl(0.07, 0.08, 1.9, [Math.sin(a) * 1.0, 1.25, Math.cos(a) * 1.0], 8), cyl(0.12, 0.07, 0.16, [Math.sin(a) * 1.0, 2.08, Math.cos(a) * 1.0], 8)) } return l.map((q) => at(q, [x, y, z], [0, 0, 0], s)) }
    g.push(...c(4.9, 1.6, -9, 0.78), ...c(-9.5, 4.1, -29, 1.15), ...c(-16, 6.6, -52, 1.5)); return [merge(g), merge(d)]
  }, [])
  const mat = useMemo(() => dissolving({ color: '#d9a883', roughness: 0.95, pattern: 'stone' }), [])
  return <><mesh geometry={stone} material={mat} castShadow receiveShadow /><mesh geometry={shade}><meshBasicMaterial color="#4a3b44" /></mesh></>
}
function Hills() {
  const layers = useMemo(() => {
    const A = new THREE.Color('#8b7a72'), B = new THREE.Color('#5f6a58'), C = new THREE.Color('#a59aa8'), t = new THREE.Color()
    const near = terrain(90, 110, 90, 100, (x, z) => { let m = 1e9, my = 0; for (const [px, pz, py] of PATH) { const d = Math.hypot(x - px, z - pz); if (d < m) { m = d; my = py } } const e = Math.max(0, m - 2.5 - (z > 0 ? 2 : 0)); return my - 0.6 - e * 0.62 - e * e * 0.016 + (fbmJ(x * 0.35, z * 0.35, 4) - 0.45) * Math.min(3, e * 0.7) }, (x, y, z, s) => t.copy(A).lerp(B, Math.min(1, fbmJ(x * 0.5, z * 0.5, 3) * 1.4 * s)), 0, -40)
    const far = [0, 1, 2, 3].map((i) => { const d = 55 + i * 48; return terrain(190 + i * 110, 34, 110, 14, (x, z) => { const k = 1 - Math.min(1, Math.abs(z + d + 10) / 17); return -17 + k * (5 + 15 * ridged(x * 0.02 + i * 7, i * 3.1, 4) + i * 4.4) + fbmJ(x * 0.12, z * 0.2, 3) * 1.6 }, () => t.copy(C), 0, -d - 10) })
    return [near, ...far]
  }, [])
  return <>{layers.map((g, i) => <mesh key={i} geometry={g} receiveShadow={i === 0}><meshStandardMaterial vertexColors roughness={1} envMapIntensity={0.25} /></mesh>)}</>
}
function Birds() {
  const ref = useRef<THREE.InstancedMesh>(null!), o = useMemo(() => new THREE.Object3D(), []), N = 11
  const [g, m] = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.14, 0, 0, 0.16, 0.42, 0, 0.0, 0.92, 0, 0.16, 0, 0, -0.14, 0, 0, 0.16, -0.42, 0, 0.0, -0.92, 0, 0.16], 3)); g.setIndex([0, 1, 2, 1, 3, 2, 4, 6, 5, 5, 6, 7]); const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'uniform float t;void main(){vec3 p=position;float w=t*6.+instanceMatrix[3].x*2.;float gl=smoothstep(-.4,.6,sin(t*.7+instanceMatrix[3].y));p.y+=(sin(w)*.45*gl+.12)*abs(p.x);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);}', fragmentShader: 'void main(){gl_FragColor=vec4(.33,.29,.38,1.);\n#include <colorspace_fragment>\n}' }); return [g, m] }, [])
  useFrame(() => { m.uniforms.t.value = stage.time; for (let i = 0; i < N; i++) { const row = Math.ceil(i / 2) * (i % 2 ? 1 : -1), T = stage.time * 0.9; o.position.set(-7 + ((T + 4) % 34) + row * 1.05 + Math.sin(T * 0.4 + i) * 0.2, 7.2 + Math.sin(T * 0.2 + i * 0.7) * 0.4 + Math.abs(row) * 0.12, -24 - Math.abs(row) * 0.9 - T * 0.1); o.rotation.set(0, -Math.PI / 2 + 0.1, 0); o.scale.setScalar(0.55); o.updateMatrix(); ref.current.setMatrixAt(i, o.matrix) } ref.current.instanceMatrix.needsUpdate = true })
  return <instancedMesh ref={ref} args={[g, m, N]} frustumCulled={false} />
}
const MEM: { id: string; p: [number, number, number]; s: number; ry: number }[] = [{ id: 'm1', p: [-0.5, 0, 0.35], s: 1.5, ry: 0.25 }, { id: 'm2', p: [0.56, 0, 0.2], s: 1.56, ry: -0.25 }, { id: 'm3', p: [0.0, 0, 0.75], s: 1.16, ry: 0 }, { id: 'm4', p: [-0.46, 0, 1.2], s: 0.95, ry: 0.3 }, { id: 'm5', p: [0.48, 0, 1.15], s: 0.96, ry: -0.3 }, { id: 'm6', p: [0.02, 0, 1.55], s: 0.72, ry: 0 }]
export default function Fort() {
  useMark(2)
  const q = useTier(), beat = useStore((s) => s.beat), dis = useMemo(() => ({ value: 0 }), []), rain = useMemo(() => ({ value: 0 }), []), pet = useMemo(() => ({ value: 0 }), []), dust = useMemo(() => ({ value: 1 }), [])
  const sky = useSky({ top: '#8b97c4', mid: '#d9bcc6', low: '#f6c9a4', sun: '#ffb577', dir: [-0.2, 0.09, -1], size: 0.002, cloud: 0.9, cloudCol: '#f4e6ea', glow: 0.75 })
  const u = useRoseUniforms({ grow: 0, bloom: 0, sun: [-0.3, 0.4, -1], glow: 0.0 })
  const geo = useMemo(() => { const d = deskParts(), c = chairParts(); return join([{ parts: d, p: [-0.9, 0, -0.6], ry: 0 }, { parts: d, p: [0.85, 0, -0.6], ry: 0 }, { parts: c, p: [-0.42, 0, 0.28], ry: 0.28 }, { parts: c, p: [0.42, 0, 0.28], ry: -0.28 }]) }, [])
  const mats = useMemo(() => ({ wood: dissolving({ color: '#cbb8a8', roughness: 0.5, pattern: 'grain', edge: '#ffffff' }, dis), metal: dissolving({ color: '#c9ccd6', metalness: 0.9, roughness: 0.32, edge: '#fff' }, dis), dark: dissolving({ color: '#5b5966', roughness: 0.4, edge: '#fff' }, dis), light: dissolving({ color: '#f7f4f2', roughness: 0.6, edge: '#fff' }, dis), screen: dissolving({ color: '#8f8fa3', roughness: 0.15, emissive: '#c9c2da', emissiveIntensity: 0.4, edge: '#fff' }, dis), fabric: dissolving({ color: '#b9b2c6', roughness: 0.95, pattern: 'cloth', side: THREE.DoubleSide, edge: '#fff' }, dis) }), [])
  const roses = useMemo(() => { const r = rng(15), a: RosePlacement[] = [], n = Math.round(50 * (0.5 + q.count * 0.5)); for (let i = 0; i < n; i++) { const z = 0.6 - r() * 8, sd = i % 2 ? 1 : -1; a.push({ p: [sd * (0.7 + r() * (1.6 + (1 - z) * 0.35)), -0.02, z], s: 0.8 + r() * 0.55, ry: (r() - 0.5) * 1.8, tilt: 0.45 + r() * 0.55, bloom: 0.75 + r() * 0.3 }) } return a }, [q.count])
  const mem = useMemo<RosePlacement[]>(() => MEM.map((m, i) => ({ p: m.p, s: m.s, ry: m.ry, tilt: 0.85, delay: 0.1 + i * 0.1, bloom: 1.02 })), [])
  const A = useRef<THREE.Group>(null!), B = useRef<THREE.Group>(null!), furn = useRef<THREE.Group>(null!), sun = useRef<THREE.DirectionalLight>(null!), hemi = useRef<THREE.HemisphereLight>(null!)
  useFrame(({ scene }) => {
    const t = stage.t, land = t < 0.25; A.current.visible = land; B.current.visible = !land
    dis.value = smooth(0.46, 0.62, t); furn.current.visible = dis.value < 0.99 && !land; u.uGrow.value = smooth(0.42, 0.68, t); u.uBloom.value = smooth(0.5, 0.8, t) 
    const r = smooth(0.62, 0.7, t) * (1 - smooth(0.88, 0.97, t)); rain.value = r; stage.rain = r; pet.value = 0.5 * smooth(0.45, 0.6, t) * (1 - r * 0.8) + 0.5 * smooth(0.93, 1, t); dust.value = 1 - r
    // clouds close over the camera as we leave the ridge
    if (!useStore.getState().transition) { stage.veilColor.set('#e9e4ec'); stage.veil = smooth(0.19, 0.24, t) * (1 - smooth(0.255, 0.31, t)) }
    const f = scene.fog as THREE.FogExp2; if (f) { f.density = land ? 0.0115 : 0.05; f.color.set(land ? '#e6bfb4' : '#d8d2e0').lerp(G, r * 0.7); if (!land) f.color.lerp(WARM, smooth(0.9, 1, t) * 0.7) }
    const d = land ? 0 : r; sky.top.value.set('#8b97c4').lerp(R1, d); sky.mid.value.set('#d9bcc6').lerp(R2, d); sky.low.value.set('#f6c9a4').lerp(R3, land ? 0 : 0.35 * (1 - smooth(0.9, 1, t)) + 0.65 * d); sky.glow.value = 0.75 * (1 - d * 0.9)
    sun.current.intensity = lerp(land ? 3.2 : 2.6 + 1.8 * smooth(0.9, 1, t), 0.7, d); hemi.current.intensity = lerp(land ? 1.35 : 0.85, 0.85, d)
  })
  return <>
    <Sky u={sky} /><FogTint color="#e9d3d2" density={0.0125} /><Env sky="#d9d2de" ground="#a59a9f" warm="#ffe2c8" cool="#d6dbf2" intensity={0.8} />
    <directionalLight ref={sun} position={[-9, 5.5, -22]} intensity={3.2} color="#ffd4ac" castShadow={q.shadows} shadow-mapSize={[1024, 1024]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-10} shadow-camera-far={60} shadow-bias={-0.001} shadow-normalBias={0.05} />
    <hemisphereLight ref={hemi} args={['#dfe0f4', '#a8969a', 1.35]} /><directionalLight position={[3, 5, 8]} intensity={0.6} color="#e8e4ff" />
    <group ref={A}><Hills /><Rampart /><Birds />
      <Mist position={[0, -4.5, -48]} size={[150, 9]} color="#fff2ec" opacity={0.95} scale={1.3} speed={0.03} /><Mist position={[0, -1.5, -96]} size={[240, 14]} color="#ffeee8" opacity={0.9} scale={1.1} /><Mist position={[4, -3.4, -26]} size={[70, 6]} color="#fff6f2" opacity={0.6} scale={1.2} speed={0.05} />
      <Glow position={[-60, 24, -200]} size={130} color="#ffc592" opacity={0.42} />
    </group>
    <group ref={B}>
      <group ref={furn}>{(['wood', 'metal', 'dark', 'light', 'screen', 'fabric'] as const).map((k) => <mesh key={k} geometry={geo[k]} material={mats[k]} castShadow receiveShadow />)}</group>
      <Earth y={-0.03} r={120} a="#a19a98" b="#c4bdc2" /><Grass count={Math.round(8000 * q.count)} area={[10, 11]} center={[0, -0.03, -1.8]} h={0.26} base="#7c8a7a" tip="#dfe6de" grow={u.uGrow} />
      <RoseField kind="white" items={roses} u={u} detail={q.seg * 0.9} green="#6f8570" /><RoseField kind="white" items={mem} u={u} detail={q.seg * 2} green="#6f8570" />
      <Petals count={Math.round(90 * q.count) + 16} box={[6, 4.5, 7]} center={[0, 1.9, 0]} color="#f3ece8" rim="#ffffff" alpha={pet} size={0.075} glow={0.12} />
      <Rain count={Math.round(900 * q.count)} box={[7, 6, 8]} center={[0, 2.4, 0]} amount={rain} color="#f4f6ff" />
      <Motes count={Math.round(260 * q.count)} box={[6, 3, 7]} center={[0, 1.5, 0]} color="#ffffff" size={0.02} alpha={dust} opacity={0.6} />
      <Mist position={[0, 0.8, -4.6]} size={[18, 3]} color="#fbf8ff" opacity={0.75} /><Mist position={[0, 0.35, -0.8]} size={[10, 1.3]} color="#fbf8ff" opacity={0.35} speed={0.05} />
    </group>
    <CameraRig orbit={0.045} depth={3.2} keys={[
      { t: 0, p: [0.6, 3.4, 6.5], l: [0.9, 2.0, -14], f: 52 }, { t: 0.1, p: [0.2, 3.7, 3.4], l: [-0.6, 2.3, -16], f: 50 }, { t: 0.249, p: [-1.5, 6.4, -6], l: [-4, 4.2, -30], f: 52 },
      { t: 0.25, p: [0.3, 1.8, 4.6], l: [0, 0.9, 0], f: 48, cut: true }, { t: 0.4, p: [-0.35, 1.5, 3.5], l: [0, 0.75, 0], f: 47 }, { t: 0.55, p: [0.3, 1.6, 3.8], l: [0, 0.95, 0], f: 48 }, { t: 0.7, p: [0.35, 1.5, 3.3], l: [0, 1.1, 0.2], f: 46 }, { t: 0.85, p: [-0.2, 1.62, 3.2], l: [0, 1.12, 0.3], f: 47 }, { t: 1, p: [0, 1.95, 4.15], l: [0, 0.92, 0.7], f: 49 }]} />
    {beat >= 10 && MEM.map((m) => <Spot key={m.id} id={m.id} p={[m.p[0], m.s * 1.05, m.p[2] + 0.12]} />)}
  </>
}
const WARM = new THREE.Color('#f0cdbd'), G = new THREE.Color('#a9adbd'), R1 = new THREE.Color('#7f88a0'), R2 = new THREE.Color('#aeb3c4'), R3 = new THREE.Color('#d3d1db')
