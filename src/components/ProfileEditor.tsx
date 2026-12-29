import Momo from '../momo/Momo'
import { HAIR_COLORS, SKIRT_COLORS, TOP_COLORS, encodeMomo, parseMomo, randomMomo, type MomoLook } from '../momo/look'

type Props = {
  nickname: string
  look: string
  color: string
  onChange: (v: { nickname?: string; look?: string; color?: string }) => void
}

/** 닉네임 + 캐릭터 색 꾸미기 */
export default function ProfileEditor({ nickname, look, onChange }: Props) {
  const l = parseMomo(look)
  const set = (patch: Partial<MomoLook>) => onChange({ look: encodeMomo({ ...l, ...patch }) })
  return (
    <div className="flex flex-col gap-4">
      <label>
        <span className="mb-1.5 block text-sm text-ink-soft">닉네임</span>
        <input
          value={nickname}
          onChange={(e) => onChange({ nickname: e.target.value.slice(0, 12) })}
          placeholder="친구들에게 보일 이름"
          className="w-full rounded-2xl border-2 border-white bg-white/80 px-4 py-3 text-base outline-none focus:border-accent"
        />
      </label>

      <div className="relative grid place-items-center rounded-3xl bg-gradient-to-b from-[#FFF6F1] to-[#F6E6F4] py-2">
        <Momo look={l} size={150} animate />
        <button
          type="button"
          onClick={() => onChange({ look: encodeMomo(randomMomo()) })}
          className="squish absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1.5 text-xs shadow-sm"
        >
          🎲 랜덤
        </button>
      </div>

      <Row label="머리 색" colors={HAIR_COLORS} value={l.hair} onPick={(i) => set({ hair: i })} />
      <Row label="후디 색" colors={TOP_COLORS} value={l.top} onPick={(i) => set({ top: i })} />
      <Row label="치마 색" colors={SKIRT_COLORS} value={l.skirt} onPick={(i) => set({ skirt: i })} />
    </div>
  )
}

function Row({ label, colors, value, onPick }: { label: string; colors: { name: string; c: string }[]; value: number; onPick: (i: number) => void }) {
  return (
    <div>
      <span className="mb-1.5 block text-sm text-ink-soft">
        {label} · <span className="text-ink">{colors[value].name}</span>
      </span>
      <div className="flex flex-wrap gap-2">
        {colors.map((c, i) => (
          <button
            key={c.c}
            type="button"
            onClick={() => onPick(i)}
            className={`squish h-9 w-9 rounded-full border-[3px] ${i === value ? 'border-accent' : 'border-[#EEE8F2]'}`}
            style={{ background: c.c }}
            aria-label={`${label} ${c.name}`}
          />
        ))}
      </div>
    </div>
  )
}
