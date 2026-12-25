import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { NOISE } from '../shaders/noise'
import { patch } from '../shaders/patch'
import { U, rng, stage, lerp } from '../state/stage'

/* Floating dust, stars, fireflies, snow: soft round GPU points in a wrapped box. */
export function Motes({ count, box, center = [0, 0, 0], color = '#fff', size = 0.03, drift = [0, 0.05, 0], opacity = 1, twinkle = 1, swirl = 0.2, additive = true, alpha }: { count: number; box: [number, number, number]; center?: [number, number, number]; color?: string; size?: number; drift?: [number, number, number]; opacity?: number; twinkle?: number; swirl?: number; additive?: boolean; alpha?: { value: number } }) {
  const g = useMemo(() => { const r = rng(count + 3), p = new Float32Array(count * 3), s = new Float32Array(count * 2); for (let i = 0; i < count; i++) { p.set([r(), r(), r()], i * 3); s.set([r(), r()], i * 2) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aR', new THREE.BufferAttribute(s, 2)); return g }, [count])
  const a = useMemo(() => alpha || { value: 1 }, [])
  const m = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uTime: U.uTime, uBox: { value: new THREE.Vector3(...box) }, uC: { value: new THREE.Vector3(...center) }, uD: { value: new THREE.Vector3(...drift) }, uSize: { value: size }, uCol: { value: new THREE.Color(color) }, uOp: { value: opacity }, uA: a, uTw: { value: twinkle }, uSw: { value: swirl }, uH: { value: 800 }, uPointer: U.uPointer, uPointerAmt: U.uPointerAmt },
    vertexShader: `uniform float uTime,uSize,uTw,uSw,uH,uPointerAmt;uniform vec3 uBox,uC,uD,uPointer;attribute vec2 aR;varying float vA;
      void main(){vec3 p=fract(position+uD*uTime*(.6+.8*aR.x)/uBox)*uBox-.5*uBox;
      p+=uSw*vec3(sin(uTime*.4+aR.x*40.),cos(uTime*.3+aR.y*40.),sin(uTime*.35+aR.y*20.));
      vec3 e=abs(p/uBox)*2.;float f=1.-smoothstep(.8,1.,max(e.x,max(e.y,e.z)));p+=uC;
      vec3 d=p-uPointer;p+=normalize(d+.001)*uPointerAmt*.35*exp(-dot(d,d)*2.);
      vec4 mv=modelViewMatrix*vec4(p,1.);vA=f*mix(1.,.35+.65*sin(uTime*(1.+2.*aR.x)+aR.y*30.),uTw)*smoothstep(.6,1.8,-mv.z);
      gl_PointSize=clamp(uSize*(.4+aR.y)*uH/max(.1,-mv.z),1.,40.);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform vec3 uCol;uniform float uOp,uA;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(clamp(1.-d,0.,1.),1.8);gl_FragColor=vec4(uCol,a*uOp*uA*max(vA,0.));if(gl_FragColor.a<.003)discard;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  }), [color, size, opacity])
  useFrame(({ size: s, viewport, camera }) => { m.uniforms.uH.value = s.height * viewport.dpr / (2 * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360)) })
  useEffect(() => () => { g.dispose(); m.dispose() }, [g, m])
  return <points geometry={g} material={m} frustumCulled={false} />
}

export function petalGeometry(n = 5) {
  const g = new THREE.PlaneGeometry(1, 1, n, n), p = g.getAttribute('position') as THREE.BufferAttribute
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2, v = p.getY(i) + 0.5
    const w = 0.62 * Math.pow(v * 0.97 + 0.03, 0.62) * Math.sqrt(1 - 0.985 * Math.pow(v, 4.2))
    const notch = -0.05 * Math.pow(v, 8) * (1 - Math.abs(u))
    p.setXYZ(i, u * w, v - 0.5 + notch - 0.12 * u * u * v, 0.28 * u * u * (1 - v * 0.4) + 0.22 * Math.pow(v, 3) - 0.1 * v)
  }
  g.computeVertexNormals(); const nn = g.getAttribute('normal'); for (let i = 0; i < nn.count; i++) if (Math.hypot(nn.getX(i), nn.getY(i), nn.getZ(i)) < 0.5) nn.setXYZ(i, 0, 0, 1)
  return g
}
/** Falling, tumbling rose petals that part around her finger. */
export function Petals({ count, box, center = [0, 0, 0], color, rim, fall = 0.25, wind = 0.12, size = 0.09, alpha, rise = false, glow = 0.12 }: { count: number; box: [number, number, number]; center?: [number, number, number]; color: string; rim: string; fall?: number; wind?: number; size?: number; alpha?: { value: number }; rise?: boolean; glow?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const a = useMemo(() => alpha || { value: 1 }, [])
  const g = useMemo(() => { const g = petalGeometry(5), r = rng(count * 7 + 1), d = new Float32Array(count * 4), e = new Float32Array(count * 3); for (let i = 0; i < count; i++) { d.set([r(), r(), r(), r()], i * 4); e.set([r(), r(), r()], i * 3) } g.setAttribute('aP', new THREE.InstancedBufferAttribute(d, 4)); g.setAttribute('aQ', new THREE.InstancedBufferAttribute(e, 3)); return g }, [count])
  const m = useMemo(() => patch(new THREE.MeshStandardMaterial({ color, roughness: 0.6, side: THREE.DoubleSide, envMapIntensity: 0.5 }), {
    key: 'petal', uniforms: { uTime: U.uTime, uPointer: U.uPointer, uPointerAmt: U.uPointerAmt, uBox: { value: new THREE.Vector3(...box) }, uC: { value: new THREE.Vector3(...center) }, uFall: { value: rise ? -fall : fall }, uWd: { value: wind }, uSz: { value: size }, uA: a, cRim: { value: new THREE.Color(rim) }, uGl: { value: glow } },
    vHead: `attribute vec4 aP;attribute vec3 aQ;uniform float uTime,uFall,uWd,uSz,uA,uPointerAmt;uniform vec3 uBox,uC,uPointer;varying float vV;
      mat3 rot(vec3 a){vec3 s=sin(a),c=cos(a);return mat3(c.y*c.z,c.y*s.z,-s.y,s.x*s.y*c.z-c.x*s.z,s.x*s.y*s.z+c.x*c.z,s.x*c.y,c.x*s.y*c.z+s.x*s.z,c.x*s.y*s.z-s.x*c.z,c.x*c.y);}
      mat3 pR;`,
    vNormal: `pR=rot(aQ*6.28+uTime*vec3(.7,.35,.5)*(.4+aP.w)); vec3 objectNormal=pR*normal;`,
    vBegin: `vV=uv.y; vec3 pp=aP.xyz; pp.y-=uTime*uFall*(.6+.7*aP.w)/uBox.y; pp.x+=uTime*uWd*(.5+aQ.x)/uBox.x; pp=fract(pp);
      vec3 ed=abs(pp-.5)*2.; float fd=1.-smoothstep(.82,1.,max(ed.x,max(ed.y,ed.z)));
      vec3 ctr=(pp-.5)*uBox+uC+vec3(sin(uTime*.8+aQ.y*30.),0.,cos(uTime*.6+aQ.z*30.))*.18;
      vec3 dd=ctr-uPointer; ctr+=normalize(dd+.001)*uPointerAmt*.7*exp(-dot(dd,dd)*1.4);
      float on=step(aQ.y,uA+.001)*step(.001,uA);
      vec3 transformed=pR*position*uSz*(.6+.8*aQ.x)*fd*on+ctr;`,
    fHead: 'varying float vV;uniform vec3 cRim;uniform float uGl;',
    fColor: 'diffuseColor.rgb=mix(diffuseColor.rgb*.75,mix(diffuseColor.rgb,cRim,.6),vV);',
    fEmissive: 'totalEmissiveRadiance+=diffuseColor.rgb*uGl;',
  }), [color])
  useEffect(() => { const id = new THREE.Matrix4(); for (let i = 0; i < count; i++) ref.current.setMatrixAt(i, id); ref.current.instanceMatrix.needsUpdate = true; return () => { g.dispose(); m.dispose() } }, [g, m])
  return <instancedMesh ref={ref} args={[g, m, count]} frustumCulled={false} />
}

/* Words written in light: points fly from chaos into sampled letterforms. */
export function sampleText(lines: string[], n: number, font: string, style = '600') {
  const c = document.createElement('canvas'), W = 640, lh = 230; c.width = W; c.height = lh * lines.length + 40
  const x = c.getContext('2d', { willReadFrequently: true })!; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'
  let fs = 120; x.font = `${style} ${fs}px ${font}`; const w = Math.max(...lines.map((l) => x.measureText(l).width)); fs = Math.min(225, (fs * W * 0.94) / w); x.font = `${style} ${fs}px ${font}`
  const step = Math.min(lh, fs * 1.02)
  lines.forEach((l, i) => x.fillText(l, W / 2, c.height / 2 + (i - (lines.length - 1) / 2) * step))
  const d = x.getImageData(0, 0, W, c.height).data, pts: number[] = []
  for (let j = 0; j < c.height; j += 2) for (let i = 0; i < W; i += 2) if (d[(j * W + i) * 4 + 3] > 130) pts.push(i, j)
  const r = rng(9), out = new Float32Array(n * 3), tot = pts.length / 2
  for (let i = 0; i < n; i++) { const k = Math.floor(((i + r()) / n) * tot) * 2; out.set([(pts[k] - W / 2 + r()) / (W / 2), -(pts[k + 1] - c.height / 2 + r()) / (W / 2), (r() - 0.5) * 0.03], i * 3) }
  return out
}
export function LightText({ lines, count, form, color, position, width, size = 0.03, spread = 3, font = '"Cormorant Garamond"', alpha }: { lines: string[]; count: number; form: { value: number }; color: string; position: [number, number, number]; width: number; size?: number; spread?: number; font?: string; alpha?: { value: number } }) {
  const g = useMemo(() => { const t = sampleText(lines, count, font), r = rng(4), a = new Float32Array(count * 3); for (let i = 0; i < count * 3; i++) a[i] = r(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(t, 3)); g.setAttribute('aR', new THREE.BufferAttribute(a, 3)); return g }, [lines.join('|'), count])
  const al = useMemo(() => alpha || { value: 1 }, [])
  const m = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: U.uTime, uF: form, uCol: { value: new THREE.Color(color) }, uW: { value: width / 2 }, uSize: { value: size }, uS: { value: spread }, uH: { value: 800 }, uA: al },
    vertexShader: `uniform float uTime,uF,uW,uSize,uS,uH;attribute vec3 aR;varying float vA;void main(){
      float k=smoothstep(aR.x*.6,aR.x*.6+.4,uF);k=k*k*(3.-2.*k);
      vec3 c=(aR-.5)*uS*vec3(2.,1.6,1.6)+.3*vec3(sin(uTime*.5+aR.x*30.),cos(uTime*.4+aR.y*30.),0.);
      vec3 p=mix(c,position*uW,k)+vec3(sin(k*3.14)*.4*(aR.y-.5),sin(k*3.14)*.5*(aR.z-.3),0.);
      p+=.004*uW*vec3(sin(uTime*2.+aR.x*60.),cos(uTime*1.7+aR.y*60.),0.);
      vec4 mv=modelViewMatrix*vec4(p,1.);vA=smoothstep(0.,.15,uF)*(.55+.45*sin(uTime*(1.+3.*aR.z)+aR.y*50.))*mix(.5,1.,k);
      gl_PointSize=clamp(uSize*(.5+aR.y*aR.y*1.5)*uH/max(.1,-mv.z),1.2,40.);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform vec3 uCol;uniform float uA;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(clamp(1.-d,0.,1.),1.5);gl_FragColor=vec4(uCol*1.25,a*vA*uA);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  }), [])
  useFrame(({ size: s, viewport, camera }) => { m.uniforms.uW.value = width / 2; m.uniforms.uH.value = s.height * viewport.dpr / (2 * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360)) })
  useEffect(() => () => { g.dispose(); m.dispose() }, [g, m])
  return <points geometry={g} material={m} position={position} frustumCulled={false} />
}

