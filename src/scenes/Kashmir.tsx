import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoseField, rosePoint, useRoseUniforms, type RosePlacement } from '../components/Roses'
import { LightText, Motes, Petals } from '../components/Particles'
import { Glow, Mist, Shaft, Sky, useSky } from '../components/Sky'
import { CameraRig } from '../components/Camera'
import { Spot } from '../components/Spots'
import { NOISE } from '../shaders/noise'
import { patch } from '../shaders/patch'
import { at, cyl, fbmJ, lathe, merge, ridged, terrain } from '../components/build'
import { config } from '../config/universe.config'
import { U, rng, smooth, stage } from '../state/stage'
import { useStore } from '../state/store'
import { Env, FogTint, useMark, useTier } from './common'

const WATER = -0.35
function Mountains() {
  const [near, far, mat] = useMemo(() => {
    const snow = new THREE.Color('#dfe9fb'), rock = new THREE.Color('#0b1226'), t = new THREE.Color()
    const col = (x: number, y: number, z: number, s: number) => t.copy(rock).lerp(snow, THREE.MathUtils.clamp((s - 0.6) * 4.5 + (fbmJ(x * 0.35, z * 0.35, 4) - 0.5) * 2.4 + 0.15, 0, 1))
    const near = terrain(230, 70, 190, 64, (x, z) => { const d = -z - 62, k = Math.max(0, Math.min(1, (d + 4) / 34)); const valley = 0.32 + 0.68 * Math.min(1, Math.pow(Math.abs(x + 5) / 46, 1.2)); return WATER - 0.6 + k * k * (3 - 2 * k) * (ridged(x * 0.021 + 3, z * 0.026, 6) * 40 * valley + 4) }, col, 0, -92)
    const far = terrain(420, 80, 190, 44, (x, z) => { const k = 1 - Math.min(1, Math.abs(z + 200) / 40), pk = Math.exp(-Math.pow((x - 8) / 40, 2)) * 34; return WATER - 2 + k * (ridged(x * 0.013 + 11, z * 0.016 + 2, 6) * 58 + 4 + pk * 0.6) }, col, 0, -200)
    const mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, envMapIntensity: 0.35, side: THREE.DoubleSide }), { key: 'mtn', vHead: 'varying vec3 vWp;', vEnd: 'vWp=(modelMatrix*vec4(transformed,1.)).xyz;', fHead: NOISE + 'varying vec3 vWp;', fColor: 'float mn=vnoise(vWp.xz*1.2)*.5+vnoise(vWp.xz*4.+vWp.y)*.5;diffuseColor.rgb*=.78+.42*mn;float yy=abs(vWp.y+.35);float fo=smoothstep(.42,.62,vnoise(vWp.xz*.16)*.55+vnoise(vWp.xz*1.7)*.45+(1.-smoothstep(0.,11.,yy))*.22-smoothstep(5.,14.,yy)*.4)*step(-115.,vWp.z);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.04,.085),fo*.88);' })
    return [near, far, mat]
  }, [])
  const G = <><mesh geometry={near} material={mat} /><mesh geometry={far} material={mat} /></>
  return <>{G}<group scale={[1, -1, 1]} position={[0, 2 * WATER, 0]}>{G}</group></>
}
function Pines({ n }: { n: number }) {
  const geo = useMemo(() => { const g: THREE.BufferGeometry[] = [], r = rng(2); for (let i = 0; i < 6; i++) { const y = 0.25 + i * 0.27, R = 0.52 * (1 - i / 6.6), c = new THREE.ConeGeometry(R, 0.44, 12, 2, true), p = c.getAttribute('position'); for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) { const a = Math.atan2(p.getX(k), p.getZ(k)), s = 1 + 0.16 * Math.sin(a * 6 + i) + (r() - 0.5) * 0.06; p.setX(k, p.getX(k) * s); p.setZ(k, p.getZ(k) * s); p.setY(k, p.getY(k) - 0.05 * Math.cos(a * 6 + i)) } c.computeVertexNormals(); g.push(at(c, [0, y, 0])) } g.push(cyl(0.05, 0.07, 0.3, [0, 0.05, 0], 6)); return merge(g) }, [])
  const mat = useMemo(() => patch(new THREE.MeshStandardMaterial({ roughness: 0.9, envMapIntensity: 0.3, side: THREE.DoubleSide }), { key: 'pine', vHead: 'varying vec3 vL;varying vec3 vNn;', vEnd: 'vL=position;vNn=normal;', fHead: NOISE + 'varying vec3 vL;varying vec3 vNn;', fColor: 'float ps=fract((vL.y-.03)/.27);float sn=smoothstep(.3,.75,ps+.45*vnoise(vL.xz*14.+vL.y*9.)-.15);diffuseColor.rgb=mix(vec3(.018,.045,.075),vec3(.70,.80,.95),sn);' }), [])
  const ref = useRef<THREE.InstancedMesh>(null!), mir = useRef<THREE.InstancedMesh>(null!)
  useEffect(() => { const r = rng(9), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { const sd = i % 2 ? 1 : -1, z = -5 - r() * 46, x = sd * (4.2 + (-z) * 0.36 + Math.pow(r(), 1.5) * 13); const s = 1.5 + r() * 2; o.position.set(x, WATER + 0.12, z); o.rotation.y = r() * 6; o.scale.set(s, s * (1 + r() * 0.35), s); o.updateMatrix(); ref.current.setMatrixAt(i, o.matrix); mir.current.setMatrixAt(i, o.matrix) } ref.current.instanceMatrix.needsUpdate = mir.current.instanceMatrix.needsUpdate = true }, [n])
  return <><instancedMesh ref={ref} args={[geo, mat, n]} frustumCulled={false} /><group scale={[1, -1, 1]} position={[0, 2 * WATER, 0]}><instancedMesh ref={mir} args={[geo, mat, n]} frustumCulled={false} /></group></>
}
/** Frozen lake: the world is mirrored beneath a sheet of cracked, snow-dusted ice */
function Ice() {
  const m = useMemo(() => new THREE.ShaderMaterial({ transparent: true, uniforms: { uTime: U.uTime }, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: NOISE + `varying vec3 w;
    float crack(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){vec2 c=vec2(x,y);vec2 o=c+vec2(h21(i+c),h21(i+c+17.))-f;float d=dot(o,o);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
    void main(){vec3 V=normalize(cameraPosition-w);float dist=length(cameraPosition-w);float fr=pow(max(0.,1.-max(V.y,0.)),4.);vec2 p=w.xz;vec2 wp=p+vec2(vnoise(p*.9),vnoise(p*.9+7.))*.9;
      float ck=smoothstep(.035,.0,crack(wp*.32))*.75+smoothstep(.03,.0,crack(wp*.9+4.))*.3;ck*=smoothstep(34.,6.,dist);float sn=smoothstep(.5,.78,fbm(p*.22+3.)+.12*vnoise(p*3.));float sp=step(.9965,h21(floor(p*42.)))*smoothstep(16.,3.,dist);
      vec3 c=mix(vec3(.012,.035,.10),vec3(.06,.13,.28),fbm(p*.5));c+=ck*vec3(.32,.52,.85)*.5;c=mix(c,vec3(.42,.54,.78),sn*.34);c+=sp*vec3(.8,.9,1.)*1.2;
      float a=mix(.74,.30,fr)+sn*.22+ck*.25;gl_FragColor=vec4(c,clamp(a,0.,1.));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }), [])
  return <mesh rotation-x={-Math.PI / 2} position={[0, WATER, -40]} material={m} renderOrder={1}><planeGeometry args={[300, 130]} /></mesh>
}
const HY = 0.62, HS = 1.0
function Hero() {
  const u = useRoseUniforms({ grow: 1, bloom: 0.62, wind: 0.12, glow: 0.1, sun: [0.25, 0.6, -1] }), dome = useRef<THREE.Group>(null!), dew = useRef<THREE.InstancedMesh>(null!), light = useRef<THREE.PointLight>(null!), halo = useRef<THREE.Group>(null!), knobM = useRef<THREE.MeshStandardMaterial>(null)
  const items = useMemo<RosePlacement[]>(() => [{ p: [0, HY, 0], s: HS, ry: 0, tilt: 0.72, delay: 0 }], [])
  const [glass, ped, brass, knob] = useMemo(() => {
    const pr: [number, number][] = [[0.42, 0], [0.42, 0.9]]; for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI / 2; pr.push([0.42 * Math.cos(a) + 0.0001, 0.9 + 0.42 * Math.sin(a)]) }
    return [lathe(pr, 64, [0, HY + 0.02, 0]), lathe([[0.001, 0], [0.62, 0], [0.6, 0.07], [0.5, 0.11], [0.36, 0.17], [0.33, 0.4], [0.38, 0.5], [0.52, 0.55], [0.54, 0.6], [0.52, 0.62], [0.001, 0.62]], 56, [0, 0, 0]), merge([lathe([[0.425, 0], [0.47, 0.005], [0.475, 0.03], [0.44, 0.045], [0.425, 0.04]], 64, [0, HY, 0])]), at(new THREE.SphereGeometry(0.028, 20, 14), [0, HY + 1.37, 0])]
  }, [])
  const gm = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, uTime: U.uTime }, vertexShader: 'varying vec3 vN,vV,vP;void main(){vP=position;vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}', fragmentShader: NOISE + `varying vec3 vN,vV,vP;uniform float k,uTime;void main(){float n=vnoise3(vP*7.)*.7+vnoise3(vP*21.)*.3;float d=n*.8+.2*(vP.y-.6)/1.4-k*1.2+.1;if(k>.001&&d<0.)discard;float f=pow(max(0.,1.-abs(dot(normalize(vN),normalize(vV)))),2.6);vec3 R=reflect(-vV,normalize(vN));float s1=smoothstep(.988,.9995,dot(R,normalize(vec3(-.55,.55,.62))))*.4;float bar=smoothstep(.035,.0,abs(R.x-.62))*smoothstep(-.35,.1,R.y)*smoothstep(.75,.35,R.y)*.5;
      float fz=smoothstep(.55,.9,vnoise3(vP*vec3(5.,5.,5.))+.55*smoothstep(.95,.62,vP.y))*.5*(.5+.5*vnoise3(vP*46.));vec3 c=vec3(.55,.75,1.)*f*1.1+vec3(1.)*(s1+bar)+vec3(.72,.84,1.)*fz;float e=k>.001?smoothstep(.05,0.,d):0.;c+=vec3(.6,.85,1.)*e*3.;gl_FragColor=vec4(c,clamp(f*.75+s1+bar+fz*.55+e,0.,1.));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }), [])
  const N = 42
  useEffect(() => {
    // dew: placed on the real petal surface in the opened state
    const r = rng(7), o = new THREE.Object3D(), v = new THREE.Vector3(), rot = new THREE.Matrix4().makeRotationX(0.72), hs = 0.2
    for (let i = 0; i < N; i++) { const pet = Math.floor(r() * 17), T0 = -6.28 + pet * (Math.PI * 2 / 3.6), rr = 0.62 + r() * 0.3, b = 0.3 + 0.7 * Math.min(1.25, 1.2 - 0.25 * T0 / 47); rosePoint((r() - 0.5) * 1.1, rr, T0, b, v); v.multiplyScalar(hs * (0.7 + 0.3 * b)).applyMatrix4(rot); o.position.set(v.x, HY + HS * (1 + v.y) + 0.002, v.z); const s = 0.0022 + r() * r() * 0.0045; o.scale.set(s, s * 0.8, s); o.updateMatrix(); dew.current.setMatrixAt(i, o.matrix) } dew.current.instanceMatrix.needsUpdate = true
  }, [])
  const burst = useMemo(() => ({ value: 0 }), [])
  useFrame(() => { const d = stage.dome, T = stage.time; gm.uniforms.k.value = d; dome.current.visible = d < 0.98; if (knobM.current) knobM.current.opacity = 1 - smooth(0.02, 0.2, d); u.uBloom.value = 0.62 + 0.38 * smooth(0, 1, d); u.uGlow.value = 0.03 + 0.015 * Math.sin(T * 0.9) + d * 0.02; light.current.intensity = 0.7 + d * 0.35 + Math.sin(T * 0.9) * 0.08; dew.current.visible = d > 0.9 || d === 0 ; dew.current.scale.setScalar(1); burst.value = smooth(0.05, 0.4, d) * (1 - smooth(0.7, 1, d) * 0.75); halo.current.rotation.y = T * 0.12 })
  return <>
    <mesh geometry={ped}><meshStandardMaterial color="#8fa3c9" roughness={0.75} envMapIntensity={0.7} /></mesh><mesh geometry={brass}><meshStandardMaterial color="#cdd7ea" metalness={1} roughness={0.22} envMapIntensity={1.5} /></mesh>
    <mesh position={[0, HY + 0.012, 0]} rotation-x={-Math.PI / 2}><circleGeometry args={[0.42, 48]} /><meshStandardMaterial color="#dfeaff" roughness={0.9} /></mesh>
    <RoseField kind="blue" items={items} u={u} hero foliage={false} green="#28493f" cold={1} />
    <instancedMesh ref={dew} args={[undefined, undefined, N]} frustumCulled={false}><sphereGeometry args={[1, 12, 10]} /><meshPhysicalMaterial color="#dcebff" roughness={0.02} metalness={0.15} transparent opacity={0.75} envMapIntensity={3} clearcoat={1} /></instancedMesh>
    <group ref={dome}><mesh geometry={glass} material={gm} renderOrder={5} /><mesh geometry={knob}><meshStandardMaterial color="#cdd7ea" metalness={1} roughness={0.22} envMapIntensity={1.5} transparent opacity={1} ref={knobM} /></mesh></group>
    <group ref={halo}><Motes count={150} box={[1.7, 1.9, 1.7]} center={[0, HY + 0.8, 0]} color="#bfe0ff" size={0.02} drift={[0, 0.08, 0]} alpha={burst} opacity={1.2} /></group>
    <Motes count={34} box={[0.7, 1.2, 0.7]} center={[0, HY + 0.6, 0]} color="#9ccaff" size={0.012} drift={[0, 0.05, 0]} swirl={0.05} />
    <pointLight ref={light} position={[0, HY + 1.25, 0.5]} color="#7fb0ff" distance={4.5} decay={1.7} /><Glow position={[0, HY + 1.05, -0.45]} size={2.5} color="#3f7bff" opacity={0.34} />
  </>
}
export default function Kashmir() {
  useMark(4)
  const q = useTier(), { size } = useThree(), beat = useStore((s) => s.beat), finale = useStore((s) => s.finale), letter = useStore((s) => s.letter), form = useMemo(() => ({ value: 0 }), []), rise = useMemo(() => ({ value: 0 }), [])
  const sky = useSky({ top: '#02061a', mid: '#081640', low: '#28488c', sun: '#cfe2ff', dir: [0.2, 0.47, -0.9], size: 0.0011, stars: 1, aurora: 1.25, glow: 0.2 })
  const u = useRoseUniforms({ grow: 1, bloom: 1, sun: [0.3, 0.5, -1], glow: 0.05 })
  const roses = useMemo(() => { const r = rng(27), a: RosePlacement[] = [], n = Math.round(74 * (0.5 + q.count * 0.5)); let k = 0; while (a.length < n && k++ < 900) { const x = (r() - 0.5) * 7, z = 2.3 - r() * 5.2; if (Math.hypot(x, z) < 0.85 || (z > 0.2 && Math.abs(x) < 0.62 + (z - 0.2) * 0.1)) continue; a.push({ p: [x, -0.05, z], s: 0.5 + r() * 0.42, ry: (r() - 0.5) * 1.8 - Math.sign(x) * 0.2, tilt: 0.45 + r() * 0.55, bloom: 0.8 + r() * 0.25, delay: 0 }) } return a }, [q.count])
  const shore = useMemo(() => { const w = new THREE.Color('#e4edff'); return terrain(34, 11, 110, 40, (x, z) => { const e = smooth(-4.2, -2.4, z + 0.5 * Math.sin(x * 0.8)); return WATER - 0.35 + e * (0.66 + Math.max(0, Math.hypot(x, z) - 1) * 0.035 + fbmJ(x * 0.9, z * 0.9, 4) * 0.22 * Math.min(1, Math.hypot(x, z) * 0.4)) }, () => w, 0, 0) }, [])
  const snowM = useMemo(() => patch(new THREE.MeshStandardMaterial({ color: '#c9d8f5', roughness: 0.92, envMapIntensity: 0.4 }), { key: 'snow', vHead: 'varying vec3 vWp;', vEnd: 'vWp=(modelMatrix*vec4(transformed,1.)).xyz;', fHead: NOISE + 'varying vec3 vWp;', fColor: 'float sn=fbm(vWp.xz*3.);diffuseColor.rgb*=.82+.3*sn;', fEmissive: 'float gx=step(.9955,h21(floor(vWp.xz*95.)));totalEmissiveRadiance+=vec3(.6,.8,1.)*gx*.9*smoothstep(7.,1.5,length(vViewPosition));' }), [])
  const portrait = size.width < size.height, words = config.recipientName ? (portrait ? config.recipientName.split(/\s+/) : [config.recipientName]) : portrait ? config.finale.starWords : [config.finale.starWords.join(' ')]
  // fit the words of stars into the open sky above the closing lines
  const ww = portrait ? Math.min(45 * (size.width / size.height), (51 * Math.max(0.28, 1 - 400 / size.height)) / Math.max(1, words.length * 0.33)) : Math.min(30, 26 * (size.width / size.height)), wy = portrait ? 16.1 + 51 * (0.5 - 66 / size.height) - ww * words.length * 0.165 : 23
  useFrame(() => { const f = stage.finale; form.value = smooth(0.42, 1, f); rise.value = smooth(0.02, 0.4, f) })
  return <>
    <Sky u={sky} mirror /><FogTint color="#1d3870" density={0.006} /><Env sky="#1d3468" ground="#0b1638" warm="#cfe1ff" cool="#5b86e6" intensity={0.6} />
    <directionalLight position={[6, 9, -16]} intensity={2.5} color="#c4d8ff" /><directionalLight position={[-5, 6, 7]} intensity={0.6} color="#8fb0ff" /><hemisphereLight args={['#5478c4', '#101b3c', 0.8]} />
    <Mountains /><Pines n={Math.round(120 * (0.4 + q.count * 0.6))} /><Ice /><mesh geometry={shore} material={snowM} renderOrder={2} />
    <RoseField kind="blue" items={roses} u={u} detail={q.seg} green="#2c4c52" cold={1} /><Hero />
    <Shaft position={[2.6, 4.2, -7]} rotation={[0.1, 0, -0.42]} size={[2.4, 11]} color="#7fa8ff" opacity={0.13} /><Shaft position={[0.9, 4.2, -8]} rotation={[0.1, 0, -0.36]} size={[1.6, 11]} color="#a9c6ff" opacity={0.1} />
    <Mist position={[0, 1.2, -50]} size={[150, 6]} color="#7f9fda" opacity={0.7} scale={1.2} speed={0.03} /><Mist position={[0, 0.3, -9]} size={[34, 2.2]} color="#7f9fda" opacity={0.3} speed={0.06} /><Mist position={[0, 14, -120]} size={[260, 16]} color="#7d9fdc" opacity={0.5} scale={1.2} />
    <Motes count={Math.round(1500 * q.count)} box={[12, 9, 14]} center={[0, 3.2, -1]} color="#eef5ff" size={0.026} drift={[0.18, -0.5, 0.05]} twinkle={0.15} swirl={0.14} additive={false} opacity={0.95} />
    <Petals count={Math.round(60 * q.count) + 10} box={[7, 4, 7]} center={[0, 2, 0]} color="#3566e4" rim="#bcdcff" size={0.07} glow={0.25} fall={0.15} />
    {(letter || finale) && <><Petals rise count={Math.round(1900 * q.count) + 200} box={[24, 26, 22]} center={[0, 10, -8]} color="#2f63ea" rim="#c4e1ff" alpha={rise} size={0.25} fall={1.1} wind={0.15} glow={1.1} />
      <LightText lines={words} count={Math.round(3600 * (0.5 + q.count * 0.5))} form={form} color="#d8e8ff" position={[0, wy, -30]} width={ww} size={0.26} spread={26} font={'"Cormorant Garamond"'} /></>}
    <CameraRig orbit={0.04} depth={2.6} finale={{ t: 0, p: [0, 5.4, 13], l: [0, 13.6, -20], f: 58 }} keys={[
      { t: 0, p: [3.2, 5.2, -27], l: [-3, 8.5, -80], f: 56 }, { t: 0.12, p: [2.0, 3.4, -20], l: [-1, 7, -80], f: 55 }, { t: 0.4999, p: [-1.4, 2.6, 9.5], l: [0, 2.2, -12], f: 52 }, { t: 0.75, p: [-0.5, 1.9, 5.2], l: [0, 1.6, -1], f: 48 }, { t: 1, p: [0, 1.86, 2.75], l: [0, 1.5, 0], f: 46 }]} />
    {beat >= 2 && !letter && !finale && <Spot id="hero" p={[0, HY + 1.0, 0.12]} on={() => stage.dome === 0} />}
  </>
}
