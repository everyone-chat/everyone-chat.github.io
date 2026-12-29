import { useId, useRef } from 'react'
import { FPS, MOMO, MomoG, useClock, type Anim } from '../momo/Momo'
import type { MomoLook } from '../momo/look'
import { iconSrc } from '../components/Icon'
import { statusOf } from '../types'
import Furn from './Furn'
import { FLOORS, KINDS, PALETTE, WALLS, WORLD, depthScale, isRug, kindInfo, uvToXY, xyToUV, type Item, type WorldData } from './catalog'

export type WPerson = {
  id: string
  look: MomoLook
  name: string
  u: number
  v: number
  me?: boolean
  online?: boolean
  admin?: boolean
  walking?: boolean
  face?: number
  /** 걷는 방향: F 앞(아래), B 뒤(위), S 옆 */
  dir?: 'F' | 'B' | 'S'
  status?: string
}

type Props = {
  data: WorldData
  people: WPerson[]
  editable?: boolean
  selected?: string | null
  onSelect?: (id: string | null) => void
  onMoveItem?: (id: string, x: number, y: number) => void
  onTapFloor?: (u: number, v: number) => void
  onTapPerson?: (id: string) => void
  className?: string
}

const CHAR_W = 215

/** 앉을 수 있는 자리 (화면 좌표) */
function seatsOf(it: Item) {
  const info = kindInfo(it.kind)
  return (info.seat ?? []).map((s) => ({ x: it.x + (it.flip ? -s.dx : s.dx), y: it.y + s.dy, item: it }))
}

export default function WorldScene({ data, people, editable, selected, onSelect, onMoveItem, onTapFloor, onTapPerson, className }: Props) {
  const now = useClock()
  const uid = useId().replace(/:/g, '')
  const svgRef = useRef<SVGSVGElement>(null)
  const drag = useRef<{ id: string; dx: number; dy: number; pointer: number; sx: number; sy: number; moved: boolean } | null>(null)

  const toSvg = (e: React.PointerEvent) => {
    const svg = svgRef.current!
    const p = svg.createSVGPoint()
    p.x = e.clientX
    p.y = e.clientY
    return p.matrixTransform(svg.getScreenCTM()!.inverse())
  }

  const seats = data.items.flatMap(seatsOf)

  const tapAt = (x: number, y: number, item?: Item) => {
    if (!onTapFloor) return
    // 소파·침대·의자를 누르면 가장 가까운 자리에 앉으러 감
    if (item && kindInfo(item.kind).seat) {
      const s = seatsOf(item).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0]
      const uv = xyToUV(s.x, s.y)
      return onTapFloor(uv.u, uv.v)
    }
    if (y < WORLD.wall + 40) return
    const uv = xyToUV(x, y)
    onTapFloor(uv.u, uv.v)
  }

  const startDrag = (it: Item) => (e: React.PointerEvent) => {
    e.stopPropagation()
    const p = toSvg(e)
    if (!editable) return tapAt(p.x, p.y, it)
    onSelect?.(it.id)
    drag.current = { id: it.id, dx: it.x - p.x, dy: it.y - p.y, pointer: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false }
    svgRef.current?.setPointerCapture(e.pointerId)
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d || d.pointer !== e.pointerId) return
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 5) return
    d.moved = true
    const p = toSvg(e)
    onMoveItem?.(d.id, p.x + d.dx, p.y + d.dy)
  }
  const endDrag = (e: React.PointerEvent) => {
    if (drag.current?.pointer === e.pointerId) drag.current = null
  }

  const wall = WALLS[data.wall] ?? WALLS[0]
  const rugs = data.items.filter((i) => isRug(i.kind))
  const wallItems = data.items.filter((i) => kindInfo(i.kind).wall)

  type Obj = { key: number; el: React.ReactNode }
  const objs: Obj[] = []
  for (const it of data.items) {
    if (isRug(it.kind) || kindInfo(it.kind).wall) continue
    objs.push({ key: it.y, el: <ItemG key={it.id} it={it} sel={selected === it.id} editable={editable} onDown={startDrag(it)} /> })
  }
  for (const pr of people) {
    const { x, y } = uvToXY(pr.u, pr.v)
    const seat = !pr.walking ? seats.find((s) => Math.hypot(s.x - x, s.y - y) < 8) : undefined
    objs.push({ key: seat ? seat.item.y + 0.5 : y, el: <PersonG key={'p' + pr.id} pr={pr} x={x} y={y} sitting={!!seat} now={now} onTap={() => onTapPerson?.(pr.id)} /> })
  }
  objs.sort((a, b) => a.key - b.key)

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${WORLD.w} ${WORLD.h}`}
      className={className}
      style={{ touchAction: 'none', userSelect: 'none', display: 'block' }}
      onPointerMove={onMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onPointerDown={(e) => {
        onSelect?.(null)
        if (!editable) {
          const p = toSvg(e)
          tapAt(p.x, p.y)
        }
      }}
    >
      <defs>
        <linearGradient id={`w${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={wall} />
          <stop offset="1" stopColor={shade(wall, -0.05)} />
        </linearGradient>
        <linearGradient id={`sky${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9FD4F5" />
          <stop offset="1" stopColor="#E3F4FF" />
        </linearGradient>
        <FloorPattern id={`fl${uid}`} type={data.floor} />
        <linearGradient id={`fs${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3A2E3F" stopOpacity=".16" />
          <stop offset=".18" stopColor="#3A2E3F" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* 벽 */}
      <rect x="0" y="0" width={WORLD.w} height={WORLD.wall + 20} fill={`url(#w${uid})`} />
      {/* 창문 + 커튼 */}
      <g>
        <rect x="290" y="60" width="220" height="150" rx="10" fill="#FFFFFF" />
        <rect x="300" y="70" width="200" height="130" rx="6" fill={`url(#sky${uid})`} />
        <path d="M300 170 Q350 140 400 160 T500 150 L500 200 L300 200 Z" fill="#9BD7A9" />
        <circle cx="460" cy="102" r="14" fill="#FFF3B0" />
        <rect x="398" y="70" width="4" height="130" fill="#FFFFFF" />
        <rect x="270" y="44" width="260" height="10" rx="5" fill="#D9A877" />
        <path d="M262 50 Q282 140 268 232 L300 232 Q308 140 300 50 Z" fill="#FFFFFF" opacity=".9" />
        <path d="M538 50 Q518 140 532 232 L500 232 Q492 140 500 50 Z" fill="#FFFFFF" opacity=".9" />
      </g>
      {wallItems.map((it) => (
        <ItemG key={it.id} it={it} sel={selected === it.id} editable={editable} onDown={startDrag(it)} />
      ))}
      {/* 걸레받이 */}
      <rect x="0" y={WORLD.wall} width={WORLD.w} height="16" fill="#FFFFFF" />
      {/* 바닥 */}
      <rect x="0" y={WORLD.wall + 16} width={WORLD.w} height={WORLD.h - WORLD.wall - 16} fill={`url(#fl${uid})`} />
      <rect x="0" y={WORLD.wall + 16} width={WORLD.w} height={WORLD.h - WORLD.wall - 16} fill={`url(#fs${uid})`} />
      {/* 창문 빛 */}
      <path d="M300 316 L500 316 L600 620 L240 620 Z" fill="#FFFFFF" opacity=".12" />

      {rugs.map((it) => (
        <ItemG key={it.id} it={it} sel={selected === it.id} editable={editable} onDown={editable ? startDrag(it) : undefined} />
      ))}
      {objs.map((o) => o.el)}
    </svg>
  )
}

