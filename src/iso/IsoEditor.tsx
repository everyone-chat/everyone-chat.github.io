import { AV, ASSET, FURN, KINDS, SMALL, TOP_OF, kindName, rot, type IsoItem, type IsoRoom } from './data'

type Props = {
  data: IsoRoom
  update: (fn: (d: IsoRoom) => IsoRoom) => void
  selected: string | null
  setSelected: (id: string | null) => void
  onDone: () => void
}

const uid = () => Math.random().toString(36).slice(2, 9)

/** 받침 가구 위에 올라가 있는 작은 물건들 (조명·컴퓨터·TV·머그·책) */
export function childrenOf(items: IsoItem[], parent: IsoItem) {
  const top = TOP_OF[parent.kind]
  if (top == null) return []
  return items.filter((c) => c.id !== parent.id && SMALL.has(c.kind) && Math.abs(c.y - top) < 0.15 && Math.hypot(c.x - parent.x, c.z - parent.z) < 1.3)
}

/** 가구 옮기기: 위에 있는 물건도 같이, 작은 물건은 받침 위에 놓으면 그 위로 */
export function moveItem(d: IsoRoom, id: string, x: number, z: number): IsoRoom {
  const it = d.items.find((i) => i.id === id)
  if (!it) return d
  x = Math.min(6, Math.max(-6, x))
  z = Math.min(4.7, Math.max(-4.7, z))
  const kids = new Set(childrenOf(d.items, it).map((c) => c.id))
  const dx = x - it.x
  const dz = z - it.z
  let y = it.y
  if (SMALL.has(it.kind)) {
    const base = d.items.find((b) => TOP_OF[b.kind] != null && Math.hypot(b.x - x, b.z - z) < 1.0)
    y = base ? TOP_OF[base.kind] : 0
  }
  return { ...d, items: d.items.map((i) => (i.id === id ? { ...i, x, z, y } : kids.has(i.id) ? { ...i, x: i.x + dx, z: i.z + dz } : i)) }
}

export default function IsoEditor({ data, update, selected, setSelected, onDone }: Props) {
  const sel = data.items.find((i) => i.id === selected)

  function turn() {
    if (!sel) return
    update((d) => {
      const kids = new Set(childrenOf(d.items, sel).map((c) => c.id))
      return {
        ...d,
        items: d.items.map((i) => {
          if (i.id === sel.id) return { ...i, r: (i.r + 1) % 4 }
          if (!kids.has(i.id)) return i
          const o = rot(i.x - sel.x, i.z - sel.z, 1)
          return { ...i, x: sel.x + o.x, z: sel.z + o.z, r: (i.r + 1) % 4 }
        }),
      }
    })
  }

  return (
    <section className="flex flex-col gap-4 rounded-[24px] border-2 border-white bg-white/80 p-4">
      <div className="flex items-center gap-2">
        <p className="flex-1 text-xs leading-relaxed text-ink-soft">가구를 끌어서 옮기고, 누르면 돌리거나 치울 수 있어요. 조명·컴퓨터·TV·머그·책은 책상이나 협탁 위에 놓으면 그 위로 올라가요.</p>
        <button onClick={onDone} className="squish shrink-0 rounded-full bg-accent px-4 py-2 font-cute text-sm text-white shadow-[0_3px_0_var(--color-accent-deep)]">
          완료
        </button>
      </div>

      {sel && (
        <div className="flex items-center gap-2 rounded-2xl bg-[var(--accent-soft)] p-3">
          <img src={`${ASSET}f_${sel.kind}_${sel.r}.webp${AV}`} alt="" className="h-12 w-12 object-contain" />
          <span className="flex-1 text-sm">{kindName(sel.kind)}</span>
          <button onClick={turn} className="squish rounded-full bg-white px-3 py-1.5 text-xs">
            ↻ 돌리기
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
      )}

      <div>
        <span className="mb-2 block text-sm text-ink-soft">가구 놓기</span>
        <div className="grid grid-cols-4 gap-2">
          {KINDS.filter((k) => FURN[k.kind]).map((k) => (
            <button
              key={k.kind}
              onClick={() => {
                if (data.items.length >= 60) return
                const it: IsoItem = { id: uid(), kind: k.kind, x: 1, y: 0, z: 1, r: 0 }
                update((d) => moveItem({ ...d, items: [...d.items, it] }, it.id, 1, 1))
                setSelected(it.id)
              }}
              className="squish flex flex-col items-center gap-1 rounded-2xl bg-white/70 py-2"
            >
              <img src={`${ASSET}f_${k.kind}_0.webp${AV}`} alt="" className="h-12 w-14 object-contain" />
              <span className="text-[11px]">{k.name}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
