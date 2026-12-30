import { useEffect, useRef, useState } from 'react'
import { iconSrc } from '../components/Icon'
import { statusOf } from '../types'
import { AV, ASSET, CHAR, FURN, ROOM, SEATS, clampFloor, fromScreen, rot, toScreen, type IsoItem, type IsoRoom } from './data'

export type IPerson = {
  id: string
  char: string
  name: string
  x: number
  z: number
  me?: boolean
  online?: boolean
  admin?: boolean
  walking?: boolean
  /** 마지막으로 움직인 방향 (3D 좌표) */
  vx?: number
  vz?: number
  status?: string
  /** 방금 한 말 (말풍선) */
  say?: string
  /** 머리 위 이모지 효과 */
  fx?: string
  /** 손잡고 있는 상대 */
  holdWith?: string
  /** 상호작용 동작 (waveF, fiveS, hugS, holdF) */
  pose?: string
  poseFlip?: boolean
}

type Props = {
  data: IsoRoom
  people: IPerson[]
  editable?: boolean
  selected?: string | null
  onSelect?: (id: string | null) => void
  onMoveItem?: (id: string, x: number, z: number) => void
  onTapFloor?: (x: number, z: number) => void
  onTapPerson?: (id: string) => void
  /** 이 사람을 따라 화면이 움직임 */
  followId?: string
  className?: string
}

const FRAMES: Record<string, number> = { idle: 6, idleB: 1, idleS: 1, walkF: 6, walkB: 6, walkS: 6, sitF: 1, sitS: 1, sitB: 1, lieF: 1, lieB: 1, lieS: 1, waveF: 4, fiveS: 2, hugS: 1, holdF: 1 }
const FPS: Record<string, number> = { idle: 3, idleB: 1, idleS: 1, walkF: 9, walkB: 9, walkS: 9, sitF: 1, sitS: 1, sitB: 1, lieF: 1, lieB: 1, lieS: 1, waveF: 6, fiveS: 2.5, hugS: 1, holdF: 1 }
const ANIMS = Object.keys(FRAMES)
/** 화면에서 앞뒤 순서 (바닥 지점의 화면 y) */
const depth = (x: number, z: number) => x * ROOM.ex[1] + z * ROOM.ez[1]
/** 휴대폰 화면에 보이는 방 너비 (전체 1100 중) */
const VIEW_W = 900
const VIEW_H = 900

export function seatsOf(it: IsoItem) {
  return (SEATS[it.kind] ?? []).map((s) => {
    const o = rot(s.x, s.z, it.r)
    return { x: it.x + o.x, z: it.z + o.z, y: s.y, lie: !!s.lie, item: it }
  })
}

function useTick() {
  const [t, setT] = useState(() => performance.now())
  useEffect(() => {
    const id = window.setInterval(() => setT(performance.now()), 85)
    return () => clearInterval(id)
  }, [])
  return t
}

const loaded = new Set<string>()
/** 동작이 바뀔 때 그림이 늦게 떠서 잔상이 남지 않게 미리 받아 둠 */
function preload(char: string) {
  if (loaded.has(char)) return
  loaded.add(char)
  for (const a of ANIMS) {
    const im = new Image()
    im.src = `${ASSET}c_${char}_${a}.webp${AV}`
  }
}

