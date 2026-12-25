import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { patch } from '../shaders/patch'
import { NOISE } from '../shaders/noise'
import { U, rng } from '../state/stage'
import { config, type RoseKey } from '../config/universe.config'

/* ------------------------------------------------------------------ *
 * A rose is ~31 separate, overlapping petals laid along a spiral.
 * The petal curve is evaluated in the vertex shader, so every rose can
 * open and close in real time and hundreds can share one draw call.
 * ------------------------------------------------------------------ */
const T_IN = 74, T_OUT = -4.6, STEP = (2 * Math.PI) / 3.6
export const ROSE_GLSL = /* glsl */`
vec3 roseP(float s,float r,float T0,float b){
  float inner=clamp((T0+6.28)/80.,0.,1.);
  float T=T0+s*1.09;
  float phi=1.5708*exp(-T/25.1327)*b;
  phi+=s*.05*(1.-inner);
  float q=1.25*s*s-.25;
  float x=1.-.5*q*q;
  x-=.26*smoothstep(.55,1.,abs(s));
  x*=mix(1.,.93,h11(T0*3.7));
  float k=1.27689*r-1.;
  float y=1.95653*r*r*k*k*sin(phi);
  y+=(1.-inner)*r*r*r*(.045*sin(s*5.+T0*5.1)+.02*sin(s*11.+T0));
  float tip=smoothstep(.78,1.,r)*(1.-inner)*.09*b; 
  float bud=smoothstep(.3,.95,inner);
  float R=x*(r*sin(phi)+y*cos(phi))+tip*.4;
  R+=bud*(.13*sin(3.0*r)-.10*r*r*r);
  float Z=x*(r*cos(phi)-y*sin(phi))*(1.-.10*bud*bud)-tip;
  return vec3(R*sin(T),Z,R*cos(T));
}`
const petalF = (n: number) => { const s = Math.sin(n * 0.1031 * 43.7) * 143.5; return s - Math.floor(s) }
/** CPU twin of the shader, used to place dew on the hero rose. */
export function rosePoint(s: number, r: number, T0: number, b: number, out = new THREE.Vector3()) {
  const inner = Math.min(1, Math.max(0, (T0 + 6.28) / 80)), T = T0 + s * 1.09
  const phi = 1.5708 * Math.exp(-T / 25.1327) * b + s * 0.05 * (1 - inner)
  const q = 1.25 * s * s - 0.25, x = (1 - 0.5 * q * q) * 0.965
  const k = 1.27689 * r - 1
  const y = 1.95653 * r * r * k * k * Math.sin(phi) + (1 - inner) * r ** 3 * (0.045 * Math.sin(s * 5 + T0 * 5.1) + 0.02 * Math.sin(s * 11 + T0))
  const c = Math.min(1, Math.max(0, (r - 0.78) / 0.22)), tip = c * c * (3 - 2 * c) * (1 - inner) * 0.09 * b
  const R = x * (r * Math.sin(phi) + y * Math.cos(phi)) + tip * 0.4
  const kb = Math.min(1, Math.max(0, (inner - 0.3) / 0.65)), bud = kb * kb * (3 - 2 * kb), R2 = R + bud * (0.13 * Math.sin(3 * r) - 0.1 * r ** 3)
  return out.set(R2 * Math.sin(T), x * (r * Math.cos(phi) - y * Math.sin(phi)) - tip, R2 * Math.cos(T))
}
const cache = new Map<string, THREE.BufferGeometry>()
export function roseGeometry(su: number, sv: number) {
  const key = `r${su}_${sv}`; if (cache.has(key)) return cache.get(key)!
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = []
  const n = Math.floor((T_IN - T_OUT) / STEP) + 1
  for (let p = 0; p < n; p++) {
    const T0 = T_OUT + p * STEP, base = pos.length / 3
    for (let j = 0; j <= sv; j++) for (let i = 0; i <= su; i++) {
      const s = (i / su) * 2 - 1, r = 0.04 + 0.96 * Math.pow(j / sv, 0.85)
      pos.push(s, r, T0); nor.push(0, 1, 0); uv.push(i / su, r)
    }
    for (let j = 0; j < sv; j++) for (let i = 0; i < su; i++) {
      const a = base + j * (su + 1) + i, b = a + 1, c = a + su + 1, d = c + 1
      idx.push(a, c, b, b, c, d)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx)
  cache.set(key, g); return g
}

function leaf(len: number, wid: number, curl: number) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [], N = 7
  for (let i = 0; i <= N; i++) {
    const t = i / N, w = wid * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.85) * (1 + 0.1 * (i % 2)), y = curl * Math.sin(t * 2.2) - curl * t * t * 1.1
    for (const k of [-1, 0, 1]) { pos.push(k * w, y + Math.abs(k) * w * 0.35, t * len); uv.push(k * 0.5 + 0.5, t) }
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < 2; k++) { const a = i * 3 + k; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); fixN(g); return g
}
/** pointed tips collapse to zero-length normals; point them up instead of letting them turn into NaN */
function fixN(g: THREE.BufferGeometry) { g.computeVertexNormals(); const n = g.getAttribute('normal'); for (let i = 0; i < n.count; i++) if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) < 0.5) n.setXYZ(i, 0, 1, 0) }
const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s))
/** Stem of height 1 with leaves, plus sepals under the bloom (head is at y=1). */
export function stemGeometry(withSepals = true) {
  const key = 'stem' + withSepals; if (cache.has(key)) return cache.get(key)!
  const parts: THREE.BufferGeometry[] = []
  const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.03, 0.35, 0.01), new THREE.Vector3(-0.015, 0.7, -0.01), new THREE.Vector3(0, 1.0, 0)])
  parts.push(new THREE.TubeGeometry(c, 8, 0.011, 5))
  const L = [[0.3, 0.6, 0.2], [0.42, 3.2, 0.24], [0.55, 5.0, 0.22], [0.66, 1.9, 0.19], [0.18, 4.2, 0.18]]
  for (const [y, a, s] of L) parts.push(leaf(s, s * 0.3, 0.05).applyMatrix4(M(0.01, y, 0, -0.35, a)))
  if (withSepals) for (let i = 0; i < 5; i++) parts.push(leaf(0.13, 0.022, -0.02).applyMatrix4(M(0, 0.985, 0, 0.2, i * 1.2566)))
  const g = mergeGeometries(parts.map((p) => p.index ? p.toNonIndexed() : p))!; cache.set(key, g); return g
}
export function foliageGeometry() {
  if (cache.has('fol')) return cache.get('fol')!
  const r = rng(5), parts: THREE.BufferGeometry[] = []
  for (let i = 0; i < 26; i++) { const a = r() * 6.28, e = r(), s = 0.16 + r() * 0.14; parts.push(leaf(s, s * 0.32, 0.05).applyMatrix4(M(Math.sin(a) * 0.17 * (1 - e * 0.6), 0.04 + e * 0.36, Math.cos(a) * 0.17 * (1 - e * 0.6), -0.2 - e * 0.7, a + (r() - 0.5)))) }
  const g = mergeGeometries(parts)!; cache.set('fol', g); return g
}

