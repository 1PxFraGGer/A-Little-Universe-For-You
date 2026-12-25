import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { NOISE } from '../shaders/noise'
import { patch } from '../shaders/patch'
import { U } from '../state/stage'
type V3 = [number, number, number]
const E = new THREE.Euler(), Q = new THREE.Quaternion(), M = new THREE.Matrix4()
export const at = (g: THREE.BufferGeometry, p: V3 = [0, 0, 0], r: V3 = [0, 0, 0], s: V3 | number = 1) => g.applyMatrix4(M.compose(new THREE.Vector3(...p), Q.setFromEuler(E.set(...r)), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s)))
export const box = (w: number, h: number, d: number, p: V3, r: V3 = [0, 0, 0]) => at(new THREE.BoxGeometry(w, h, d), p, r)
export const rbox = (w: number, h: number, d: number, rad: number, p: V3, r: V3 = [0, 0, 0]) => at(new RoundedBoxGeometry(w, h, d, 2, rad), p, r)
export const cyl = (a: number, b: number, h: number, p: V3, seg = 16, r: V3 = [0, 0, 0]) => at(new THREE.CylinderGeometry(a, b, h, seg), p, r)
export const lathe = (pts: [number, number][], seg = 28, p: V3 = [0, 0, 0]) => at(new THREE.LatheGeometry(pts.map((q) => new THREE.Vector2(...q)), seg), p)
export function merge(l: THREE.BufferGeometry[]) {
  const o = l.map((g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n })
  return mergeGeometries(o)!
}
export type Parts = Record<string, THREE.BufferGeometry[]>
export const join = (list: { parts: Parts; p: V3; ry?: number }[]) => {
  const o: Parts = {}; for (const { parts, p, ry = 0 } of list) for (const k in parts) (o[k] ||= []).push(...parts[k].map((g) => at(g.clone(), p, [0, ry, 0])))
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, merge(v)])) as Record<string, THREE.BufferGeometry>
}
export function deskParts(): Parts {
  return {
    wood: [rbox(1.7, 0.05, 0.8, 0.018, [0, 0.74, 0]), rbox(0.42, 0.52, 0.7, 0.012, [0.6, 0.46, 0])],
    metal: [cyl(0.02, 0.02, 0.72, [-0.78, 0.36, 0.33], 8), cyl(0.02, 0.02, 0.72, [-0.78, 0.36, -0.33], 8), box(0.02, 0.02, 0.66, [-0.78, 0.05, 0]), cyl(0.02, 0.03, 0.16, [0, 0.85, -0.22], 10), cyl(0.12, 0.13, 0.015, [0, 0.772, -0.2], 20), box(0.1, 0.012, 0.012, [0.6, 0.62, 0.36]), box(0.1, 0.012, 0.012, [0.6, 0.42, 0.36])],
    dark: [rbox(0.86, 0.5, 0.035, 0.012, [0, 1.13, -0.22], [-0.05, 0, 0])],
    light: [rbox(0.44, 0.018, 0.14, 0.006, [-0.02, 0.775, 0.1]), rbox(0.06, 0.025, 0.1, 0.011, [0.31, 0.778, 0.1]), box(0.21, 0.012, 0.29, [-0.55, 0.772, 0.05], [0, 0.2, 0]), box(0.2, 0.012, 0.28, [-0.54, 0.785, 0.04], [0, 0.05, 0]), lathe([[0.001, 0], [0.036, 0], [0.042, 0.01], [0.044, 0.09], [0.04, 0.092], [0.037, 0.015], [0.001, 0.012]], 20, [0.52, 0.766, -0.05]), at(new THREE.TorusGeometry(0.024, 0.006, 6, 14), [0.572, 0.812, -0.05])],
    screen: [at(new THREE.PlaneGeometry(0.82, 0.455), [0, 1.13, -0.2], [-0.05, 0, 0])],
  }
}
export function chairParts(): Parts {
  const star: THREE.BufferGeometry[] = []; for (let i = 0; i < 5; i++) { const a = i * 1.2566; star.push(box(0.03, 0.025, 0.3, [Math.sin(a) * 0.15, 0.07, Math.cos(a) * 0.15], [0, a, 0]), at(new THREE.SphereGeometry(0.03, 8, 6), [Math.sin(a) * 0.29, 0.03, Math.cos(a) * 0.29])) }
  const back = new THREE.PlaneGeometry(0.46, 0.62, 10, 10), p = back.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, x * x * 0.55 - 0.08 * Math.cos(y * 3) + 0.05); p.setX(i, x * (1 - Math.max(0, y) * 0.35)) } back.computeVertexNormals()
  const b2 = back.clone(); b2.translate(0, 0, 0.045)
  return { fabric: [rbox(0.5, 0.08, 0.48, 0.036, [0, 0.47, 0]), at(back, [0, 0.86, 0.24], [0.1, Math.PI, 0]), at(b2, [0, 0.86, 0.2], [0.1, Math.PI, 0])], metal: [cyl(0.025, 0.025, 0.36, [0, 0.27, 0], 10), box(0.05, 0.4, 0.02, [0, 0.62, 0.26], [0.1, 0, 0]), ...star, box(0.03, 0.02, 0.26, [0.29, 0.66, 0.02]), box(0.03, 0.02, 0.26, [-0.29, 0.66, 0.02]), box(0.02, 0.2, 0.02, [0.29, 0.56, 0.06]), box(0.02, 0.2, 0.02, [-0.29, 0.56, 0.06])] }
}
export function diningChair(): Parts {
  const w: THREE.BufferGeometry[] = [rbox(0.44, 0.045, 0.42, 0.015, [0, 0.46, 0])]
  for (const [x, z] of [[-0.19, 0.18], [0.19, 0.18]]) w.push(cyl(0.02, 0.014, 0.46, [x, 0.23, z], 8))
  for (const x of [-0.19, 0.19]) w.push(cyl(0.018, 0.02, 0.98, [x, 0.49, -0.2 - 0.02], 8, [-0.07, 0, 0]))
  w.push(at(new THREE.TorusGeometry(0.19, 0.02, 8, 20, Math.PI), [0, 0.95, -0.245])); for (const x of [-0.08, 0, 0.08]) w.push(cyl(0.009, 0.009, 0.62, [x, 0.78, -0.235], 6, [-0.05, 0, 0]))
  return { wood: w, cushion: [rbox(0.4, 0.05, 0.38, 0.024, [0, 0.505, 0.005])] }
}
/** PBR material that can burn away into the next world. pattern adds procedural surface detail. */
export function dissolving(o: THREE.MeshStandardMaterialParameters & { pattern?: 'plank' | 'grain' | 'cloth' | 'stone' | 'tile' | 'none'; edge?: string }, u: { value: number } = { value: 0 }) {
  const { pattern = 'none', edge = '#ffb0c0', ...rest } = o
  const P = { plank: `vec2 q=vWp.xz*vec2(5.5,1.);float id=floor(q.x);float g=fbm(vec2(q.x*9.+id*7.,vWp.z*1.3+id*3.));float line=smoothstep(.0,.03,fract(q.x))*smoothstep(1.,.97,fract(q.x));diffuseColor.rgb*=(.62+.55*g)*(.82+.3*h11(id))*mix(.35,1.,line);pR=.18*(1.-g);`, grain: `float g=fbm(vWp.xz*vec2(3.,28.)+vWp.y*9.);diffuseColor.rgb*=.68+.6*g;pR=(g-.5)*.3;`, cloth: `float g=vnoise(vWp.xz*160.)*vnoise(vWp.xy*160.+3.);diffuseColor.rgb*=.86+.28*g+.06*fbm(vWp.xz*3.);`, stone: `float g=fbm(vWp.xz*2.1+vWp.y*1.7);float g2=vnoise3(vWp*9.);float bl=smoothstep(.0,.07,fract(vWp.y*2.6))*smoothstep(0.,.05,fract((vWp.x+vWp.z)*1.3+floor(vWp.y*2.6)*.5));diffuseColor.rgb*=(.6+.55*g+.28*g2)*mix(.74,1.,bl);`, tile: `vec2 q=fract(vWp.xz*1.25);float l=smoothstep(0.,.025,q.x)*smoothstep(0.,.025,q.y);float g=h21(floor(vWp.xz*1.25));diffuseColor.rgb*=(.7+.4*g+.35*fbm(vWp.xz*5.))*mix(.4,1.,l);pR=-.25*fbm(vWp.xz*1.3)+.1*(1.-l);`, none: '' }[pattern]
  return patch(new THREE.MeshStandardMaterial({ envMapIntensity: 0.6, ...rest }), {
    key: 'dis_' + pattern, uniforms: { uDis: u, uTime: U.uTime, cEdge: { value: new THREE.Color(edge) } },
    vHead: 'varying vec3 vWp;', vEnd: `{vec4 w=vec4(transformed,1.);
      #ifdef USE_INSTANCING
      w=instanceMatrix*w;
      #endif
      vWp=(modelMatrix*w).xyz;}`,
    fHead: NOISE + 'varying vec3 vWp;uniform float uDis;uniform vec3 cEdge;float pR;float dn;',
    fColor: `pR=0.;dn=0.; if(uDis>.001){dn=vnoise3(vWp*2.2)*.65+vnoise3(vWp*7.)*.35;dn=dn*.75+.25*clamp(vWp.y*.3,0.,1.)-uDis*1.15+.06;if(dn<0.)discard;} {${P}}`,
    fRough: 'roughnessFactor=clamp(roughnessFactor+pR,.05,1.);',
    fEmissive: 'if(uDis>.001)totalEmissiveRadiance+=cEdge*2.2*smoothstep(.07,0.,dn);',
  })
}
export function terrain(w: number, d: number, sx: number, sz: number, h: (x: number, z: number) => number, col: (x: number, y: number, z: number, slope: number) => THREE.Color, cx = 0, cz = 0) {
  const g = new THREE.PlaneGeometry(w, d, sx, sz); g.rotateX(-Math.PI / 2); g.translate(cx, 0, cz); const p = g.getAttribute('position') as THREE.BufferAttribute
  for (let i = 0; i < p.count; i++) p.setY(i, h(p.getX(i), p.getZ(i)))
  g.computeVertexNormals(); const n = g.getAttribute('normal'), c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = col(p.getX(i), p.getY(i), p.getZ(i), n.getY(i)); c.set([k.r, k.g, k.b], i * 3) }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g
}
const hh = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
export const vn = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (hh(i, j) * (1 - u) + hh(i + 1, j) * u) * (1 - v) + (hh(i, j + 1) * (1 - u) + hh(i + 1, j + 1) * u) * v }
export const fbmJ = (x: number, y: number, o = 5) => { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { s += a * vn(x, y); [x, y] = [x * 1.6 + y * 1.2 + 7.3, -x * 1.2 + y * 1.6 + 7.3]; a *= 0.5 } return s }
export const ridged = (x: number, y: number, o = 5) => { let a = 0.5, s = 0, p = 1; for (let i = 0; i < o; i++) { const n = 1 - Math.abs(vn(x, y) * 2 - 1); s += a * n * n * p; p = n;[x, y] = [x * 1.6 + y * 1.2 + 7.3, -x * 1.2 + y * 1.6 + 7.3]; a *= 0.5 } return s }
