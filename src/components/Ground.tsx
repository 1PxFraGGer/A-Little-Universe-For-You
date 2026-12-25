import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { patch } from '../shaders/patch'
import { NOISE } from '../shaders/noise'
import { U, rng } from '../state/stage'
import { fbmJ } from './build'
/** Wind-blown grass, bending away from touch */
export function Grass({ count, area, center = [0, 0, 0], h = 0.4, base, tip, grow, avoid = 0 }: { count: number; area: [number, number]; center?: [number, number, number]; h?: number; base: string; tip: string; grow: { value: number }; avoid?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const g = useMemo(() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.36, 0.45, 0.02, 0.36, 0.45, 0.02, 0, 1, 0.12], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([-0.3, 1, 0.5, 0.3, 1, 0.5, -0.3, 1, 0.5, 0.3, 1, 0.5, 0, 1, 0.3], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]); return g }, [])
  const m = useMemo(() => patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8, envMapIntensity: 0.3 }), {
    key: 'grass', uniforms: { uTime: U.uTime, uGrow: grow, uPointer: U.uPointer, uPointerAmt: U.uPointerAmt, cB: { value: new THREE.Color(base) }, cT: { value: new THREE.Color(tip) } },
    vHead: NOISE + 'uniform float uTime,uGrow,uPointerAmt;uniform vec3 uPointer;varying float vH;varying float vN;',
    vBegin: `vec3 w=instanceMatrix[3].xyz;vH=position.y;vN=vnoise(w.xz*.7);float gr=smoothstep(h21(w.xz)*.6,h21(w.xz)*.6+.4,uGrow);vec3 transformed=position*gr;
      float gust=vnoise(w.xz*.35+uTime*vec2(.5,.25));float b=(gust-.35)*.9+sin(uTime*1.6+w.x*2.)*.08;transformed.z+=b*position.y*position.y*.5;transformed.x+=0.;
      `,
    fHead: 'varying float vH;varying float vN;uniform vec3 cB,cT;', fColor: 'diffuseColor.rgb=mix(cB,cT,vH*vH)*(.7+.6*vN);', fEmissive: 'totalEmissiveRadiance+=diffuseColor.rgb*vH*.12;',
  }), [])
  useEffect(() => {
    const r = rng(count + 1), o = new THREE.Object3D()
    for (let i = 0; i < count; i++) { let x = 0, z = 0, k = 0; do { x = (r() - 0.5) * area[0]; z = (r() - 0.5) * area[1] } while (avoid && Math.hypot(x, z) < avoid && k++ < 6); o.position.set(center[0] + x, center[1], center[2] + z); o.rotation.set((r() - 0.5) * 0.35, r() * 6.28, (r() - 0.5) * 0.35); const s = h * (0.5 + r() * 0.8); o.scale.set(0.018 + r() * 0.014, s, s * 0.5); o.updateMatrix(); ref.current.setMatrixAt(i, o.matrix) } ref.current.instanceMatrix.needsUpdate = true
  }, [count])
  useEffect(() => () => { g.dispose(); m.dispose() }, [])
  return <instancedMesh ref={ref} args={[g, m, count]} frustumCulled={false} />
}
/** Soft earth disc that fades into fog, with painted contact shade */
export function Earth({ y = 0, r = 40, a, b, z = 0, rough = 0.95 }: { y?: number; r?: number; a: string; b: string; z?: number; rough?: number }) {
  const m = useMemo(() => patch(new THREE.MeshStandardMaterial({ roughness: rough, envMapIntensity: 0.3 }), { key: 'earth', uniforms: { cA: { value: new THREE.Color(a) }, cBb: { value: new THREE.Color(b) } }, vHead: 'varying vec3 vWp;', vEnd: 'vWp=(modelMatrix*vec4(transformed,1.)).xyz;', fHead: NOISE + 'varying vec3 vWp;uniform vec3 cA,cBb;', fColor: 'float en=fbm(vWp.xz*.8)*.6+fbm(vWp.xz*4.)*.4;diffuseColor.rgb=mix(cA,cBb,smoothstep(.25,.75,en));' }), [])
  useEffect(() => () => m.dispose(), [])
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, z]} material={m} receiveShadow><circleGeometry args={[r, 48]} /></mesh>
}

/** Distant rolling hills that melt into the haze */
export function Ridges({ color, z = -26, n = 3, h = 3, seed = 1 }: { color: string; z?: number; n?: number; h?: number; seed?: number }) {
  const g = useMemo(() => Array.from({ length: n }, (_, k) => {
    const W = 90 + k * 60, N = 150, p: number[] = [], x: number[] = []
    for (let i = 0; i <= N; i++) { const X = (i / N - 0.5) * W, y = (0.35 + 0.9 * fbmJ(X * 0.05 + seed * 9 + k * 4, k * 3.3, 4)) * h * (0.8 + k * 0.75) + 0.25 * fbmJ(X * 1.1, k, 3); p.push(X, y, z - k * 14, X, -2, z - k * 14 + 3); if (i < N) x.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(x); return g
  }), [])
  return <>{g.map((q, i) => <mesh key={i} geometry={q}><meshBasicMaterial color={color} side={THREE.DoubleSide} /></mesh>)}</>
}
