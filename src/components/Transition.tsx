import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import gsap from 'gsap'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { petalGeometry } from './Particles'
import { U, stage, rng } from '../state/stage'
import { takePendingBeat, useStore } from '../state/store'
import { preloadScene, sceneReady } from '../scenes/registry'
import { config } from '../config/universe.config'

export const trans = { in: 0, out: 0, drop: 0 }
/** mode of the outgoing swarm: 0 petals, 1 butterflies, 2 mist/droplet, 3 a single petal, 4 stars */
const PLAN: Record<string, { a: string[]; b: string[]; veil: string; mode: number; drop?: string }> = {
  '0': { a: ['#ee7f9f', '#f8b81f', '#f5efe8', '#b50d22', '#2f62e0'], b: ['#ee7f9f', '#ffd0d4'], veil: '#f4b9b4', mode: 0 },
  '1': { a: ['#ee7f9f', '#f7a9bb'], b: ['#ffc63a', '#f39a1c'], veil: '#f3b660', mode: 1 },
  '2': { a: ['#ffd35a', '#fff0b0'], b: ['#ffffff', '#e9e6f0'], veil: '#e6e2ea', mode: 2, drop: '#ffffff' },
  '3': { a: ['#ffffff', '#ece6ee'], b: ['#b30c22', '#7d0716'], veil: '#3a0510', mode: 3, drop: '#d9203a' },
  '4': { a: ['#b30c22', '#e23148'], b: ['#cfe2ff', '#5f93ff'], veil: '#050b24', mode: 4 },
}
export function Transition() {
  const tr = useStore((s) => s.transition), { camera } = useThree(), grp = useRef<THREE.Group>(null!), mesh = useRef<THREE.InstancedMesh>(null!), drop = useRef<THREE.Mesh>(null!)
  const N = 170
  const g = useMemo(() => {
    const L = petalGeometry(9), R = petalGeometry(9); L.rotateX(-Math.PI / 2); R.rotateX(-Math.PI / 2); L.translate(0, 0, 0); R.translate(0, 0, 0)
    const side = (geo: THREE.BufferGeometry, s: number) => geo.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(geo.getAttribute('position').count).fill(s), 1))
    side(L, -1); side(R, 1); const m = mergeGeometries([L, R])!, r = rng(12), a = new Float32Array(N * 4), c = new Float32Array(N); for (let i = 0; i < N; i++) { a.set([r(), r(), r(), r()], i * 4); c[i] = Math.floor(r() * 5) }
    m.setAttribute('aP', new THREE.InstancedBufferAttribute(a, 4)); m.setAttribute('aC', new THREE.InstancedBufferAttribute(c, 1)); return m
  }, [])
  const m = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false,
    uniforms: { uTime: U.uTime, uIn: { value: 0 }, uOut: { value: 0 }, uMode: { value: 0 }, cA: { value: Array.from({ length: 5 }, () => new THREE.Color()) }, cB: { value: [new THREE.Color(), new THREE.Color()] }, uAsp: { value: 0.5 } },
    vertexShader: `attribute vec4 aP;attribute float aC,aS;uniform float uTime,uIn,uOut,uMode,uAsp;uniform vec3 cA[5];uniform vec3 cB[2];varying vec3 vC;varying float vL,vA,vR;
    mat3 rot(vec3 a){vec3 s=sin(a),c=cos(a);return mat3(c.y*c.z,c.y*s.z,-s.y,s.x*s.y*c.z-c.x*s.z,s.x*s.y*s.z+c.x*c.z,s.x*c.y,c.x*s.y*c.z+s.x*s.z,c.x*s.y*s.z-s.x*c.z,c.x*c.y);}
    void main(){float fly=(uMode==1.)?smoothstep(.0,.35,uOut+.35*step(.95,uIn)):0.;
      float star=(uMode==4.)?smoothstep(.0,.5,uOut):0.;
      vec3 p=position; float fl=fly*(.35+.9*abs(sin(uTime*11.+aP.x*40.)));
      p.x=mix(p.x,(abs(p.x)*.0+ (p.x+.38)*1.)*aS,fly); float ca=cos(fl),sa=sin(fl); if(fly>0.){p=vec3(p.x*ca,p.y+abs(p.x)*sa,p.z);} 
      mat3 R=rot(aP.xyz*6.28+uTime*vec3(1.1,.8,.9)*(1.-fly*.8)); if(fly>.5)R=rot(vec3(1.0+.3*aP.x,(aP.y-.5)*1.6,(aP.z-.5)*1.4));
      p=R*p; vec3 n=normalize(R*vec3(normal.x,normal.y,normal.z));
      float k=clamp(uIn*1.5-aP.x*.5,0.,1.); k=k*k*(3.-2.*k); float o=clamp(uOut*1.35-aP.y*.35,0.,1.);
      float ang=aP.z*6.283+(1.-k)*3.+uTime*.25+o*(1.8-aP.x)*(uMode==4.?2.6:1.); float rad=mix(5.5,.15+2.3*sqrt(aP.y),k)+o*o*6.;
      vec3 c=vec3(cos(ang)*rad*max(uAsp,.62),sin(ang)*rad*.95,-3.4-aP.w*2.6+k*.6+o*2.2);
      if(uMode==1.)c.y+=o*2.5*aP.w;
      float sz=(.6+.7*aP.w)*mix(.5,1.25,k)*mix(1.,.55,fly)*mix(1.,.05,star);
      vC=mix(cA[int(aC)],cB[int(mod(aC,2.))],smoothstep(.75,1.,uIn)*step(.001,uOut+step(.99,uIn)));
      vL=.45+.55*abs(n.z)+.25*n.y; vR=uv.y+star*2.; vA=smoothstep(0.,.12,k)*(1.-smoothstep(.55,1.,o));
      gl_Position=projectionMatrix*vec4(p*sz+c,1.);}`,
    fragmentShader: `varying vec3 vC;varying float vL,vA,vR;void main(){vec3 c=vC*(vL*.95+.12)*mix(.5,1.12,smoothstep(0.,1.,vR));gl_FragColor=vec4(c,vA);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  }), [])
  const veil = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { c: { value: stage.veilColor }, a: { value: 0 }, gl: { value: 1 } }, vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 v;uniform vec3 c;uniform float a;void main(){float r=length(v);gl_FragColor=vec4(c*(1.12-.28*r),smoothstep(0.,1.,a*(1.5)-.5*(1.-a)*max(0.,1.-r)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }), [])
  useEffect(() => { const id = new THREE.Matrix4(); for (let i = 0; i < N; i++) mesh.current.setMatrixAt(i, id) }, [])
  useEffect(() => {
    if (!tr) return
    const p = PLAN[tr.to], u = m.uniforms, slow = useStore.getState().reduced
    for (let i = 0; i < 5; i++) u.cA.value[i].set(p.a[i % p.a.length]); for (let i = 0; i < 2; i++) u.cB.value[i].set(p.b[i])
    // when she jumps between chapters, start from the colour she is leaving
    if (tr.from >= 0 && tr.from !== tr.to - 1) { const c = config.chapters[tr.from].rose; for (let i = 0; i < 5; i++) u.cA.value[i].set(c) }
    u.uMode.value = p.mode; stage.veilColor.set(p.veil); trans.in = trans.out = trans.drop = 0; preloadScene(tr.to)
    const tl = gsap.timeline()
    const usesDrop = p.drop && !slow; if (usesDrop) (drop.current.material as THREE.MeshPhysicalMaterial).color.set('#ffffff')
    tl.to(trans, { in: 1, duration: slow ? 0.5 : 2.1, ease: 'sine.in' }, 0).to(stage, { veil: 1, duration: slow ? 0.5 : 0.9, ease: 'power2.in' }, slow ? 0 : 1.25)
    if (usesDrop) tl.to(trans, { drop: 1, duration: 1.9, ease: 'power3.in' }, 0.25)
    if (usesDrop && p.mode === 3) tl.to((drop.current.material as any).color, { r: 0.42, g: 0.01, b: 0.03, duration: 0.6 }, 1.35)
    let dead = false, out: gsap.core.Timeline | null = null
    tl.call(() => {
      useStore.getState().arrive(tr.to, takePendingBeat())
      sceneReady(tr.to).then(() => {
        if (dead) return
        out = gsap.timeline({ delay: 0.25, onComplete: () => { trans.in = trans.out = 0; useStore.setState({ transition: null }) } })
        out.to(stage, { veil: 0, duration: slow ? 0.6 : 1.5, ease: 'power2.out' }, 0).to(trans, { out: 1, duration: slow ? 0.6 : 2.0, ease: 'sine.out' }, 0).set(trans, { drop: 0 }, 0)
      })
    })
    return () => { dead = true; tl.kill(); out?.kill(); stage.veil = 0; trans.in = trans.out = trans.drop = 0 }
  }, [tr?.id])
  useFrame(({ size }) => {
    const on = trans.in > 0 && !useStore.getState().reduced
    mesh.current.visible = on; m.uniforms.uIn.value = trans.in; m.uniforms.uOut.value = trans.out; m.uniforms.uAsp.value = size.width / size.height
    veil.uniforms.a.value = stage.veil; grp.current.position.copy(camera.position); grp.current.quaternion.copy(camera.quaternion)
    const d = trans.drop; drop.current.visible = d > 0 && d < 1
    drop.current.position.set(0, 2.4 * (1 - d) * (1 - d), -5 + d * 4.4); drop.current.scale.set(0.16 + d * 0.3, 0.2 + d * 0.3, 0.16 + d * 0.3)
  }, -4)
  return <>
    <mesh material={veil} renderOrder={990} frustumCulled={false}><planeGeometry args={[2, 2]} /></mesh>
    <instancedMesh ref={mesh} args={[g, m, N]} renderOrder={1000} frustumCulled={false} />
    <group ref={grp}><mesh ref={drop} renderOrder={1001} visible={false}><sphereGeometry args={[1, 32, 24]} /><meshPhysicalMaterial transparent opacity={0.42} roughness={0.03} metalness={0.1} depthTest={false} envMapIntensity={2.2} clearcoat={1} fog={false} /></mesh></group>
  </>
}