export default function IsoScene({ data, people, editable, selected, onSelect, onMoveItem, onTapFloor, onTapPerson, followId, className }: Props) {
  const svgRef = useRef<SVGSVGElement>(null)
  const drag = useRef<{ id: string; dx: number; dz: number; pointer: number; sx: number; sy: number; moved: boolean } | null>(null)
  const now = useTick()
  people.forEach((p) => preload(p.char))
  const cam = useRef<{ x: number; y: number } | null>(null)

  // 화면이 나를 따라감 (방 밖으로는 안 나감)
  const me = people.find((p) => p.id === followId)
  const target = me ? toScreen(me.x, 1.2, me.z) : { x: ROOM.w / 2, y: ROOM.h / 2 }
  const tx = Math.min(ROOM.w - VIEW_W / 2, Math.max(VIEW_W / 2, target.x))
  const ty = Math.min(ROOM.h - VIEW_H / 2 - 30, Math.max(VIEW_H / 2 - 60, target.y))
  if (!cam.current) cam.current = { x: tx, y: ty }
  cam.current = { x: cam.current.x + (tx - cam.current.x) * 0.18, y: cam.current.y + (ty - cam.current.y) * 0.18 }
  const vb = `${(cam.current.x - VIEW_W / 2).toFixed(1)} ${(cam.current.y - VIEW_H / 2).toFixed(1)} ${VIEW_W} ${VIEW_H}`

  const toSvg = (e: React.PointerEvent) => {
    const svg = svgRef.current!
    const p = svg.createSVGPoint()
    p.x = e.clientX
    p.y = e.clientY
    return p.matrixTransform(svg.getScreenCTM()!.inverse())
  }
  const seats = data.items.flatMap(seatsOf)

  const tapAt = (sx: number, sy: number, item?: IsoItem) => {
    if (!onTapFloor) return
    if (item && SEATS[item.kind]) {
      const f = fromScreen(sx, sy)
      const s = seatsOf(item).sort((a, b) => Math.hypot(a.x - f.x, a.z - f.z) - Math.hypot(b.x - f.x, b.z - f.z))[0]
      return onTapFloor(s.x, s.z)
    }
    const f = fromScreen(sx, sy)
    const c = clampFloor(f.x, f.z)
    onTapFloor(c.x, c.z)
  }

  const startDrag = (it: IsoItem) => (e: React.PointerEvent) => {
    e.stopPropagation()
    const p = toSvg(e)
    if (!editable) return tapAt(p.x, p.y, it)
    onSelect?.(it.id)
    const f = fromScreen(p.x, p.y)
    drag.current = { id: it.id, dx: it.x - f.x, dz: it.z - f.z, pointer: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false }
    svgRef.current?.setPointerCapture(e.pointerId)
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d || d.pointer !== e.pointerId) return
    if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 5) return
    d.moved = true
    const p = toSvg(e)
    const f = fromScreen(p.x, p.y)
    onMoveItem?.(d.id, f.x + d.dx, f.z + d.dz)
  }
  const endDrag = (e: React.PointerEvent) => {
    if (drag.current?.pointer === e.pointerId) drag.current = null
  }

  // 앞뒤 순서: x+z가 클수록 화면 앞 (작은 물건은 받침 가구 바로 뒤에 그려지도록 높이 보정)
  type Obj = { key: number; el: React.ReactNode }
  const objs: Obj[] = []
  const rugs: React.ReactNode[] = []
  for (const it of data.items) {
    const el = <ItemG key={it.id} it={it} sel={selected === it.id} editable={editable} onDown={startDrag(it)} />
    if (it.kind === 'Rug') rugs.push(el)
    else objs.push({ key: depth(it.x, it.z) + it.y * 8, el })
  }
  for (const pr of people) {
    const seat = !pr.walking ? seats.find((s) => Math.hypot(s.x - pr.x, s.z - pr.z) < 0.12) : undefined
    objs.push({
      key: seat ? depth(seat.item.x, seat.item.z) + (seat.item.r === 2 && !seat.lie ? -1 : 30) : depth(pr.x, pr.z + 0.45),
      el: <PersonG key={'p' + pr.id} pr={pr} seat={seat} now={now} onTap={() => onTapPerson?.(pr.id)} />,
    })
  }
  objs.sort((a, b) => a.key - b.key)

  return (
    <svg
      ref={svgRef}
      viewBox={vb}
      className={className}
      style={{ touchAction: 'none', userSelect: 'none', display: 'block', background: 'linear-gradient(#F4EEF4,#EDE6F0)' }}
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
      <image href={`${ASSET}room.webp${AV}`} x={0} y={0} width={ROOM.w} height={ROOM.h} />
      {rugs}
      {objs.map((o) => o.el)}
      {people
        .filter((p) => p.holdWith && p.id < p.holdWith)
        .map((p) => {
          const q = people.find((x) => x.id === p.holdWith)
          if (!q) return null
          const a = toScreen(p.x, 1.0, p.z)
          const b = toScreen(q.x, 1.0, q.z)
          return (
            <text key={'h' + p.id} x={(a.x + b.x) / 2} y={(a.y + b.y) / 2} textAnchor="middle" fontSize={44} style={{ pointerEvents: 'none' }}>
              💞
            </text>
          )
        })}
    </svg>
  )
}

