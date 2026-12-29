import { useState } from 'react'
import Avatar from './Avatar'
import { CHAR_IDS, charName, encodeChar, parseChar, randomChar } from '../iso/data'

type Props = {
  nickname: string
  look: string
  color: string
  onChange: (v: { nickname?: string; look?: string; color?: string }) => void
}

/** 닉네임 + 캐릭터 고르기 (머리 3 x 옷 3, 남녀 18명) */
export default function ProfileEditor({ nickname, look, onChange }: Props) {
  const cur = parseChar(look)
  const [g, setG] = useState<'F' | 'M'>(cur[0] as 'F' | 'M')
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

      <div className="relative grid place-items-center rounded-3xl bg-gradient-to-b from-[#FFF6F1] to-[#F1E8F6] pt-2">
        <Avatar look={encodeChar(cur)} size={150} />
        <span className="mb-2 text-xs text-ink-soft">{charName(cur)}</span>
        <button
          type="button"
          onClick={() => {
            const r = randomChar()
            setG(r[0] as 'F' | 'M')
            onChange({ look: encodeChar(r) })
          }}
          className="squish absolute right-3 top-3 rounded-full bg-white/90 px-3 py-1.5 text-xs shadow-sm"
        >
          🎲 랜덤
        </button>
      </div>

      <div className="flex gap-1.5">
        {(['F', 'M'] as const).map((x) => (
          <button key={x} type="button" onClick={() => setG(x)} className={`squish rounded-full px-4 py-1.5 text-sm ${g === x ? 'bg-accent text-white' : 'bg-white/80'}`}>
            {x === 'F' ? '여자' : '남자'}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {CHAR_IDS.filter((id) => id[0] === g).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => onChange({ look: encodeChar(id) })}
            className={`squish flex flex-col items-center rounded-2xl pb-1.5 pt-1 ${id === cur ? 'bg-white shadow-[0_0_0_3px_var(--color-accent)]' : 'bg-white/60'}`}
          >
            <Avatar look={encodeChar(id)} size={70} />
            <span className="px-1 text-center text-[10px] leading-tight text-ink-soft">{charName(id)}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