/* Butterflies: painted wings, real flapping, drawn to the touch point. */
function wingTexture(a: string, b: string) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!
  const wing = () => { x.beginPath(); x.moveTo(4, 140); x.bezierCurveTo(40, 40, 140, 0, 236, 14); x.bezierCurveTo(256, 60, 216, 130, 150, 146); x.bezierCurveTo(200, 160, 206, 214, 150, 246); x.bezierCurveTo(100, 250, 40, 200, 4, 140); x.closePath() }
  const g = x.createRadialGradient(4, 140, 6, 60, 130, 230); g.addColorStop(0, b); g.addColorStop(0.45, a); g.addColorStop(1, b)
  wing(); x.fillStyle = g; x.fill(); x.save(); wing(); x.clip()
  x.strokeStyle = 'rgba(70,30,5,.55)'; x.lineWidth = 2.5; for (const [ex, ey] of [[236, 14], [246, 60], [225, 105], [180, 135], [198, 190], [165, 236], [110, 240], [140, 8]]) { x.beginPath(); x.moveTo(4, 140); x.quadraticCurveTo((ex + 4) / 2, (ey + 140) / 2 - 12, ex, ey); x.stroke() }
  wing(); x.lineWidth = 20; x.strokeStyle = 'rgba(60,24,4,.8)'; x.stroke(); x.fillStyle = 'rgba(255,245,210,.9)'; for (const [px, py] of [[222, 30], [232, 58], [216, 92], [186, 170], [184, 205], [150, 232]]) { x.beginPath(); x.arc(px, py, 4.5, 0, 7); x.fill() }
  x.restore(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
}
export function Butterflies({ count, center, spread, colors = ['#ffd257', '#e07a12'], size = 0.16, alpha }: { count: number; center: [number, number, number]; spread: [number, number, number]; colors?: [string, string]; size?: number; alpha: { value: number } }) {
  const L = useRef<THREE.InstancedMesh>(null!), R = useRef<THREE.InstancedMesh>(null!), B = useRef<THREE.InstancedMesh>(null!)
  const tex = useMemo(() => wingTexture(...colors), [])
  const [g, gb] = useMemo(() => { const g = new THREE.PlaneGeometry(1, 1.1); g.translate(0.5, 0, 0); g.rotateX(-Math.PI / 2); const b = new THREE.CapsuleGeometry(0.035, 0.5, 3, 6); b.rotateX(Math.PI / 2); return [g, b] }, [])
  const flies = useMemo(() => { const r = rng(31); return Array.from({ length: count }, (_, i) => ({ p: new THREE.Vector3(center[0] + (r() - 0.5) * spread[0], center[1] + (r() - 0.5) * spread[1], center[2] + (r() - 0.5) * spread[2]), v: new THREE.Vector3(), s: r(), f: 8 + r() * 5, k: i })) }, [count])
  const o = useMemo(() => ({ d: new THREE.Object3D(), h: new THREE.Object3D(), t: new THREE.Vector3(), m: new THREE.Matrix4() }), [])
  useFrame(() => {
    const dt = Math.min(0.05, stage.dt), T = stage.time
    flies.forEach((f, i) => {
      const a = T * (0.25 + f.s * 0.25) + i * 2.4
      o.t.set(center[0] + Math.sin(a) * spread[0] * 0.5 * (0.4 + f.s * 0.6), center[1] + Math.sin(a * 1.7 + i) * spread[1] * 0.45, center[2] + Math.cos(a * 0.8) * spread[2] * 0.5)
      const w = stage.pointerActive * (i % 4 === 3 ? 0.3 : 1)
      if (w > 0.01) { o.t.lerp(o.m.identity() && stage.pointerWorld.clone().add(new THREE.Vector3(Math.sin(T * 2 + i * 2) * 0.45, Math.cos(T * 1.6 + i) * 0.35, Math.sin(T + i * 3) * 0.35)), w) }
      f.v.addScaledVector(o.t.sub(f.p), dt * 2.6); f.v.multiplyScalar(1 - dt * 1.9); f.p.addScaledVector(f.v, dt); f.p.y += Math.sin(T * f.f * 0.5 + i) * 0.0016
      const sc = size * (0.7 + f.s * 0.5) * alpha.value, flap = 0.25 + Math.abs(Math.sin(T * f.f * (0.55 + 0.2 * Math.sin(T + i)))) * 1.1
      o.d.position.copy(f.p); o.d.rotation.set(0.45, Math.atan2(f.v.x, f.v.z + 0.0001) + Math.sin(T * 0.6 + i) * 0.4, Math.sin(T * 1.3 + i) * 0.2, 'YXZ'); o.d.scale.setScalar(Math.max(0.0001, sc)); o.d.updateMatrix()
      B.current.setMatrixAt(i, o.d.matrix)
      o.h.position.set(0, 0, 0); o.h.scale.set(1, 1, 1); o.h.rotation.set(0, 0, flap); o.h.updateMatrix(); R.current.setMatrixAt(i, o.m.multiplyMatrices(o.d.matrix, o.h.matrix))
      o.h.scale.set(-1, 1, 1); o.h.rotation.set(0, 0, -flap); o.h.updateMatrix(); L.current.setMatrixAt(i, o.m.multiplyMatrices(o.d.matrix, o.h.matrix))
    })
    for (const r of [L, R, B]) { r.current.instanceMatrix.needsUpdate = true; r.current.visible = alpha.value > 0.01 }
  })
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.7, emissive: new THREE.Color(colors[0]), emissiveMap: tex, emissiveIntensity: 0.35 }), [])
  useEffect(() => () => { tex.dispose(); mat.dispose(); g.dispose(); gb.dispose() }, [])
  return <group><instancedMesh ref={L} args={[g, mat, count]} frustumCulled={false} /><instancedMesh ref={R} args={[g, mat, count]} frustumCulled={false} /><instancedMesh ref={B} args={[gb, undefined, count]} frustumCulled={false}><meshStandardMaterial color="#2a1608" /></instancedMesh></group>
}