function ItemG({ it, sel, editable, onDown }: { it: IsoItem; sel: boolean; editable?: boolean; onDown?: (e: React.PointerEvent) => void }) {
  const m = FURN[it.kind]
  if (!m) return null
  const p = toScreen(it.x, it.y, it.z)
  const a = m.anchor[it.r] ?? m.anchor[0]
  return (
    <g onPointerDown={onDown} style={{ cursor: editable ? 'grab' : undefined }}>
      {it.y < 0.1 && it.kind !== 'Rug' && <ellipse cx={p.x} cy={p.y - 4} rx={m.size * 0.27} ry={m.size * 0.12} fill="#5A3E46" opacity=".05" />}
      <image href={`${ASSET}f_${it.kind}_${it.r}.webp${AV}`} x={p.x - a[0]} y={p.y - a[1]} width={m.size} height={m.size} />
      {sel && <ellipse cx={p.x} cy={p.y} rx={m.size * 0.36} ry={m.size * 0.2} fill="none" stroke="#FF6F9C" strokeWidth="3" strokeDasharray="9 7" />}
    </g>
  )
}

function PersonG({ pr, seat, now, onTap }: { pr: IPerson; seat?: { x: number; z: number; y: number; lie: boolean; item: IsoItem }; now: number; onTap: () => void }) {
  const meta = CHAR[pr.char] ?? CHAR.F12
  // 움직이는 방향 → 화면에서 왼쪽/오른쪽, 위/아래
  const sdx = (pr.vx ?? 0) * ROOM.ex[0] + (pr.vz ?? 0) * ROOM.ez[0]
  const sdy = (pr.vx ?? 0) * ROOM.ex[1] + (pr.vz ?? 0) * ROOM.ez[1]
  const side = Math.abs(sdx) > Math.abs(sdy) * 1.2
  const up = !side && sdy < -0.001
  let anim = 'idle'
  let flip = false
  if (seat) {
    const r = seat.item.r
    const p = seat.lie && meta.lie ? 'lie' : 'sit'
    anim = r === 0 ? p + 'F' : r === 2 ? p + 'B' : p + 'S'
    flip = r === 3
  } else if (pr.pose && !pr.walking && FRAMES[pr.pose]) {
    anim = pr.pose
    flip = !!pr.poseFlip
  } else if (pr.walking) {
    anim = side ? 'walkS' : up ? 'walkB' : 'walkF'
    flip = side && sdx < 0
  } else if (pr.vx != null && (pr.vx !== 0 || pr.vz !== 0)) {
    anim = side ? 'idleS' : up ? 'idleB' : 'idle'
    flip = side && sdx < 0
  }
  const n = FRAMES[anim]
  const k = (Math.floor((now / 1000) * FPS[anim]) + pr.id.charCodeAt(0)) % n
  const base = seat ? toScreen(seat.x, seat.y, seat.z) : toScreen(pr.x, 0, pr.z)
  const lying = !!seat?.lie && !!meta.lie
  const [ax, ay] = lying ? meta.lie!.c : seat ? meta.hip : meta.feet
  const fw = lying ? meta.lie!.w : meta.w
  const fh = lying ? meta.lie!.h : meta.h
  const left = base.x - ax
  const top = base.y - ay
  const st = statusOf(pr.status ?? 'rest')
  const fs = 26
  const tag = `${pr.admin ? '👑 ' : ''}${pr.me ? '나' : pr.name}`
  const tagW = Math.min(260, tag.length * fs * 0.92 + 40)
  const headY = lying ? top + (anim === 'lieF' ? 40 : 120) : top + 30
  return (
    <g
      onPointerDown={(e) => {
        e.stopPropagation()
        onTap()
      }}
      style={{ cursor: 'pointer', opacity: pr.online === false && !pr.me ? 0.5 : 1 }}
    >
      {!seat && <ellipse cx={base.x} cy={base.y} rx={30} ry={11} fill="#3A2E3F" opacity=".13" />}
      <clipPath id={`cp${pr.id}`}>
        <rect x={left} y={top} width={fw} height={fh} />
      </clipPath>
      <g transform={flip ? `translate(${(2 * base.x).toFixed(1)} 0) scale(-1 1)` : undefined} clipPath={`url(#cp${pr.id})`}>
        <image href={`${ASSET}c_${pr.char}_${anim}.webp${AV}`} x={left - k * fw} y={top} width={fw * n} height={fh} />
      </g>
      <g transform={`translate(${base.x.toFixed(1)} ${headY.toFixed(1)})`} style={{ pointerEvents: 'none' }}>
        <rect x={-tagW / 2} y={-fs * 1.5} width={tagW} height={fs * 1.55} rx={fs * 0.78} fill={pr.me ? '#FF8FB1' : '#FFFFFF'} opacity=".95" />
        <circle cx={-tagW / 2 + fs * 0.75} cy={-fs * 0.72} r={fs * 0.28} fill={pr.online || pr.me ? '#3DBE7A' : '#C9C3D6'} />
        <text x={fs * 0.35} y={-fs * 0.3} textAnchor="middle" fontSize={fs} fontWeight={700} fill={pr.me ? '#fff' : '#4A4560'} fontFamily="Pretendard Variable, Pretendard, sans-serif">
          {tag}
        </text>
        {pr.fx && (
          <text x={0} y={-fs * (pr.say ? 6.2 : pr.walking ? 2.4 : 4.1)} textAnchor="middle" fontSize={fs * 2.3} className="fx-pop">
            {pr.fx}
          </text>
        )}
        {pr.say && <SayBubble text={pr.say} fs={fs} y={pr.walking ? -fs * 1.9 : -fs * 3.75} />}
        {!pr.walking && !pr.say && (
          <g>
            <rect x={-(st.label.length * fs * 0.9 + fs * 2.2) / 2} y={-fs * 3.35} width={st.label.length * fs * 0.9 + fs * 2.2} height={fs * 1.55} rx={fs * 0.78} fill="#FFFFFF" opacity=".92" />
            <image href={iconSrc(st.img)} x={-(st.label.length * fs * 0.9 + fs * 2.2) / 2 + fs * 0.3} y={-fs * 3.25} width={fs * 1.35} height={fs * 1.35} />
            <text x={fs * 0.7} y={-fs * 2.15} textAnchor="middle" fontSize={fs * 0.9} fontWeight={600} fill="#4A4560" fontFamily="Pretendard Variable, Pretendard, sans-serif">
              {st.label}
            </text>
          </g>
        )}
      </g>
    </g>
  )
}

