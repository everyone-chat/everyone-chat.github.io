// =========================================================
// 아이소 방 (3D 모델을 렌더한 그림). 좌표는 3D 모델 기준: x(오른쪽 아래), y(위), z(왼쪽 아래)
// 방 크기 x -6.2~6.2, z -4.8~4.8, 캐릭터 키 약 3.4
// =========================================================
import ISO from './iso.json'

export const ROOM = ISO.room as { w: number; h: number; o: number[]; ex: number[]; ey: number[]; ez: number[]; ppu: number }
export type FurnMeta = { size: number; anchor: number[][] }
export const FURN = ISO.furn as unknown as Record<string, FurnMeta>
export const CHAR = ISO.chars as unknown as Record<string, { w: number; h: number; feet: number[]; hip: number[]; lie?: { w: number; h: number; c: number[] } }>
declare const __ASSET_V__: string
export const ASSET = import.meta.env.BASE_URL + 'iso/'
/** 배포 때마다 바뀌는 꼬리표 (예전 그림이 캐시에 남지 않게) */
export const AV = `?v=${__ASSET_V__}`

export const toScreen = (x: number, y: number, z: number) => ({
  x: ROOM.o[0] + x * ROOM.ex[0] + y * ROOM.ey[0] + z * ROOM.ez[0],
  y: ROOM.o[1] + x * ROOM.ex[1] + y * ROOM.ey[1] + z * ROOM.ez[1],
})
/** 화면 → 바닥(y=0) 좌표 */
export function fromScreen(sx: number, sy: number) {
  const a = ROOM.ex[0], b = ROOM.ez[0], c = ROOM.ex[1], d = ROOM.ez[1]
  const px = sx - ROOM.o[0], py = sy - ROOM.o[1]
  const det = a * d - b * c
  return { x: (px * d - b * py) / det, z: (a * py - c * px) / det }
}
export const BOUNDS = { x0: -5.7, x1: 5.9, z0: -4.2, z1: 4.5 }
export const clampFloor = (x: number, z: number) => ({ x: Math.min(BOUNDS.x1, Math.max(BOUNDS.x0, x)), z: Math.min(BOUNDS.z1, Math.max(BOUNDS.z0, z)) })

export const KINDS: { kind: string; name: string }[] = [
  { kind: 'Bed', name: '침대' },
  { kind: 'Sofa', name: '소파' },
  { kind: 'Nightstand', name: '협탁' },
  { kind: 'Lamp', name: '조명' },
  { kind: 'Wardrobe', name: '옷장' },
  { kind: 'CoffeeTable', name: '커피 테이블' },
  { kind: 'Rug', name: '러그' },
  { kind: 'Desk', name: '책상' },
  { kind: 'Chair', name: '의자' },
  { kind: 'Computer', name: '컴퓨터' },
  { kind: 'Bookshelf', name: '책장' },
  { kind: 'Plant', name: '화분' },
  { kind: 'Console', name: 'TV장' },
  { kind: 'TV', name: 'TV' },
  { kind: 'Pouf', name: '스툴' },
  { kind: 'Mug', name: '머그' },
  { kind: 'Books', name: '책' },
]
export const kindName = (k: string) => KINDS.find((x) => x.kind === k)?.name ?? k

/** 위에 올려놓을 수 있는 가구와 그 높이 */
export const TOP_OF: Record<string, number> = { Nightstand: 1.11, Desk: 1.51, Console: 0.92, CoffeeTable: 0.83, Bookshelf: 2.68, Wardrobe: 3.1 }
export const SMALL = new Set(['Lamp', 'Computer', 'TV', 'Mug', 'Books'])

