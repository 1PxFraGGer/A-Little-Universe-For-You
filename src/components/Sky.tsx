import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { NOISE } from '../shaders/noise'
import { U } from '../state/stage'
export interface SkyU { top: { value: THREE.Color }; mid: { value: THREE.Color }; low: { value: THREE.Color }; sunCol: { value: THREE.Color }; sunDir: { value: THREE.Vector3 }; sunSize: { value: number }; cloud: { value: number }; cloudCol: { value: THREE.Color }; stars: { value: number }; aurora: { value: number }; glow: { value: number } }
export const useSky = (o: { top: string; mid: string; low: string; sun: string; dir: [number, number, number]; size?: number; cloud?: number; cloudCol?: string; stars?: number; aurora?: number; glow?: number }) => useMemo<SkyU>(() => ({
  top: { value: new THREE.Color(o.top) }, mid: { value: new THREE.Color(o.mid) }, low: { value: new THREE.Color(o.low) }, sunCol: { value: new THREE.Color(o.sun) }, sunDir: { value: new THREE.Vector3(...o.dir).normalize() }, sunSize: { value: o.size ?? 0 }, cloud: { value: o.cloud ?? 0 }, cloudCol: { value: new THREE.Color(o.cloudCol ?? '#fff') }, stars: { value: o.stars ?? 0 }, aurora: { value: o.aurora ?? 0 }, glow: { value: o.glow ?? 1 },
}), [])
export function Sky({ u, mirror = false, haze: hazeAmount = 0.9 }: { u: SkyU; mirror?: boolean; haze?: number }) {
  const ref = useRef<THREE.Mesh>(null!)
  const m = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { ...u, uTime: U.uTime, haze: { value: new THREE.Color() }, hz: { value: 0 } } as any,
    defines: { ...(u.cloud.value > 0 ? { CLOUD: 1 } : {}), ...(u.stars.value > 0 ? { STARS: 1 } : {}), ...(u.aurora.value > 0 ? { AURORA: 1 } : {}), ...(mirror ? { MIRROR: 1 } : {}) },
    vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: NOISE + `varying vec3 vD;uniform float uTime,sunSize,cloud,stars,aurora,glow;uniform vec3 top,mid,low,sunCol,sunDir,cloudCol,haze;uniform float hz;
    void main(){vec3 d=normalize(vD);
      #ifdef MIRROR
      d.y=abs(d.y);
      #endif
      float h=d.y;vec3 c=mix(low,mid,smoothstep(-.02,.22,h));c=mix(c,top,smoothstep(.1,.62,h));
      float s=max(dot(d,sunDir),0.);
      c+=sunCol*glow*(pow(s,6.)*.22+pow(s,40.)*.35+pow(s,300.)*.5);
      if(sunSize>0.){float e=1.-sunSize;c=mix(c,sunCol*3.2,smoothstep(e,e+sunSize*.25,s));}
      #ifdef STARS
      {vec3 g=d*150.;vec3 id=floor(g);vec3 f=fract(g)-.5;float r=h31(id);float st=step(.988,r)*smoothstep(.35,.0,length(f+(vec3(h31(id+1.),h31(id+2.),h31(id+3.))-.5)*.4));
       st*=.5+.5*sin(uTime*(1.+r*400.-395.)+r*900.);
       float band=vnoise3(d*3.)*.6+.4;c+=stars*st*vec3(.85,.92,1.)*2.4*smoothstep(-.02,.2,h)*band;
       float mw=fbm(d.xy*3.+d.z*2.);float bd=exp(-pow(dot(d,normalize(vec3(.55,.55,.35))),2.)*9.);c+=stars*bd*mw*mw*vec3(.10,.13,.24);}
      #endif
      #ifdef AURORA
      {vec2 p=d.xz/max(.12,h+.12);float t=uTime*.05;float w=fbm(p*.55+vec2(t,0.));float rib=0.;
       for(int i=0;i<3;i++){float fi=float(i);float y=p.y*.55+.9+fi*.75+sin(p.x*.9+t*3.+fi*2.)*.35+w*1.1;rib+=exp(-y*y*14.)*(.55+.45*vnoise(vec2(p.x*7.+fi*9.,t*6.)))*(1.-fi*.22);}
       vec3 ac=mix(vec3(.10,.55,.75),vec3(.25,.25,.95),smoothstep(.1,.7,h));c+=aurora*rib*ac*.55*smoothstep(.03,.25,h)*smoothstep(1.,.45,h);}
      #endif
      #ifdef CLOUD
      {vec2 p=d.xz/(h+.22);float n=fbm(p*1.3+uTime*.008);n=smoothstep(.42,.95,n+.25*fbm(p*3.7-uTime*.012));float a=n*cloud*smoothstep(.0,.14,h)*smoothstep(1.,.5,h);
       vec3 cc=mix(cloudCol*.72,cloudCol+sunCol*.7*pow(s,3.),.35+.65*pow(s,1.5));c=mix(c,cc,a);}
      #endif
      c=mix(c,haze,hz*(1.-smoothstep(-.005,.13,d.y)));
      c+=(h21(gl_FragCoord.xy)-.5)/200.;
      gl_FragColor=vec4(max(c,0.),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }), [])
  useFrame(({ camera, scene }) => { ref.current.position.copy(camera.position); const f = scene.fog as THREE.FogExp2 | null; m.uniforms.hz.value = f ? hazeAmount : 0; if (f) m.uniforms.haze.value.copy(f.color) })
  useEffect(() => () => m.dispose(), [])
  return <mesh ref={ref} material={m} renderOrder={-100} frustumCulled={false}><sphereGeometry args={[10, 32, 24]} /></mesh>
}

/** Soft drifting fog bank / light shaft / glow sprite */
let softTex: THREE.Texture | null = null
export function glowTexture() { if (softTex) return softTex; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!; const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.42)'); g.addColorStop(0.55, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); softTex = new THREE.CanvasTexture(c); return softTex }
export function Glow({ position, size, color, opacity = 1 }: { position?: [number, number, number]; size: number; color: string; opacity?: number }) {
  return <sprite position={position} scale={size}><spriteMaterial map={glowTexture()} color={color} transparent opacity={opacity} depthWrite={false} blending={THREE.AdditiveBlending} fog={false} /></sprite>
}
export function Mist({ position, size, color, opacity = 0.5, speed = 0.02, scale = 2, rotation, alpha }: { position: [number, number, number]; size: [number, number]; color: string; opacity?: number; speed?: number; scale?: number; rotation?: [number, number, number]; alpha?: { value: number } }) {
  const a = useMemo(() => alpha || { value: 1 }, [])
  const m = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uC: { value: new THREE.Color(color) }, uO: { value: opacity }, uS: { value: speed }, uK: { value: scale }, uA: a, uAs: { value: size[0] / size[1] } }, vertexShader: 'varying vec2 vU;varying float vZ;void main(){vU=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vZ=-mv.z;gl_Position=projectionMatrix*mv;}', fragmentShader: NOISE + `varying vec2 vU;varying float vZ;uniform vec3 uC;uniform float uTime,uO,uS,uK,uA,uAs;void main(){vec2 p=vU*vec2(uAs,1.)*uK;float n=fbm(p+vec2(uTime*uS,0.))*.7+.3*fbm(p*2.3-vec2(uTime*uS*1.6,3.));float e=smoothstep(0.,.35,vU.y)*smoothstep(1.,.45,vU.y)*smoothstep(0.,.2,vU.x)*smoothstep(1.,.8,vU.x);gl_FragColor=vec4(uC,smoothstep(.2,.75,n)*e*uO*uA*smoothstep(.5,4.,vZ));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }), [])
  useEffect(() => () => m.dispose(), [])
  return <mesh position={position} rotation={rotation} material={m}><planeGeometry args={size} /></mesh>
}
/** Volumetric-looking beam: additive cards whose light breaks up with noise */
export function Shaft({ position, rotation, size, color, opacity = 0.35, alpha }: { position: [number, number, number]; rotation: [number, number, number]; size: [number, number]; color: string; opacity?: number; alpha?: { value: number } }) {
  const a = useMemo(() => alpha || { value: 1 }, [])
  const m = useMemo(() => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uC: { value: new THREE.Color(color) }, uO: { value: opacity }, uA: a }, vertexShader: 'varying vec2 vU;varying float vZ;void main(){vU=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vZ=-mv.z;gl_Position=projectionMatrix*mv;}', fragmentShader: NOISE + `varying vec2 vU;varying float vZ;uniform vec3 uC;uniform float uTime,uO,uA;void main(){float n=.55+.45*vnoise(vec2(vU.x*9.+uTime*.05,vU.y*1.2-uTime*.06));float e=smoothstep(0.,.3,vU.x)*smoothstep(1.,.7,vU.x)*pow(max(vU.y,0.),1.2)*smoothstep(1.,.9,vU.y);gl_FragColor=vec4(uC,n*e*uO*uA*smoothstep(.4,2.5,vZ));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }), [])
  useEffect(() => () => m.dispose(), [])
  return <mesh position={position} rotation={rotation} material={m}><planeGeometry args={size} /></mesh>
}