/** 캐릭터 머리 위 말풍선 */
function SayBubble({ text, fs, y }: { text: string; fs: number; y: number }) {
  const per = 12
  const t = text.length > per * 2 ? text.slice(0, per * 2 - 1) + '…' : text
  const lines = t.length > per ? [t.slice(0, per), t.slice(per)] : [t]
  const f = fs * 1.15
  const w = Math.max(...lines.map((l) => l.length)) * f * 0.95 + f * 1.6
  const h = lines.length * f * 1.3 + f * 0.8
  return (
    <g transform={`translate(0 ${y.toFixed(1)})`}>
      <rect x={-w / 2} y={-h} width={w} height={h} rx={f * 0.8} fill="#FFFFFF" stroke="#F3C6D6" strokeWidth="2" />
      <path d={`M ${-f * 0.45} -1 L 0 ${f * 0.55} L ${f * 0.45} -1 Z`} fill="#FFFFFF" />
      {lines.map((l, i) => (
        <text key={i} x={0} y={-h + f * 0.4 + f * 1.3 * (i + 0.78)} textAnchor="middle" fontSize={f} fontWeight={600} fill="#3D3852" fontFamily="Pretendard Variable, Pretendard, sans-serif">
          {l}
        </text>
      ))}
    </g>
  )
}
