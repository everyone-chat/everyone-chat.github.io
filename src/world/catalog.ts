// =========================================================
// 새 방 (위에서 내려다보는 넓은 방). 월드 크기 800 x 1000
// 뒷벽 y 0~300, 바닥 y 300~1000
// 사람 위치는 바닥 기준 u(0~1, 왼→오), v(0~1, 뒤→앞)
// =========================================================

export const WORLD = { w: 800, h: 1000, wall: 300 }
export const FLOOR = { x0: 70, x1: 730, y0: 360, y1: 960 }
export const uvToXY = (u: number, v: number) => ({ x: FLOOR.x0 + u * (FLOOR.x1 - FLOOR.x0), y: FLOOR.y0 + v * (FLOOR.y1 - FLOOR.y0) })
export const xyToUV = (x: number, y: number) => ({
  u: Math.min(1, Math.max(0, (x - FLOOR.x0) / (FLOOR.x1 - FLOOR.x0))),
  v: Math.min(1, Math.max(0, (y - FLOOR.y0) / (FLOOR.y1 - FLOOR.y0))),
})
/** 앞으로 올수록 조금 크게 */
export const depthScale = (y: number) => 0.86 + ((y - WORLD.wall) / (WORLD.h - WORLD.wall)) * 0.24

export type Kind = 'bed' | 'sofa' | 'table' | 'chair' | 'desk' | 'shelf' | 'tv' | 'cabinet' | 'plant' | 'lamp' | 'rug' | 'rugCheck' | 'clock' | 'frame' | 'wallShelf'
export type Item = { id: string; kind: Kind; x: number; y: number; c: number; flip?: boolean }
export type WorldData = { v: 2; wall: number; floor: number; items: Item[]; pos: Record<string, { u: number; v: number }> }

export const PALETTE = ['#F6C1CC', '#BFDDF5', '#FFE3A3', '#C5E8CF', '#D8CCF4', '#FFFFFF', '#E2B48A', '#8E6E5E', '#6A6F86']
export const WALLS = ['#FBE3DA', '#FFF3E2', '#E5F1FA', '#EAF5E8', '#EFE8FA', '#FFFFFF', '#F7E2EA']
export const FLOORS = ['원목', '진한 원목', '체크 타일', '하얀 타일', '카펫'] as const

/** 고를 수 있는 가구 (이름, 너비, 벽에 거는 것인지, 앉을 수 있는지) */
export const KINDS: { kind: Kind; name: string; icon: string; w: number; wall?: boolean; seat?: { dx: number; dy: number }[] }[] = [
  { kind: 'sofa', name: '소파', icon: '🛋️', w: 230, seat: [{ dx: -50, dy: -34 }, { dx: 50, dy: -34 }] },
  { kind: 'bed', name: '침대', icon: '🛏️', w: 230, seat: [{ dx: -45, dy: -40 }, { dx: 45, dy: -40 }] },
  { kind: 'chair', name: '의자', icon: '🪑', w: 80, seat: [{ dx: 0, dy: -26 }] },
  { kind: 'table', name: '테이블', icon: '🍵', w: 150 },
  { kind: 'desk', name: '책상', icon: '🖥️', w: 170 },
  { kind: 'shelf', name: '책장', icon: '📚', w: 130 },
  { kind: 'cabinet', name: '서랍장', icon: '🗄️', w: 120 },
  { kind: 'tv', name: 'TV', icon: '📺', w: 170 },
  { kind: 'plant', name: '화분', icon: '🪴', w: 80 },
  { kind: 'lamp', name: '스탠드', icon: '💡', w: 60 },
  { kind: 'rug', name: '동그란 러그', icon: '⭕', w: 300 },
  { kind: 'rugCheck', name: '체크 러그', icon: '🟫', w: 300 },
  { kind: 'clock', name: '벽시계', icon: '🕰️', w: 70, wall: true },
  { kind: 'frame', name: '액자', icon: '🖼️', w: 110, wall: true },
  { kind: 'wallShelf', name: '벽 선반', icon: '🧸', w: 150, wall: true },
]
export const kindInfo = (k: Kind) => KINDS.find((x) => x.kind === k)!
export const isRug = (k: Kind) => k === 'rug' || k === 'rugCheck'

const uid = () => Math.random().toString(36).slice(2, 9)

export const DEFAULT_WORLD: WorldData = {
  v: 2,
  wall: 0,
  floor: 0,
  items: [
    { id: 'r1', kind: 'rugCheck', x: 400, y: 700, c: 5 },
    { id: 's1', kind: 'sofa', x: 400, y: 560, c: 1 },
    { id: 't1', kind: 'table', x: 400, y: 720, c: 6 },
    { id: 'b1', kind: 'bed', x: 170, y: 470, c: 0 },
    { id: 'p1', kind: 'plant', x: 690, y: 420, c: 3 },
    { id: 'l1', kind: 'lamp', x: 560, y: 520, c: 2 },
    { id: 'sh1', kind: 'shelf', x: 640, y: 860, c: 6 },
    { id: 'c1', kind: 'clock', x: 640, y: 150, c: 0 },
    { id: 'f1', kind: 'frame', x: 160, y: 150, c: 2 },
  ],
  pos: {},
}

export function newItem(kind: Kind): Item {
  const info = kindInfo(kind)
  return { id: uid(), kind, x: 400, y: info.wall ? 170 : 640, c: Math.floor(Math.random() * PALETTE.length) }
}

const num = (n: unknown, lo: number, hi: number, d: number) => (typeof n === 'number' && isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d)

export function sanitizeWorld(raw: unknown): WorldData {
  const r = raw as Partial<WorldData> | null
  if (!r || r.v !== 2) return structuredClone(DEFAULT_WORLD)
  const items = (Array.isArray(r.items) ? r.items : [])
    .filter((i): i is Item => !!i && KINDS.some((k) => k.kind === (i as Item).kind))
    .slice(0, 60)
    .map((i) => {
      const wall = kindInfo(i.kind).wall
      return {
        id: String(i.id).slice(0, 12),
        kind: i.kind,
        x: num(i.x, 20, 780, 400),
        y: wall ? num(i.y, 60, 260, 160) : num(i.y, 330, 990, 640),
        c: num(i.c, 0, PALETTE.length - 1, 0) | 0,
        flip: !!i.flip,
      }
    })
  const pos: WorldData['pos'] = {}
  if (r.pos && typeof r.pos === 'object')
    for (const [k, p] of Object.entries(r.pos).slice(0, 40)) pos[k.slice(0, 40)] = { u: num(p?.u, 0, 1, 0.5), v: num(p?.v, 0, 1, 0.5) }
  return { v: 2, wall: num(r.wall, 0, WALLS.length - 1, 0) | 0, floor: num(r.floor, 0, FLOORS.length - 1, 0) | 0, items, pos }
}

/** 처음 들어온 사람 자리 */
export function spotFor(i: number) {
  const S = [[0.5, 0.62], [0.32, 0.7], [0.68, 0.7], [0.2, 0.55], [0.8, 0.55], [0.5, 0.85], [0.3, 0.9], [0.7, 0.9]]
  const s = S[i % S.length]
  return { u: s[0], v: s[1] }
}