/** 앉는 자리 (가구 기준, 회전 0일 때 / 정면 = +z) */
export const SEATS: Record<string, { x: number; z: number; y: number; lie?: boolean }[]> = {
  Sofa: [{ x: -0.75, z: 0.05, y: 0.62 }, { x: 0.75, z: 0.05, y: 0.62 }],
  Chair: [{ x: 0, z: 0, y: 0.72 }],
  Pouf: [{ x: 0, z: 0, y: 0.78 }],
  Bed: [{ x: -0.6, z: -0.25, y: 0.95, lie: true }, { x: 0.6, z: -0.25, y: 0.95, lie: true }],
}
/** 회전 r(0~3, 90도씩)만큼 돌린 위치 */
export function rot(x: number, z: number, r: number) {
  const a = (r * Math.PI) / 2
  // 위(+y)에서 봤을 때 시계 반대 방향 = 3D 모델의 y축 회전
  return { x: x * Math.cos(a) + z * Math.sin(a), z: -x * Math.sin(a) + z * Math.cos(a) }
}

export type IsoItem = { id: string; kind: string; x: number; y: number; z: number; r: number }
export type IsoRoom = { v: 3; items: IsoItem[]; pos: Record<string, { u: number; v: number }> }

const LAYOUT = ISO.layout as { name: string; pos: number[]; yaw: number }[]
export const DEFAULT_ISO: IsoRoom = {
  v: 3,
  items: LAYOUT.map((l, i) => ({ id: 'd' + i, kind: l.name, x: l.pos[0], y: l.pos[1], z: l.pos[2], r: ((Math.round(l.yaw / 90) % 4) + 4) % 4 })),
  pos: {},
}

const num = (n: unknown, lo: number, hi: number, d: number) => (typeof n === 'number' && isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d)
export function sanitizeIso(raw: unknown): IsoRoom {
  const r = raw as Partial<IsoRoom> | null
  if (!r || r.v !== 3) return structuredClone(DEFAULT_ISO)
  const items = (Array.isArray(r.items) ? r.items : [])
    .filter((i) => i && FURN[(i as IsoItem).kind])
    .slice(0, 60)
    .map((i) => ({ id: String(i.id).slice(0, 12), kind: i.kind, x: num(i.x, -7, 7, 0), y: num(i.y, 0, 4, 0), z: num(i.z, -6, 6, 0), r: (num(i.r, 0, 3, 0) | 0) % 4 }))
  const pos: IsoRoom['pos'] = {}
  if (r.pos && typeof r.pos === 'object')
    for (const [k, p] of Object.entries(r.pos).slice(0, 40)) pos[k.slice(0, 40)] = { u: num(p?.u, -7, 7, 0), v: num(p?.v, -6, 6, 0) }
  return { v: 3, items, pos }
}

/** 처음 들어온 사람 자리 (바닥 가운데 근처) */
export function spotFor(i: number) {
  const S = [[1.2, 0.6], [2.2, 1.6], [0.2, 2.6], [2.8, -0.6], [-0.8, 0.2], [1.6, 3.2], [3.4, 2.2], [-0.2, -1.2]]
  const s = S[i % S.length]
  return { u: s[0], v: s[1] }
}

// ---------- 캐릭터 ----------
export const CHAR_IDS = ['F11', 'F12', 'F13', 'F21', 'F22', 'F23', 'F31', 'F32', 'F33', 'M11', 'M12', 'M13', 'M21', 'M22', 'M23', 'M31', 'M32', 'M33']
const HAIR = { M: ['브라운 사이드 뱅', '블랙 가르마', '금발 비니'], F: ['플럼 단발', '라벤더 양갈래', '코랄 포니테일'] }
const OUTFIT = { M: ['바시티 재킷', '민트 후디', '스트라이프 니트'], F: ['멜빵 원피스', '핑크 후디', '민트 재킷'] }
export const charName = (id: string) => {
  const g = id[0] as 'M' | 'F'
  return `${HAIR[g][+id[1] - 1]} · ${OUTFIT[g][+id[2] - 1]}`
}
function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}
/** 프로필 emoji 칸 "c:F12" → 캐릭터 ID. 예전 코드는 코드로 정해지는 캐릭터 */
export function parseChar(code: string | undefined) {
  if (code?.startsWith('c:') && CHAR_IDS.includes(code.slice(2))) return code.slice(2)
  return CHAR_IDS[hash(code || 'x') % CHAR_IDS.length]
}
export const encodeChar = (id: string) => `c:${id}`
export const randomChar = () => CHAR_IDS[Math.floor(Math.random() * CHAR_IDS.length)]
