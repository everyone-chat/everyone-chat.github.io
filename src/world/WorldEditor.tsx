import Furn from './Furn'
import { FLOORS, KINDS, PALETTE, WALLS, kindInfo, newItem, type WorldData } from './catalog'

/** 가구마다 알맞게 보이는 썸네일 영역 */
const HEIGHT: Partial<Record<string, number>> = { sofa: 140, bed: 210, chair: 100, table: 90, desk: 160, shelf: 210, cabinet: 140, tv: 160, plant: 180, lamp: 190, rug: 160, rugCheck: 175, clock: 80, frame: 95, wallShelf: 60 }
function thumbBox(kind: string, w: number, wall: boolean) {
  const h = HEIGHT[kind] ?? 160
  const s = Math.max(w * 1.1, h * 1.25)
  const top = wall && kind === 'wallShelf' ? -h : -h - (s / 1.25 - h) / 2
  return `${-s / 2} ${top} ${s} ${s / 1.25}`
}

type Props = {
  data: WorldData
  update: (fn: (d: WorldData) => WorldData) => void
  selected: string | null
  setSelected: (id: string | null) => void
  onDone: () => void
}

/** 방 꾸미기: 가구 추가·색·뒤집기·삭제, 벽지·바닥. 가구는 방에서 끌어서 옮김 */
export default function WorldEditor({ data, update, selected, setSelected, onDone }: Props) {
  const sel = data.items.find((i) => i.id === selected)
  const patchSel = (p: Partial<(typeof data.items)[number]>) => update((d) => ({ ...d, items: d.items.map((i) => (i.id === selected ? { ...i, ...p } : i)) }))

  return (
    <section className="flex flex-col gap-4 rounded-[24px] border-2 border-white bg-white/80 p-4">
      <div className="flex items-center gap-2">
        <p className="flex-1 text-xs leading-relaxed text-ink-soft">가구를 끌어서 옮기고, 누르면 색을 바꾸거나 지울 수 있어요.</p>
        <button onClick={onDone} className="squish rounded-full bg-accent px-4 py-2 font-cute text-sm text-white shadow-[0_3px_0_var(--color-accent-deep)]">
          완료
        </button>
      </div>

      {sel ? (
        <div className="rounded-2xl bg-[var(--accent-soft)] p-3">
          <div className="mb-2 flex items-center gap-2">
            <span className="flex-1 text-sm">
              {kindInfo(sel.kind).icon} {kindInfo(sel.kind).name}
            </span>
            <button onClick={() => patchSel({ flip: !sel.flip })} className="squish rounded-full bg-white px-3 py-1.5 text-xs">
              ↔ 뒤집기
            </button>
            <button
              onClick={() => {
                update((d) => ({ ...d, items: d.items.filter((i) => i.id !== sel.id) }))
                setSelected(null)
              }}
              className="squish rounded-full bg-white px-3 py-1.5 text-xs text-[#E25A6A]"
            >
              🗑 치우기
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {PALETTE.map((c, i) => (
              <button
                key={c}
                onClick={() => patchSel({ c: i })}
                className={`squish h-8 w-8 rounded-full border-[3px] ${sel.c === i ? 'border-accent' : 'border-white'}`}
                style={{ background: c }}
                aria-label={`색 ${i + 1}`}
              />
            ))}
          </div>
        </div>
      ) : (
        <div>
          <span className="mb-2 block text-sm text-ink-soft">가구 놓기</span>
          <div className="grid grid-cols-4 gap-2">
            {KINDS.map((k) => (
              <button
                key={k.kind}
                onClick={() => {
                  if (data.items.length >= 60) return
                  const it = newItem(k.kind)
                  update((d) => ({ ...d, items: [...d.items, it] }))
                  setSelected(it.id)
                }}
                className="squish flex flex-col items-center gap-1 rounded-2xl bg-white/70 py-2"
              >
                <svg viewBox={thumbBox(k.kind, k.w, !!k.wall)} className="h-12 w-14">
                  <Furn kind={k.kind} color={PALETTE[(KINDS.indexOf(k) * 2) % PALETTE.length]} />
                </svg>
                <span className="text-[11px]">{k.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div>
        <span className="mb-2 block text-sm text-ink-soft">벽지</span>
        <div className="flex flex-wrap gap-2">
          {WALLS.map((c, i) => (
            <button
              key={c}
              onClick={() => update((d) => ({ ...d, wall: i }))}
              className={`squish h-8 w-8 rounded-full border-[3px] ${data.wall === i ? 'border-accent' : 'border-[#EEE8F2]'}`}
              style={{ background: c }}
              aria-label={`벽지 ${i + 1}`}
            />
          ))}
        </div>
      </div>
      <div>
        <span className="mb-2 block text-sm text-ink-soft">바닥</span>
        <div className="flex flex-wrap gap-1.5">
          {FLOORS.map((f, i) => (
            <button
              key={f}
              onClick={() => update((d) => ({ ...d, floor: i }))}
              className={`squish rounded-full px-3 py-1.5 text-xs ${data.floor === i ? 'bg-accent text-white' : 'bg-white/80'}`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