/** Rain streaks */
export function Rain({ count, box, center, amount, color = '#dfe6f2' }: { count: number; box: [number, number, number]; center: [number, number, number]; amount: { value: number }; color?: string }) {
  const ref = useRef<THREE.InstancedMesh>(null!)
  const g = useMemo(() => { const g = new THREE.PlaneGeometry(0.008, 0.5), r = rng(8), d = new Float32Array(count * 4); for (let i = 0; i < count * 4; i++) d[i] = r(); g.setAttribute('aP', new THREE.InstancedBufferAttribute(d, 4)); return g }, [count])
  const m = useMemo(() => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uB: { value: new THREE.Vector3(...box) }, uC: { value: new THREE.Vector3(...center) }, uA: amount, uCol: { value: new THREE.Color(color) } },
    vertexShader: `attribute vec4 aP;uniform float uTime,uA;uniform vec3 uB,uC;varying float vA;void main(){vec3 p=aP.xyz;p.y=fract(p.y-uTime*(5.5+3.*aP.w)/uB.y);vec3 w=(p-.5)*uB+uC;
      vec4 mv=viewMatrix*vec4(w,1.);mv.xy+=vec2(position.x+position.y*.05,position.y*(.5+aP.w));vA=step(aP.w,uA)*(1.-abs(uv.y-.5)*2.)*smoothstep(.3,1.5,-mv.z);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `uniform vec3 uCol;uniform float uA;varying float vA;void main(){gl_FragColor=vec4(uCol,vA*.5*uA);
      #include <colorspace_fragment>
      }`,
  }), [])
  useFrame(() => { ref.current.visible = amount.value > 0.01 })
  useEffect(() => { const id = new THREE.Matrix4(); for (let i = 0; i < count; i++) ref.current.setMatrixAt(i, id); return () => { g.dispose(); m.dispose() } }, [g])
  return <instancedMesh ref={ref} args={[g, m, count]} frustumCulled={false} />
}
export { NOISE, lerp }
