import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoseField, useRoseUniforms, type RosePlacement } from '../components/Roses'
import { Motes, Petals, sampleText } from '../components/Particles'
import { Glow, Mist, Sky, useSky } from '../components/Sky'
import { CameraRig } from '../components/Camera'
import { Spot } from '../components/Spots'
import { NOISE } from '../shaders/noise'
import { box, cyl, dissolving, lathe, merge, rbox } from '../components/build'
import { U, rng, smooth, stage } from '../state/stage'
import { useStore } from '../state/store'
import { Env, FogTint, useMark, useTier } from './common'

function Moon() {
  const m = useMemo(() => new THREE.ShaderMaterial({ fog: false, vertexShader: 'varying vec3 vN,vP;void main(){vN=normalize(normalMatrix*normal);vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: NOISE + `varying vec3 vN,vP;
    float cr(vec3 p,float s){vec3 q=p*s,i=floor(q);float o=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){vec3 c=i+vec3(x,y,z);vec3 j=c+vec3(h31(c),h31(c+9.1),h31(c+4.7));float r=.22+.28*h31(c+2.);float d=length(q-j)/r;o+=smoothstep(1.,.82,d)*-.35+smoothstep(.25,.0,abs(d-.95))*.4*step(d,1.25);}return o;}
    void main(){vec3 p=normalize(vP);float f=vnoise3(p*2.2+3.)*.55+vnoise3(p*5.)*.3+vnoise3(p*13.)*.15;float maria=smoothstep(.40,.62,f);float a=mix(.98,.55,maria)+.05*cr(p,5.)+.05*cr(p,11.)+(.12*vnoise3(p*38.)-.06);
      float l=clamp(dot(normalize(vN),normalize(vec3(-.22,.16,.95))),0.,1.);l=.22+.78*pow(l,.6);vec3 c=mix(vec3(1.,.90,.80),vec3(.95,.68,.58),maria*.7)*a*l*1.1;gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }), [])
  useEffect(() => () => m.dispose(), [])
  return <group position={[-13.5, 14.5, -62]}><mesh material={m} rotation={[0.2, 0.5, 0.1]}><sphereGeometry args={[6.2, 56, 40]} /></mesh><Glow position={[0, 0, -3]} size={44} color="#ff8a70" opacity={0.2} /><Glow position={[0, 0, -2]} size={21} color="#ffcdb4" opacity={0.3} /></group>
}
function City({ n }: { n: number }) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const m = useMemo(() => new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime }, vertexShader: 'varying vec3 vP,vN,vS;varying float vI,vZ;void main(){vS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vP=position*vS;vN=normal;vI=instanceMatrix[3].x*3.1+instanceMatrix[3].z*1.7;vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);vZ=-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: NOISE + `varying vec3 vP,vN,vS;varying float vI,vZ;uniform float uTime;void main(){vec2 q=abs(vN.x)>.5?vP.zy:vP.xy;vec3 c=vec3(.030,.010,.017)*(1.+.8*max(vN.z,0.));if(abs(vN.y)<.5){vec2 g=q*vec2(2.4,2.1);vec2 id=floor(g),f=fract(g);float r=h21(id+floor(vI*7.));float w=step(.18,f.x)*step(f.x,.72)*step(.25,f.y)*step(f.y,.78);float on=step(.72,r)*(.7+.3*sin(uTime*.3+r*400.));c+=w*on*mix(vec3(1.,.50,.22),vec3(1.,.78,.55),h11(r*91.))*(.45+.75*h11(r*37.));}
      c=mix(c,vec3(.075,.02,.03),1.-exp(-vZ*vZ*.00036));gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }), [])
  useEffect(() => { const r = rng(44), o = new THREE.Object3D(); for (let i = 0; i < n; i++) { const a = (r() - 0.5) * 2.5, d = 22 + Math.pow(r(), 0.8) * 52, h = 3 + Math.pow(r(), 2.6) * 12; o.position.set(Math.sin(a) * d, -9 + h / 2, -Math.cos(a) * d); o.rotation.y = Math.floor(r() * 4) * 0.3 + a * 0.2; o.scale.set(1.6 + r() * 3, h, 1.6 + r() * 3); o.updateMatrix(); ref.current.setMatrixAt(i, o.matrix) } ref.current.instanceMatrix.needsUpdate = true; return () => m.dispose() }, [])
  return <instancedMesh ref={ref} args={[undefined, m, n]} frustumCulled={false}><boxGeometry /></instancedMesh>
}
/** two lights joined by a living line of sound */
const LA: [number, number, number] = [-0.72, 1.62, 0.2], LB: [number, number, number] = [0.72, 1.78, -0.1]
function Call() {
  const g = useMemo(() => { const n = 160, p: number[] = [], idx: number[] = []; for (let l = 0; l < 5; l++) for (let i = 0; i <= n; i++) for (const s of [-1, 1]) p.push(i / n, s, l); for (let l = 0; l < 5; l++) for (let i = 0; i < n; i++) { const a = l * (n + 1) * 2 + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); return g }, [])
  const m = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, a: { value: new THREE.Vector3(...LA) }, b: { value: new THREE.Vector3(...LB) }, e: { value: 0.5 }, v: { value: 0 } },
    vertexShader: NOISE + `uniform float uTime,e;uniform vec3 a,b;varying float vL,vU,vS;float w(float u,float l){float env=pow(max(sin(3.14159*u),0.),1.4);float talk=.35+.65*vnoise(vec2(uTime*.9+u*1.6,3.));float dir=mix(-1.,1.,step(.5,fract(uTime*.09)));float ph=uTime*(2.6+l*.35)*dir;
      return env*e*talk*(sin(u*22.+ph+l*.5)*.10+sin(u*47.-ph*1.7+l)*.055*vnoise(vec2(u*6.+uTime,l))+sin(u*9.+ph*.6)*.05)*(1.-l*.17);}
      void main(){float u=position.x,l=position.z;vec3 p=mix(a,b,u);p.y+=w(u,l)-sin(3.14159*u)*.10;vU=u;vL=l;vS=position.y;vec4 mv=modelViewMatrix*vec4(p,1.);mv.y+=position.y*(l<.5?.0065:.0035);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying float vL,vU,vS;uniform float v,uTime;void main(){vec3 c=mix(vec3(1.,.36,.28),vec3(1.,.72,.45),vU);float pulse=pow(max(0.,sin(vU*6.283-uTime*1.5)),24.);gl_FragColor=vec4(c*(1.1+pulse*1.6),(1.-vS*vS)*(vL<.5?.95:.34)*v);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }), [])
  const A = useRef<THREE.Group>(null!), B = useRef<THREE.Group>(null!)
  useFrame(() => { const t = stage.t, on = smooth(0.04, 0.12, t), T = stage.time; m.uniforms.v.value = on; m.uniforms.e.value += ((0.75 + stage.call * 1.5) - m.uniforms.e.value) * 0.05; const k = on * (1 + 0.07 * Math.sin(T * 2.1) + stage.call * 0.35), j = on * (1 + 0.07 * Math.sin(T * 2.1 + 2.2) + stage.call * 0.35); A.current.scale.setScalar(k + 0.001); B.current.scale.setScalar(j + 0.001) })
  const orb = (r: React.RefObject<THREE.Group>, p: [number, number, number], c: string) => <group ref={r} position={p}><mesh><sphereGeometry args={[0.042, 24, 16]} /><meshBasicMaterial color={new THREE.Color(c).multiplyScalar(2.2)} /></mesh><Glow size={0.62} color={c} opacity={0.75} /><Glow size={1.7} color={c} opacity={0.16} /></group>
  return <>{orb(A, LA, '#ff6a4e')}{orb(B, LB, '#ffc27a')}<mesh geometry={g} material={m} frustumCulled={false} /></>
}
/** faint stars that remember where she touches, until they spell I love you */
export const constellation = { centers: [[0, 1.12], [0, 0], [0, -1.12]] as [number, number][], pos: [0.25, 5.4, -6.5] as [number, number, number], w: 3.7 }
function Constellation() {
  const { camera, size } = useThree(), n = 420
  const { g, lit, tgt } = useMemo(() => { const t = sampleText(['I', 'love', 'you'], n, '"Bodoni Moda"', 'italic 400'), g = new THREE.BufferGeometry(), lit = new Float32Array(n), r = rng(3), s = new Float32Array(n); for (let i = 0; i < n; i++) s[i] = r(); g.setAttribute('position', new THREE.BufferAttribute(t, 3)); g.setAttribute('aL', new THREE.BufferAttribute(lit, 1)); g.setAttribute('aR', new THREE.BufferAttribute(s, 1)); return { g, lit, tgt: new Float32Array(n) } }, [])
  const m = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, w: { value: constellation.w / 2 }, uH: { value: 800 }, v: { value: 0 } }, vertexShader: 'attribute float aL,aR;uniform float uTime,w,uH;varying float vL,vR;void main(){vL=aL;vR=aR;vec3 j=vec3(sin(aR*91.),cos(aR*57.),0.)*.22*(1.-aL);vec4 mv=modelViewMatrix*vec4(position*w+j,1.);gl_PointSize=clamp((.036+.05*aR*aR+aL*.04)*uH/-mv.z,1.3,26.);gl_Position=projectionMatrix*mv;}', fragmentShader: 'uniform float uTime,v;varying float vL,vR;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(clamp(1.-d,0.,1.),1.7);float tw=.6+.4*sin(uTime*(1.+vR*2.)+vR*70.);gl_FragColor=vec4(mix(vec3(1.,.85,.8),vec3(1.,.62,.42)*1.8,vL),a*tw*mix(.85,1.,vL)*v);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }), [])
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ viewport }) => {
    m.uniforms.uH.value = size.height * viewport.dpr / (2 * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360)); const vis = smooth(0.8, 0.98, stage.t); m.uniforms.v.value = vis
    const p = g.getAttribute('position') as THREE.BufferAttribute, W = constellation.w / 2; let sum = 0; const full = stage.starsLit >= 1
    const touching = stage.pointerActive > 0.4 && vis > 0.7 && !useStore.getState().open
    for (let i = 0; i < n; i++) {
      if (full) tgt[i] = 1
      else if (touching && tgt[i] < 1) { v.set(p.getX(i) * W + constellation.pos[0], p.getY(i) * W + constellation.pos[1], constellation.pos[2]).project(camera); const dx = (v.x - stage.pointer.x) * size.width / size.height, dy = v.y - stage.pointer.y; if (dx * dx + dy * dy < 0.0085) tgt[i] = 1 }
      lit[i] += (tgt[i] - lit[i]) * 0.07; sum += tgt[i]
    }
    ; (g.getAttribute('aL') as THREE.BufferAttribute).needsUpdate = true
    if (!full) { stage.starsLit = sum / n; if (sum / n > 0.62) { stage.starsLit = 1; const st = useStore.getState(); st.set({ found: { ...st.found, stars: true } }) } }
  })
  return <points geometry={g} material={m} position={constellation.pos} frustumCulled={false} />
}
function Candles() {
  const [wax, glass, spots] = useMemo(() => { const P: [number, number, number, number][] = [[-1.25, 0, 0.9, 0.2], [-1.05, 0, 1.12, 0.13], [1.3, 0, 0.8, 0.18], [1.12, 0, 1.08, 0.12], [-1.55, 0.98, -1.6, 0.13], [1.5, 0.98, -1.6, 0.13], [0.1, 0.98, -1.62, 0.1]]; const w: THREE.BufferGeometry[] = [], g: THREE.BufferGeometry[] = []; for (const [x, y, z, h] of P) { w.push(cyl(0.036, 0.036, h, [x, y + h / 2, z], 16)); g.push(lathe([[0.02, 0.002], [0.068, 0.004], [0.072, h + 0.11], [0.066, h + 0.11], [0.062, 0.01]], 22, [x, y, z])) } return [merge(w), merge(g), P] }, [])
  const f = useRef<THREE.Group>(null!), L = useRef<THREE.PointLight>(null!), L2 = useRef<THREE.PointLight>(null!)
  const flame = useMemo(() => lathe([[0.001, 0], [0.009, 0.012], [0.011, 0.024], [0.007, 0.043], [0.001, 0.066]], 12), [])
  useFrame(() => { const T = stage.time; f.current.children.forEach((c, i) => { const k = 1 + 0.12 * Math.sin(T * 9 + i * 3) + 0.08 * Math.sin(T * 15.3 + i); c.scale.set(1, k, 1); c.rotation.z = 0.08 * Math.sin(T * 3 + i * 2) }); const fl = 1 + 0.1 * Math.sin(T * 8.3) + 0.06 * Math.sin(T * 13); L.current.intensity = 2.6 * fl; L2.current.intensity = 2.4 * (2 - fl) })
  return <><mesh geometry={wax}><meshStandardMaterial color="#f2d9c0" roughness={0.5} emissive="#ff8a3c" emissiveIntensity={0.35} /></mesh><mesh geometry={glass}><meshPhysicalMaterial color="#ffd9c2" transparent opacity={0.16} roughness={0.04} envMapIntensity={2} side={THREE.DoubleSide} depthWrite={false} /></mesh>
    <group ref={f}>{spots.map((s, i) => <group key={i} position={[s[0], s[1] + s[3], s[2]]}><mesh geometry={flame}><meshBasicMaterial color={[3.4, 1.7, 0.55]} /></mesh><Glow position={[0, 0.03, 0]} size={0.62} color="#ff8a3a" opacity={0.5} /></group>)}</group>
    <pointLight ref={L} position={[-1.15, 0.45, 1.05]} color="#ff9448" distance={5} decay={1.6} /><pointLight ref={L2} position={[1.2, 0.45, 1.0]} color="#ff9448" distance={5} decay={1.6} /></>
}
export default function Rooftop() {
  useMark(3)
  const q = useTier(), beat = useStore((s) => s.beat), pet = useMemo(() => ({ value: 0.6 }), [])
  const sky = useSky({ top: '#05020a', mid: '#19060f', low: '#4a1217', sun: '#6e2c2c', dir: [-0.207, 0.2, -0.955], cloud: 0.8, cloudCol: '#2c0f17', stars: 1, glow: 0.3 })
  const u = useRoseUniforms({ grow: 0.6, bloom: 0.55, sun: [-0.15, 0.4, -1], glow: 0.035 })
  const geo = useMemo(() => { const p: THREE.BufferGeometry[] = [box(9, 0.9, 0.2, [0, 0.45, -1.7]), rbox(9.1, 0.08, 0.34, 0.03, [0, 0.94, -1.7]), box(0.2, 0.9, 7, [-3.6, 0.45, 1.6]), box(0.2, 0.9, 7, [3.6, 0.45, 1.6])]; for (let x = -4; x <= 4; x += 0.8) p.push(box(0.12, 0.66, 0.24, [x, 0.45, -1.68])); const pl = [rbox(1.9, 0.34, 0.42, 0.03, [-1.75, 0.17, -1.2]), rbox(1.9, 0.34, 0.42, 0.03, [1.75, 0.17, -1.2]), rbox(0.5, 0.34, 0.9, 0.03, [-1.85, 0.17, 0.5]), rbox(0.5, 0.34, 0.9, 0.03, [1.85, 0.17, 0.4])]; return [merge(p), merge(pl)] }, [])
  const m = useMemo(() => ({ wall: dissolving({ color: '#6e4340', roughness: 0.9, pattern: 'stone' }), floor: dissolving({ color: '#57343a', roughness: 0.42, pattern: 'tile', envMapIntensity: 1 }), pl: dissolving({ color: '#3a2220', roughness: 0.7, pattern: 'grain' }) }), [])
  const roses = useMemo(() => { const r = rng(18), a: RosePlacement[] = [], n = Math.round(40 * (0.6 + q.count * 0.4)); for (let i = 0; i < n; i++) { const sd = i % 2 ? 1 : -1, back = i % 4 < 2; a.push(back ? { p: [sd * (0.85 + r() * 1.8), 0.3, -1.2 + (r() - 0.5) * 0.3], s: 0.6 + r() * 0.5, ry: (r() - 0.5) * 1.5, tilt: 0.5 + r() * 0.5, bloom: 0.8 + r() * 0.25 } : { p: [sd * (1.7 + r() * 0.35), 0.3, 0.05 + r() * 0.8], s: 0.55 + r() * 0.45, ry: -sd * 0.4 + (r() - 0.5) * 1.2, tilt: 0.6 + r() * 0.4, bloom: 0.8 + r() * 0.25 }) } return a }, [q.count])
  const front = useMemo<RosePlacement[]>(() => [{ p: [-0.62, 0, 1.55], s: 0.9, ry: 0.28, tilt: 0.95, delay: 0 }, { p: [0.62, 0, 1.6], s: 0.84, ry: -0.3, tilt: 0.95, delay: 0 }, { p: [-0.66, 0, 1.1], s: 1.0, ry: 0.4, tilt: 0.8, delay: 0.1 }, { p: [0.7, 0, 1.05], s: 1.06, ry: -0.4, tilt: 0.8, delay: 0.1 }], [])
  const heart = useRef<THREE.Sprite>(null!)
  useFrame(() => { const t = stage.t, T = stage.time; u.uGrow.value = 0.7 + 0.3 * smooth(0, 0.1, t); u.uBloom.value = 0.5 + 0.5 * smooth(0.02, 0.3, t); pet.value = 0.5 + 0.5 * smooth(0.3, 0.7, t); const b = (T * 1.05) % 1, beatV = Math.exp(-b * 7) + 0.6 * Math.exp(-Math.abs(b - 0.28) * 16); const h = 0.25 + stage.heart; u.uGlow.value = 0.035 + beatV * 0.12 * h; heart.current.scale.setScalar(1.3 + beatV * 0.5 * h); (heart.current.material as THREE.SpriteMaterial).opacity = (0.12 + beatV * 0.3) * h * smooth(0.02, 0.1, t); stage.call *= 0.996; stage.heart *= 0.995 })
  return <>
    <Sky u={sky} /><FogTint color="#260a10" density={0.02} /><Env sky="#4a1a22" ground="#1a080b" warm="#ff9a6a" cool="#7a3550" intensity={0.55} />
    <directionalLight position={[-6, 9, -16]} intensity={2.4} color="#ffb9a0" castShadow={q.shadows} shadow-mapSize={[1024, 1024]} shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={5} shadow-camera-bottom={-4} shadow-camera-far={34} shadow-normalBias={0.03} shadow-bias={-0.0008} />
    <hemisphereLight args={['#7a2c3a', '#2a0c10', 1.1]} /><directionalLight position={[1.5, 3, 6]} intensity={1.0} color="#ffb59c" />
    <Moon /><City n={Math.round(210 * (0.5 + q.count * 0.5))} />
    <mesh geometry={geo[0]} material={m.wall} castShadow receiveShadow /><mesh geometry={geo[1]} material={m.pl} castShadow receiveShadow /><mesh rotation-x={-Math.PI / 2} material={m.floor} receiveShadow><planeGeometry args={[7.2, 8]} /></mesh>
    <RoseField kind="red" items={roses} u={u} detail={q.seg} green="#2f4327" /><RoseField kind="red" items={front} u={u} detail={q.seg * 2} green="#2f4327" />
    <Candles /><Call /><Constellation />
    <sprite ref={heart} position={[0, 1.6, -0.6]}><spriteMaterial map={useGlow()} color="#ff2f3f" transparent depthWrite={false} blending={THREE.AdditiveBlending} opacity={0} fog={false} /></sprite>
    <Mist position={[0, -3.2, -26]} size={[90, 9]} color="#7a2630" opacity={0.6} scale={1.3} /><Mist position={[-9, 15, -50]} size={[52, 9]} color="#8a4450" opacity={0.55} speed={0.035} scale={1.2} />
    <Petals count={Math.round(150 * q.count) + 24} box={[6.5, 5, 7]} center={[0, 2.2, -0.2]} color="#b30a1e" rim="#ff5a5e" alpha={pet} size={0.085} fall={0.18} wind={0.22} glow={0.18} />
    <Motes count={Math.round(240 * q.count)} box={[6, 3.5, 6]} center={[0, 1.6, 0]} color="#ff9a5a" size={0.014} drift={[0.03, 0.12, 0]} />
    <CameraRig orbit={0.07} depth={3.6} keys={[
      { t: 0, p: [0.9, 1.5, 5.6], l: [-0.6, 2.3, -8], f: 54 }, { t: 0.077, p: [0.5, 1.6, 4.6], l: [0, 1.95, -2], f: 52 }, { t: 0.2, p: [-1.0, 1.7, 3.35], l: [0, 1.72, 0], f: 50 }, { t: 0.4, p: [1.05, 1.62, 3.3], l: [0, 1.7, 0], f: 50 }, { t: 0.55, p: [0.35, 1.55, 3.7], l: [0, 1.5, 0], f: 50 }, { t: 0.72, p: [-0.7, 1.45, 4.2], l: [-0.1, 1.75, -2], f: 52 }, { t: 0.92, p: [0, 1.5, 4.9], l: [0, 2.5, -4], f: 55 }, { t: 1, p: [0, 1.55, 5.0], l: [0, 2.72, -4], f: 59 }]} />
    {beat >= 13 && <><Spot id="call" p={[0, 1.66, 0.05]} /><Spot id="heart" p={[-0.66, 1.14, -1.55]} /><Spot id="red1" p={[-0.66, 1.05, 1.25]} /><Spot id="red2" p={[0.7, 1.1, 1.2]} /><Spot id="note" p={[0.62, 1.14, -1.45]} /></>}
    {beat >= 13 && <Envelope />}
  </>
}
function Envelope() {
  const g = useMemo(() => { const f = new THREE.Shape(); f.moveTo(-0.17, 0); f.lineTo(0.17, 0); f.lineTo(0, -0.12); f.closePath(); return [rbox(0.34, 0.22, 0.012, 0.004, [0, 0, 0]), new THREE.ExtrudeGeometry(f, { depth: 0.004, bevelEnabled: false }).translate(0, 0.108, 0.006), cyl(0.026, 0.026, 0.012, [0, 0.0, 0.014], 20, [Math.PI / 2, 0, 0])] }, [])
  const r = useRef<THREE.Group>(null!); useFrame(() => { r.current.position.y = 1.16 + Math.sin(stage.time * 1.1) * 0.02; r.current.rotation.set(-0.4, Math.sin(stage.time * 0.6) * 0.18, 0.06) })
  return <group ref={r} position={[0.62, 1.16, -1.5]} scale={1.15}><mesh geometry={g[0]}><meshStandardMaterial color="#f3dccb" roughness={0.85} /></mesh><mesh geometry={g[1]}><meshStandardMaterial color="#e2c2ae" roughness={0.85} /></mesh><mesh geometry={g[2]}><meshStandardMaterial color="#9c0f22" roughness={0.35} /></mesh><Glow position={[0, 0, -0.05]} size={0.9} color="#ff8f62" opacity={0.3} /></group>
}
import { glowTexture } from '../components/Sky'
const useGlow = () => useMemo(() => glowTexture(), [])