const INST_HEAD = /* glsl */`
attribute vec4 aSeed; uniform float uTime,uGrow,uWind; uniform vec3 uPointer; uniform float uPointerAmt;
float growOf(){return smoothstep(aSeed.x,aSeed.x+.45,uGrow*1.45);}
vec3 sway(float h){vec3 w=instanceMatrix[3].xyz;float t=uTime*.9+w.x*.6+w.z*.4;
 vec3 o=vec3(sin(t)+.5*sin(t*2.3+w.z),0.,cos(t*.8+w.x))*.045*uWind*h*h;
 vec3 d=w+vec3(0,.8,0)-uPointer;float f=uPointerAmt*exp(-dot(d,d)*1.6);o+=vec3(normalize(d.xz+.001)*f*.22,0.).xzy*h*h;return o;}`

export interface RoseUniforms { uGrow: { value: number }; uBloom: { value: number }; uWind: { value: number }; uGlow: { value: number }; uSun: { value: THREE.Vector3 }; uDissolve?: any }
export function roseMaterial(kind: RoseKey, u: RoseUniforms, hero = false) {
  const c = config.roses[kind]
  const m = new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: kind === 'red' ? 0.5 : 0.58, side: THREE.DoubleSide, envMapIntensity: 0.55, sheen: hero ? 0.22 : 0, sheenRoughness: 0.45, sheenColor: new THREE.Color(c.rim), clearcoat: 0 })
  return patch(hero ? m : (new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.6, side: THREE.DoubleSide, envMapIntensity: 0.55 }) as any), {
    key: 'rose' + (hero ? 'H' : ''),
    uniforms: { ...u, uTime: U.uTime, uPointer: U.uPointer, uPointerAmt: U.uPointerAmt, cDeep: { value: new THREE.Color(c.deep) }, cBody: { value: new THREE.Color(c.body) }, cRim: { value: new THREE.Color(c.rim) } } as any,
    vHead: NOISE + ROSE_GLSL + INST_HEAD + `uniform float uBloom; varying vec4 vRose; varying float vHue;
      vec3 rP;vec3 rN;
      vec3 rotX(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);}`,
    vNormal: `
      float rb=mix(.3,1.,clamp(uBloom*aSeed.y*1.25-.25*min(position.z,47.)/47.,0.,1.25)); 
      { float s=position.x,r=position.y,T0=position.z; const float e=.02;
        rP=roseP(s,r,T0,rb); vec3 a=roseP(s+e,r,T0,rb)-rP, b=roseP(s,r+e,T0,rb)-rP;
        rN=normalize(cross(b,a)+1e-6); }
      float rin=clamp((position.z+6.28)/80.,0.,1.);
      vRose=vec4(position.x,position.y,rin,h11(position.z*1.7+aSeed.z*9.)); vHue=aSeed.z;
      vec3 objectNormal=rotX(rN,aSeed.w);
      #ifdef USE_TANGENT
      vec3 objectTangent=vec3(tangent.xyz);
      #endif`,
    vBegin: `float rg=growOf(); float hs=.2*smoothstep(.35,1.,rg);
      vec3 transformed=rotX(rP*hs*mix(.7,1.,rb),aSeed.w)+vec3(0.,rg,0.)+sway(1.)*rg;`,
    fHead: NOISE + `uniform vec3 cDeep,cBody,cRim,uSun; uniform float uGlow; varying vec4 vRose; varying float vHue;`,
    fColor: `
      float rr=vRose.y, ao;
      { float ed=smoothstep(.7,1.,rr);
        vec3 c=mix(cDeep,cBody,smoothstep(.12,.82,rr+(vRose.w-.5)*.12));
        float vein=vnoise(vec2(vRose.x*16.+vRose.w*30.,rr*2.5));
        c*=.9+.16*vein;
        c=mix(c,cRim,(ed*.42+.10*smoothstep(.75,1.,abs(vRose.x)))*(.7+.5*vRose.w));
        c=mix(c,mix(cDeep,cBody,.55),vRose.z*.5);
        c*=.9+.2*vHue;
        ao=mix(.10,1.,smoothstep(.2,.97,rr))*mix(1.,.66,vRose.z*(1.-rr*.5));
        diffuseColor.rgb=c*ao; }`,
    fEmissive: `{ vec3 V=normalize(vViewPosition); vec3 L=normalize((viewMatrix*vec4(uSun,0.)).xyz);
        float back=pow(clamp(dot(-V,L)*.5+.5,0.,1.),3.); float thin=smoothstep(.25,1.,rr);
        float fr=pow(max(0.,1.-abs(dot(normalize(normal),V))),3.);
        totalEmissiveRadiance+=mix(cBody,cRim,.35)*ao*(back*thin*.42+fr*.10*thin)+mix(cBody,cRim,rr*.6)*ao*uGlow; }`,
  })
}
export function greenMaterial(u: { uGrow: any; uWind: any }, color = '#3d6b35', cold = 0) {
  return patch(new THREE.MeshStandardMaterial({ color, roughness: 0.62, side: THREE.DoubleSide, envMapIntensity: 0.4 }), {
    key: 'green', uniforms: { ...u, uTime: U.uTime, uPointer: U.uPointer, uPointerAmt: U.uPointerAmt, uCold: { value: cold } },
    vHead: INST_HEAD + 'varying vec3 vG;',
    vBegin: `float rg=growOf(); vec3 transformed=position*rg+sway(clamp(position.y,0.,1.))*rg; vG=vec3(uv,position.y);`,
    fHead: 'varying vec3 vG; uniform float uCold;',
    fColor: `float mid=1.-smoothstep(.0,.07,abs(vG.x-.5)); diffuseColor.rgb*=(.55+.6*vG.z)*(1.+mid*.35); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.85,1.),uCold*smoothstep(.55,1.,vG.y)*.5);`,
  })
}
export interface RosePlacement { p: [number, number, number]; s?: number; ry?: number; tilt?: number; bloom?: number; delay?: number }
export const useRoseUniforms = (init: Partial<{ grow: number; bloom: number; wind: number; glow: number; sun: [number, number, number] }> = {}) =>
  useMemo<RoseUniforms>(() => ({ uGrow: { value: init.grow ?? 1 }, uBloom: { value: init.bloom ?? 1 }, uWind: { value: init.wind ?? 1 }, uGlow: { value: init.glow ?? 0 }, uSun: { value: new THREE.Vector3(...(init.sun ?? [0, 0.3, -1])) } }), [])

