import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../supabase'

export type RoomInvite = { owner_id: string; member_id: string; status: 'pending' | 'accepted'; created_at: string }

/** 방 초대: 내가 보낸 것(내 방) + 내가 받은 것(친구 방) + 내가 들어간 방의 다른 멤버 */
export function useRoomInvites(myId: string | null) {
  const [invites, setInvites] = useState<RoomInvite[]>([])
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('room_invites').select('*')
    if (!error) setInvites((data ?? []) as RoomInvite[])
  }, [])

  useEffect(() => {
    if (!myId) return
    load()
    const ch = supabase
      .channel('room-invites-' + Math.random().toString(36).slice(2))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'room_invites' }, () => load())
      .subscribe()
    return () => {
      supabase.removeChannel(ch)
    }
  }, [myId, load])

  const invite = useCallback(
    async (memberId: string) => {
      const { error } = await supabase.from('room_invites').insert({ member_id: memberId })
      await load()
      return !error
    },
    [load],
  )
  const accept = useCallback(
    async (ownerId: string) => {
      const { error } = await supabase.from('room_invites').update({ status: 'accepted' }).eq('owner_id', ownerId).eq('member_id', myId!)
      await load()
      return !error
    },
    [load, myId],
  )
  /** 초대 취소·거절·내보내기·방 나가기 */
  const remove = useCallback(
    async (ownerId: string, memberId: string) => {
      const { error } = await supabase.from('room_invites').delete().eq('owner_id', ownerId).eq('member_id', memberId)
      await load()
      return !error
    },
    [load],
  )

  return { invites, invite, accept, remove }
}
