export type Quality = 'low' | 'medium' | 'high'
export interface Tier { count: number; dpr: number; post: boolean; dof: boolean; shadows: boolean; seg: number }
export const TIERS: Record<Quality, Tier> = {
  low: { count: 0.4, dpr: 1.1, post: false, dof: false, shadows: false, seg: 0.7 },
  medium: { count: 0.7, dpr: 1.5, post: true, dof: false, shadows: true, seg: 1 },
  high: { count: 1, dpr: 2, post: true, dof: true, shadows: true, seg: 1.25 },
}
export function detectQuality(): Quality {
  if (typeof navigator === 'undefined') return 'medium'
  const mem = (navigator as any).deviceMemory || 4, cores = navigator.hardwareConcurrency || 4
  const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)
  let gpu = ''
  try {
    const gl = document.createElement('canvas').getContext('webgl2')!
    const e = gl.getExtension('WEBGL_debug_renderer_info')
    gpu = String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  } catch { return 'low' }
  if (/SwiftShader|llvmpipe|Software|Mali-4|Mali-T|Adreno \(TM\) [345]\d\d|PowerVR Rogue/i.test(gpu) || mem <= 3 || cores <= 4 && mobile && !/Apple/i.test(gpu)) return 'low'
  if (mobile) return 'medium'
  return /NVIDIA|Radeon|Apple M/i.test(gpu) ? 'high' : 'medium'
}