const place = (mesh: THREE.InstancedMesh, items: RosePlacement[], seeds: Float32Array, leafy = false) => {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), r = rng(77)
  items.forEach((it, i) => {
    const s = it.s ?? 1
    m.compose(new THREE.Vector3(...it.p), q.setFromEuler(e.set(0, (it.ry ?? 0) + (leafy ? r() * 6 : 0), 0)), leafy ? new THREE.Vector3(s * 1.35, s * 1.15, s * 1.35) : new THREE.Vector3(s, s, s)); mesh.setMatrixAt(i, m)
    seeds.set([it.delay ?? r() * 0.8, it.bloom ?? 1, r(), it.tilt ?? 0.75], i * 4)
  })
  mesh.instanceMatrix.needsUpdate = true
}
export function RoseField({ kind, items, u, detail = 1, foliage = true, stems = true, hero = false, green, cold = 0 }: { kind: RoseKey; items: RosePlacement[]; u: RoseUniforms; detail?: number; foliage?: boolean; stems?: boolean; hero?: boolean; green?: string; cold?: number }) {
  const head = useRef<THREE.InstancedMesh>(null!), stem = useRef<THREE.InstancedMesh>(null), fol = useRef<THREE.InstancedMesh>(null)
  const seeds = useMemo(() => new Float32Array(items.length * 4), [items])
  const [gh, gs, gf] = useMemo(() => {
    const mk = (g: THREE.BufferGeometry) => { const c = g.clone(); c.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 4)); return c }
    const a = hero ? 14 : Math.max(4, Math.round(5 * detail)), b = hero ? 14 : Math.max(4, Math.round(5 * detail))
    return [mk(roseGeometry(a, b)), mk(stemGeometry()), mk(foliageGeometry())]
  }, [items, detail])
  const mh = useMemo(() => roseMaterial(kind, u, hero), [kind, hero]), mg = useMemo(() => greenMaterial(u, green, cold), [green, cold])
  useLayoutEffect(() => {
    place(head.current, items, seeds); if (stem.current) place(stem.current, items, seeds); if (fol.current) place(fol.current, items, seeds, true)
    place(head.current, items, seeds)
    for (const g of [gh, gs, gf]) (g.getAttribute('aSeed') as any).needsUpdate = true
  }, [items, gh])
  useEffect(() => () => { gh.dispose(); gs.dispose(); gf.dispose() }, [gh]); useEffect(() => () => mh.dispose(), [mh]); useEffect(() => () => mg.dispose(), [mg])
  return <group>
    <instancedMesh ref={head} args={[gh, mh, items.length]} frustumCulled={false} />
    {stems && <instancedMesh ref={stem} args={[gs, mg, items.length]} frustumCulled={false} />}
    {foliage && <instancedMesh ref={fol} args={[gf, mg, items.length]} frustumCulled={false} />}
  </group>
}
export { petalF }
