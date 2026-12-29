import { useEffect, useState } from 'react'
import Icon from './Icon'
import { supabase } from '../supabase'

/** 마스터 전용 멤버 메모: 목록 불러오기 (마스터가 아니면 서버가 아무것도 주지 않음) */
export function useMemberNotes(enabled: boolean) {
  const [notes, setNotes] = useState<Record<string, string>>({})
  useEffect(() => {
    if (!enabled) return
    supabase
      .from('member_notes')
      .select('target_id, note')
      .then(({ data }) => {
        const m: Record<string, string> = {}
        for (const r of (data ?? []) as { target_id: string; note: string }[]) m[r.target_id] = r.note
        setNotes(m)
      })
  }, [enabled])
  async function save(id: string, note: string) {
    const v = note.trim()
    const { error } = v
      ? await supabase.from('member_notes').upsert({ target_id: id, note: v, updated_at: new Date().toISOString() })
      : await supabase.from('member_notes').delete().eq('target_id', id)
    if (!error) setNotes((n) => ({ ...n, [id]: v }))
    return !error
  }
  return { notes, save }
}

/** 멤버 줄 아래 메모: 평소엔 한 줄 미리보기, 📝 누르면 편집 */
export function MemberNote({ id, note, onSave }: { id: string; note: string; onSave: (id: string, v: string) => Promise<boolean> }) {
  const [open, setOpen] = useState(false)
  const [v, setV] = useState(note)
  const [msg, setMsg] = useState('')
  useEffect(() => setV(note), [note])
  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="mt-1 block w-full truncate text-left text-xs text-ink-soft">
        <Icon name="memo" size={16} /> {note ? note.split('\n')[0] : '메모 쓰기'}
      </button>
    )
  return (
    <div className="mt-2">
      <textarea
        value={v}
        onChange={(e) => {
          setV(e.target.value)
          setMsg('')
        }}
        maxLength={1000}
        rows={3}
        autoFocus
        placeholder="이 사람에 대한 메모 (마스터만 볼 수 있어요)"
        className="w-full resize-y rounded-xl border-2 border-white bg-white px-3 py-2 text-sm outline-none focus:border-accent"
      />
      <div className="mt-1 flex items-center justify-end gap-2">
        {msg && <span className="mr-auto text-xs text-ink-soft">{msg}</span>}
        <button onClick={() => { setV(note); setOpen(false) }} className="rounded-full bg-white px-3 py-1 text-xs text-ink-soft">
          닫기
        </button>
        <button
          onClick={async () => {
            const ok = await onSave(id, v)
            if (ok) setOpen(false)
            else setMsg('저장에 실패했어요.')
          }}
          className="rounded-full bg-accent px-3 py-1 text-xs text-white"
        >
          저장
        </button>
      </div>
    </div>
  )
}