function ItemG({ it, sel, editable, onDown }: { it: Item; sel: boolean; editable?: boolean; onDown?: (e: React.PointerEvent) => void }) {
  const info = kindInfo(it.kind)
  const s = info.wall ? 1 : depthScale(it.y)
  return (
    <g onPointerDown={onDown} style={{ cursor: editable ? 'grab' : undefined }}>
      {sel && <ellipse cx={it.x} cy={it.y} rx={(info.w / 2 + 14) * s} ry={18 * s} fill="none" stroke="#FF6F9C" strokeWidth="4" strokeDasharray="10 8" />}
      <g transform={`translate(${it.x.toFixed(1)} ${it.y.toFixed(1)}) scale(${(it.flip ? -s : s).toFixed(3)} ${s.toFixed(3)})`}>
        <Furn kind={it.kind} color={PALETTE[it.c] ?? PALETTE[0]} />
      </g>
    </g>
  )
}

function PersonG({ pr, x, y, sitting, now, onTap }: { pr: WPerson; x: number; y: number; sitting: boolean; now: number; onTap: () => void }) {
  const s = depthScale(y)
  const w = CHAR_W * s
  const k = w / MOMO.w
  const anim: Anim = sitting ? 'sit' : pr.walking ? (pr.dir === 'B' ? 'walkB' : pr.dir === 'S' ? 'walkS' : 'walkF') : 'idle'
  // 발끝(서 있을 때) 또는 엉덩이(앉았을 때)를 (x, y)에 맞춤
  const [ax, ay] = sitting ? MOMO.hip : MOMO.feet
  const left = x - ax * k
  const top = (sitting ? y - 6 : y) - ay * k
  const headTop = top + 24 * k
  const frame = Math.floor((now / 1000) * FPS[anim]) + pr.id.charCodeAt(0)
  const flip = anim === 'walkS' ? (pr.face ?? 1) < 0 : false
  const st = statusOf(pr.status ?? 'rest')
  const fs = 21 * s
  const tag = `${pr.admin ? '👑 ' : ''}${pr.me ? '나' : pr.name}`
  const tagW = Math.min(170, tag.length * fs * 0.92 + 30)
  return (
    <g
      onPointerDown={(e) => {
        e.stopPropagation()
        onTap()
      }}
      style={{ cursor: 'pointer', opacity: pr.online === false && !pr.me ? 0.5 : 1 }}
    >
      {!sitting && <ellipse cx={x} cy={y} rx={46 * s} ry={11 * s} fill="#3A2E3F" opacity=".14" />}
      <g transform={`translate(${left.toFixed(1)} ${top.toFixed(1)})`}>
        <MomoG look={pr.look} anim={anim} w={w} frame={frame} flip={flip} />
      </g>
      <g transform={`translate(${x.toFixed(1)} ${(headTop - fs * 0.2).toFixed(1)})`} style={{ pointerEvents: 'none' }}>
        <rect x={-tagW / 2} y={-fs * 1.5} width={tagW} height={fs * 1.55} rx={fs * 0.78} fill={pr.me ? '#FF8FB1' : '#FFFFFF'} opacity=".95" />
        <circle cx={-tagW / 2 + fs * 0.75} cy={-fs * 0.72} r={fs * 0.28} fill={pr.online || pr.me ? '#3DBE7A' : '#C9C3D6'} />
        <text x={fs * 0.35} y={-fs * 0.3} textAnchor="middle" fontSize={fs} fill={pr.me ? '#fff' : '#4A4560'} fontFamily="Pretendard Variable, Pretendard, sans-serif">
          {tag}
        </text>
        {!pr.walking && (
          <g>
            <image href={iconSrc(st.img)} x={-st.label.length * fs * 0.46 - fs * 1.4} y={-fs * 3.15} width={fs * 1.35} height={fs * 1.35} />
            <text x={fs * 0.1} y={-fs * 2.0} textAnchor="middle" fontSize={fs * 0.9} fill="#4A4560" fontFamily="Pretendard Variable, Pretendard, sans-serif">
              {st.label}
            </text>
          </g>
        )}
      </g>
    </g>
  )
}

