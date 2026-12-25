import type { Material, IUniform } from 'three'
interface P { uniforms?: Record<string, IUniform>; vHead?: string; vNormal?: string; vBegin?: string; vEnd?: string; fHead?: string; fColor?: string; fRough?: string; fEmissive?: string; key: string; defines?: Record<string, any> }
/** Extends a built-in three.js material so custom geometry still gets PBR lighting, fog and shadows. */
export function patch<T extends Material>(m: T, p: P): T {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, p.uniforms)
    s.vertexShader = (p.vHead || '') + '\n' + s.vertexShader
    if (p.vNormal) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', p.vNormal)
    if (p.vBegin) s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', p.vBegin)
    if (p.vEnd) s.vertexShader = s.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n' + p.vEnd)
    s.fragmentShader = (p.fHead || '') + '\n' + s.fragmentShader
    if (p.fColor) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + p.fColor)
    if (p.fRough) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + p.fRough)
    if (p.fEmissive) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + p.fEmissive)
  }
  m.customProgramCacheKey = () => p.key
  if (p.defines) (m as any).defines = { ...(m as any).defines, ...p.defines }
  return m
}
