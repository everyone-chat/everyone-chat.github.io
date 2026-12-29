import { useEffect, useId, useState } from 'react'
import MAN from './manifest.json'
import { HAIR_COLORS, SKIRT_COLORS, TOP_COLORS, type MomoLook } from './look'

// =========================================================
// 모모 캐릭터 그림: 레이어 4장(기본·머리·후디·치마)을 겹치고 머리·후디·치마에 색을 곱함
// 렌더 프레임 240 x 320, 발끝 = MAN.feet, 앉았을 때 엉덩이 = MAN.hip
// =========================================================

export type Anim = 'idle' | 'walkF' | 'walkB' | 'walkS' | 'sit'
export const MOMO = { w: MAN.w, h: MAN.h, feet: MAN.feet as number[], hip: MAN.hip as number[] }
const FRAMES = MAN.frames as Record<Anim, number>
const BASE = import.meta.env.BASE_URL + 'momo/'
const LAYERS = ['base', 'skirt', 'top', 'hair'] as const
const HEAD_BOX = '52 18 136 132'
/** 초당 프레임 */
const FPS: Record<Anim, number> = { idle: 4, walkF: 12, walkB: 12, walkS: 12, sit: 1 }

// 모든 캐릭터가 같은 시계로 움직임 (타이머 하나)
let listeners = new Set<(t: number) => void>()
let timer = 0
function subscribe(fn: (t: number) => void) {
  listeners.add(fn)
  if (!timer) timer = window.setInterval(() => listeners.forEach((f) => f(performance.now())), 83)
  return () => {
    listeners.delete(fn)
    if (!listeners.size) {
      clearInterval(timer)
      timer = 0
    }
  }
}
export function useClock(on = true) {
  const [t, setT] = useState(() => performance.now())
  useEffect(() => (on ? subscribe(setT) : undefined), [on])
  return t
}

/** SVG 안에 넣는 캐릭터 (x, y = 그림 왼쪽 위, w = 너비) */
export function MomoG({ look, anim, w, frame, flip }: { look: MomoLook; anim: Anim; w: number; frame: number; flip?: boolean }) {
  const id = useId().replace(/:/g, '')
  const n = FRAMES[anim] ?? 1
  const k = ((frame % n) + n) % n
  const h = (w * MOMO.h) / MOMO.w
  const tint = { hair: HAIR_COLORS[look.hair].c, top: TOP_COLORS[look.top].c, skirt: SKIRT_COLORS[look.skirt].c }
  return (
    <g transform={flip ? `translate(${w} 0) scale(-1 1)` : undefined}>
      <defs>
        {(['hair', 'top', 'skirt'] as const).map((L) => (
          <filter key={L} id={`${L}${id}`} colorInterpolationFilters="linearRGB" x="0" y="0" width="1" height="1">
            <feFlood floodColor={tint[L]} result="c" />
            <feComposite in="c" in2="SourceGraphic" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" />
          </filter>
        ))}
      </defs>
      <svg width={w} height={h} viewBox={`${k * MOMO.w} 0 ${MOMO.w} ${MOMO.h}`} overflow="hidden">
        {LAYERS.map((L) => (
          <image key={L} href={`${BASE}${anim}_${L}.webp`} width={MOMO.w * n} height={MOMO.h} filter={L === 'base' ? undefined : `url(#${L}${id})`} />
        ))}
      </svg>
    </g>
  )
}

/** 일반 화면용 (프로필·목록). headOnly면 얼굴 부분만 */
export default function Momo({ look, size = 72, headOnly, anim = 'idle', animate = false }: { look: MomoLook; size?: number; headOnly?: boolean; anim?: Anim; animate?: boolean }) {
  const t = useClock(animate)
  const frame = animate ? Math.floor((t / 1000) * FPS[anim]) : 0
  const height = headOnly ? size : (size * MOMO.h) / MOMO.w
  return (
    <svg width={size} height={height} viewBox={headOnly ? HEAD_BOX : `0 0 ${MOMO.w} ${MOMO.h}`} aria-hidden style={{ display: 'block' }}>
      <MomoG look={look} anim={anim} w={MOMO.w} frame={frame} />
    </svg>
  )
}

export { FPS }