function FloorPattern({ id, type }: { id: string; type: number }) {
  const kind = FLOORS[type] ?? FLOORS[0]
  if (kind === '체크 타일')
    return (
      <pattern id={id} patternUnits="userSpaceOnUse" width="100" height="100">
        <rect width="100" height="100" fill="#FFF6EC" />
        <rect width="50" height="50" fill="#F6E3D0" />
        <rect x="50" y="50" width="50" height="50" fill="#F6E3D0" />
      </pattern>
    )
  if (kind === '하얀 타일')
    return (
      <pattern id={id} patternUnits="userSpaceOnUse" width="80" height="80">
        <rect width="80" height="80" fill="#F8F7FA" />
        <path d="M0 0 H80 M0 0 V80" stroke="#E6E2EC" strokeWidth="3" />
      </pattern>
    )
  if (kind === '카펫')
    return (
      <pattern id={id} patternUnits="userSpaceOnUse" width="24" height="24">
        <rect width="24" height="24" fill="#EADCF2" />
        <circle cx="6" cy="6" r="1.6" fill="#DCCBE8" />
        <circle cx="18" cy="18" r="1.6" fill="#DCCBE8" />
      </pattern>
    )
  const dark = kind === '진한 원목'
  const a = dark ? '#C9935F' : '#F1CC98'
  const b = dark ? '#BC8653' : '#E9C08A'
  return (
    <pattern id={id} patternUnits="userSpaceOnUse" width="240" height="64">
      <rect width="240" height="32" fill={a} />
      <rect y="32" width="240" height="32" fill={b} />
      <path d="M0 32 H240 M0 64 H240" stroke={shade(a, -0.1)} strokeWidth="2" />
      <path d="M80 0 V32 M200 32 V64 M20 32 V64" stroke={shade(a, -0.1)} strokeWidth="2" />
    </pattern>
  )
}

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16)
  const f = (c: number) => Math.round(amt >= 0 ? c + (255 - c) * amt : c * (1 + amt))
  return `#${((1 << 24) | (f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1)}`
}

export { KINDS }
