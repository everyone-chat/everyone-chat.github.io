import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../supabase'
import { DEFAULT_WORLD as DEFAULT_ROOM, sanitizeWorld as sanitizeRoom, type WorldData as RoomData } from '../world/catalog'

export type SaveStatus = 'loading' | 'idle' | 'saving' | 'saved' | 'error'

const SAVE_DELAY = 900

/** 방 불러오기 + 바뀌면 자동 저장. 주인이 아니어도 초대를 수락했으면 함께 꾸밀 수 있음 */
export function useRoom(userId: string, isOwner = true) {
  const [data, setData] = useState<RoomData | null>(null)
  const [status, setStatus] = useState<SaveStatus>('loading')
  const pending = useRef(false)
  const latest = useRef<RoomData | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    let alive = true
    ;(async () => {
      const { data: row, error } = await supabase.from('rooms').select('data').eq('user_id', userId).maybeSingle()
      if (!alive) return
      if (error) {
        console.error(error)
        setStatus('error')
      } else setStatus('idle')
      const room = row?.data ? sanitizeRoom(row.data) : structuredClone(DEFAULT_ROOM)
      latest.current = room
      setData(room)
    })()
    // 다른 사람이 같은 방을 꾸미면 바로 반영 (내가 고치는 중이 아닐 때)
    const ch = supabase
      .channel('room-data-' + userId + '-' + Math.random().toString(36).slice(2))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rooms', filter: `user_id=eq.${userId}` }, (pl) => {
        if (pending.current) return
        const raw = (pl.new as { data?: unknown } | null)?.data
        if (!raw) return
        const room = sanitizeRoom(raw)
        latest.current = room
        setData(room)
      })
      .subscribe()
    return () => {
      alive = false
      supabase.removeChannel(ch)
    }
  }, [userId])

  const save = useCallback(async () => {
    if (!latest.current) return
    pending.current = false
    setStatus('saving')
    const row = { data: latest.current, updated_at: new Date().toISOString() }
    const { error } = isOwner
      ? await supabase.from('rooms').upsert({ user_id: userId, ...row }, { onConflict: 'user_id' })
      : await supabase.from('rooms').update(row).eq('user_id', userId)
    if (error) {
      console.error(error)
      setStatus('error')
    } else if (!pending.current) setStatus('saved')
  }, [userId, isOwner])

  const update = useCallback(
    (fn: (d: RoomData) => RoomData) => {
      setData((d) => {
        if (!d) return d
        const next = fn(d)
        latest.current = next
        return next
      })
      pending.current = true
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(save, SAVE_DELAY)
    },
    [save],
  )

  // 화면을 떠날 때 저장 안 된 변경이 있으면 바로 저장
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
      if (pending.current) save()
    },
    [save],
  )

  return { data, status, update, save }
}
