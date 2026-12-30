import { useEffect, useState } from 'react'
import { supabase } from '../supabase'

export type RoomMsg = { id: number; owner_id: string; sender_id: string; body: string; created_at: string }

/** 같은 방 사람들끼리 나누는 대화 (최근 80개) */
export function useRoomChat(ownerId: string) {
  const [msgs, setMsgs] = useState<RoomMsg[]>([])
  useEffect(() => {
    let alive = true
    supabase
      .from('room_messages')
      .select('*')
      .eq('owner_id', ownerId)
      .order('created_at', { ascending: false })
      .limit(80)
      .then(({ data }) => alive && data && setMsgs((data as RoomMsg[]).reverse()))
    const ch = supabase
      .channel('room-chat-' + ownerId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'room_messages', filter: `owner_id=eq.${ownerId}` }, ({ new: m }) => {
        setMsgs((l) => (l.some((x) => x.id === (m as RoomMsg).id) ? l : [...l.slice(-79), m as RoomMsg]))
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'room_messages' }, ({ old }) => {
        setMsgs((l) => l.filter((x) => x.id !== (old as RoomMsg).id))
      })
      .subscribe()
    return () => {
      alive = false
      supabase.removeChannel(ch)
    }
  }, [ownerId])

  async function send(body: string) {
    const t = body.trim().slice(0, 500)
    if (!t) return false
    const { data, error } = await supabase.from('room_messages').insert({ owner_id: ownerId, body: t }).select().single()
    if (error) return false
    setMsgs((l) => (l.some((x) => x.id === data.id) ? l : [...l.slice(-79), data as RoomMsg]))
    return true
  }
  return { msgs, send }
}
