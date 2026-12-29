// =========================================================
// 캐릭터 "모모" (3D 모델을 렌더한 그림). 머리·후디·치마 색만 고름
// 프로필 emoji 칸에 "g:머리색.후디색.치마색" 으로 저장. 예전 코드는 코드로 정해지는 색으로 변환
// =========================================================

export const HAIR_COLORS = [
  { name: '핑크', c: '#FFC2BC' },
  { name: '갈색', c: '#A87A64' },
  { name: '흑발', c: '#5A4E55' },
  { name: '금발', c: '#FFE2A0' },
  { name: '라벤더', c: '#D7C6FF' },
  { name: '민트', c: '#BDEBD8' },
  { name: '하늘', c: '#BCDBFF' },
  { name: '주황', c: '#FFC39A' },
]
export const TOP_COLORS = [
  { name: '크림', c: '#FFF6E6' },
  { name: '핑크', c: '#FFD6E0' },
  { name: '하늘', c: '#D3E8FF' },
  { name: '민트', c: '#D5F3E4' },
  { name: '노랑', c: '#FFF1BC' },
  { name: '회색', c: '#DEDBE3' },
  { name: '남색', c: '#8E9CC4' },
]
export const SKIRT_COLORS = [
  { name: '라벤더', c: '#C9B9F5' },
  { name: '핑크', c: '#FFC4D6' },
  { name: '하늘', c: '#BBD9FF' },
  { name: '민트', c: '#C0ECD3' },
  { name: '데님', c: '#9FB5DE' },
  { name: '차콜', c: '#77737F' },
]

export type MomoLook = { hair: number; top: number; skirt: number }
export const DEFAULT_MOMO: MomoLook = { hair: 0, top: 0, skirt: 0 }

const clamp = (n: number, max: number) => (Number.isInteger(n) && n >= 0 && n < max ? n : 0)
function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

export function parseMomo(code: string | undefined): MomoLook {
  if (code?.startsWith('g:')) {
    const [h, t, s] = code.slice(2).split('.').map(Number)
    return { hair: clamp(h, HAIR_COLORS.length), top: clamp(t, TOP_COLORS.length), skirt: clamp(s, SKIRT_COLORS.length) }
  }
  const x = hash(code || 'x')
  return { hair: x % HAIR_COLORS.length, top: (x >>> 5) % TOP_COLORS.length, skirt: (x >>> 10) % SKIRT_COLORS.length }
}
export const encodeMomo = (l: MomoLook) => `g:${l.hair}.${l.top}.${l.skirt}`
export function randomMomo(): MomoLook {
  const r = (n: number) => Math.floor(Math.random() * n)
  return { hair: r(HAIR_COLORS.length), top: r(TOP_COLORS.length), skirt: r(SKIRT_COLORS.length) }
}
