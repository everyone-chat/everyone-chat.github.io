import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../supabase'

/** 음성 통화 권한: 마스터가 고른 멤버 목록 (마스터는 항상 가능) */
export function useCallAccess(enabled: boolean) {
  const [allowed, setAllowed] = useState<Set<string>>(new Set())
  useEffect(() => {
    if (!enabled) return
    let alive = true
    const load = () =>
      supabase
        .from('call_allowed')
        .select('member_id')
        .then(({ data }) => {
          if (alive) setAllowed(new Set(((data ?? []) as { member_id: string }[]).map((r) => r.member_id)))
        })
    load()
    const ch = supabase
      .channel('call-access-' + Math.random().toString(36).slice(2))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'call_allowed' }, () => load())
      .subscribe()
    return () => {
      alive = false
      supabase.removeChannel(ch)
    }
  }, [enabled])

  const toggle = useCallback(async (id: string, on: boolean) => {
    const { error } = on
      ? await supabase.from('call_allowed').insert({ member_id: id })
      : await supabase.from('call_allowed').delete().eq('member_id', id)
    if (!error)
      setAllowed((s) => {
        const n = new Set(s)
        if (on) n.add(id)
        else n.delete(id)
        return n
      })
    return !error
  }, [])

  return { allowed, toggle }
}
