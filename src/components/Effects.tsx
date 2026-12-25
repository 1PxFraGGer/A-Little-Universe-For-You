import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { EffectComposer, Bloom, ToneMapping, DepthOfField } from '@react-three/postprocessing'
import { Effect, ToneMappingMode, BlendFunction } from 'postprocessing'
import * as THREE from 'three'
import { TIERS } from '../hooks/quality'
import { useStore } from '../state/store'
import { stage } from '../state/stage'
export interface Grade { shadow: string; light: string; sat: number; con: number; vig: number; bloom: number; dof?: number; exp: number }
export const GRADES: Record<string, Grade> = {
  intro: { shadow: '#04030a', light: '#fff4ea', sat: 1.02, con: 1.04, vig: 0.55, bloom: 0.9, exp: 1 },
  '0': { shadow: '#1c0710', light: '#fff0e6', sat: 1.06, con: 1.08, vig: 0.36, bloom: 0.55, dof: 4, exp: 0.78 },
  '1': { shadow: '#1a0b00', light: '#fffaf0', sat: 1.12, con: 1.1, vig: 0.34, bloom: 0.5, dof: 4, exp: 0.84 },
  '2': { shadow: '#12131f', light: '#fbf6ff', sat: 1.0, con: 1.12, vig: 0.2, bloom: 0.4, dof: 5, exp: 0.72 },
  '3': { shadow: '#120106', light: '#ffece2', sat: 0.9, con: 1.08, vig: 0.55, bloom: 0.8, dof: 6, exp: 1.0 },
  '4': { shadow: '#020819', light: '#e9f2ff', sat: 1.04, con: 1.05, vig: 0.42, bloom: 0.8, dof: 4, exp: 1.0 },
}
class GradeFx extends Effect {
  constructor() {
    super('Grade', `uniform vec3 sh;uniform vec3 li;uniform float sat;uniform float con;uniform float vig;uniform float gt;
    float gh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    void mainImage(const in vec4 c,const in vec2 uv,out vec4 o){vec3 x=c.rgb;float l=dot(x,vec3(.2126,.7152,.0722));
      x=mix(vec3(l),x,sat);x=(x-.5)*con+.5;x=x*li+sh*(1.-l)*(1.-l);
      vec2 q=(uv-.5);q.y*=.85;x*=1.-vig*smoothstep(.25,.95,length(q)*1.35);
      x+=(gh(uv*vec2(1387.,1931.)+gt)-.5)*.026*(.25+.75*sqrt(clamp(l,0.,1.)))*(1.-l*.6);o=vec4(clamp(x,0.,1.),c.a);}`, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform>([['sh', new THREE.Uniform(new THREE.Color('#000'))], ['li', new THREE.Uniform(new THREE.Color('#fff'))], ['sat', new THREE.Uniform(1)], ['con', new THREE.Uniform(1)], ['vig', new THREE.Uniform(0.4)], ['gt', new THREE.Uniform(0)]]),
    })
  }
}
export function Effects() {
  const q = useStore((s) => s.quality), scene = useStore((s) => s.scene), ch = useStore((s) => s.chapter)
  const g = GRADES[scene === 'chapter' ? ch : 'intro'], tier = TIERS[q]
  const fx = useMemo(() => new GradeFx(), []), tmp = useMemo(() => new THREE.Color(), [])
  useFrame(({ gl }) => {
    gl.toneMappingExposure = g.exp; const k = 0.08, u = fx.uniforms as Map<string, THREE.Uniform>
    u.get('sh')!.value.lerp(tmp.set(g.shadow), k); u.get('li')!.value.lerp(tmp.set(g.light), k)
    for (const [n, v] of [['sat', g.sat], ['con', g.con], ['vig', g.vig]] as const) u.get(n)!.value += (v - u.get(n)!.value) * k
    u.get('gt')!.value = (Math.floor(stage.time * 18) % 64) * 3.7
  })
  if (!tier.post) return null
  return <EffectComposer multisampling={q === 'high' ? 4 : 2} enableNormalPass={false}>
    {(tier.dof && g.dof ? <DepthOfField target={[0, 0, 0]} focusDistance={undefined} worldFocusDistance={g.dof} worldFocusRange={g.dof * 1.5} bokehScale={2.2} resolutionScale={0.5} /> : null) as any}
    <Bloom mipmapBlur intensity={g.bloom} luminanceThreshold={0.78} luminanceSmoothing={0.25} radius={0.72} levels={6} />
    <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    <primitive object={fx} />
  </EffectComposer>
}
