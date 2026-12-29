import { useEffect, useRef, useState } from 'react'
import { supabase } from '../supabase'

type Pos = { u: number; v: number }
export type Walker = Pos & { walking: boolean; face: number; dir?: 'F' | 'B' | 'S'; vx?: number; vz?: number }

const SPEED = 0.42 // 1초에 바닥 폭의 42%

/**
 * 같은 방에 지금 들어와 있는 사람들과 실시간으로 함께 움직이기.
 * - 누가 들어와 있는지(presence)
 * - 바닥을 누르면 그쪽으로 걸어가고, 다른 사람 화면에서도 똑같이 걸어감(broadcast)
 */
export function useRoomLive(ownerId: string, myId: string, start: Pos, speed = SPEED) {
  const [here, setHere] = useState<Set<string>>(new Set([myId]))
  const [walkers, setWalkers] = useState<Record<string, Walker>>({ [myId]: { ...start, walking: false, face: 1 } })
  const targets = useRef<Record<string, Pos>>({ [myId]: start })
  const pos = useRef<Record<string, Walker>>({ [myId]: { ...start, walking: false, face: 1 } })
  const chRef = useRef<ReturnType<typeof supabase.channel> | null>(null)

  // 걷기 애니메이션
  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000)
      last = t
      let changed = false
      for (const [id, tg] of Object.entries(targets.current)) {
        const p = pos.current[id] ?? { ...tg, walking: false, face: 1 }
        const dx = tg.u - p.u
        const dv = tg.v - p.v
        const d = Math.hypot(dx, dv * 1.2)
        if (d < 0.004) {
          if (p.walking || p.u !== tg.u || p.v !== tg.v) {
            pos.current[id] = { u: tg.u, v: tg.v, walking: false, face: p.face, vx: p.vx, vz: p.vz }
            changed = true
          }
          continue
        }
        const step = Math.min(1, (speed * dt) / d)
        // 방향: 화면 비율(바닥 660 x 600) 기준으로 옆/앞/뒤
        const sx = Math.abs(dx) * 660, sy = Math.abs(dv) * 600
        const dir = sx > sy * 1.1 ? 'S' : dv > 0 ? 'F' : 'B'
        pos.current[id] = { u: p.u + dx * step, v: p.v + dv * step, walking: true, face: Math.abs(dx) > 0.002 ? Math.sign(dx) : p.face, dir, vx: dx, vz: dv }
        changed = true
      }
      if (changed) setWalkers({ ...pos.current })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  // 실시간 채널
  useEffect(() => {
    const ch = supabase.channel('room-live-' + ownerId, { config: { presence: { key: myId }, broadcast: { self: false } } })
    chRef.current = ch
    ch.on('presence', { event: 'sync' }, () => {
      const st = ch.presenceState<{ u: number; v: number }>()
      const ids = new Set(Object.keys(st))
      ids.add(myId)
      setHere(ids)
      for (const [id, metas] of Object.entries(st)) {
        if (id === myId || targets.current[id]) continue
        const m = metas[metas.length - 1]
        if (m && typeof m.u === 'number') {
          targets.current[id] = { u: m.u, v: m.v }
          pos.current[id] = { u: m.u, v: m.v, walking: false, face: 1 }
        }
      }
    })
      .on('broadcast', { event: 'move' }, ({ payload }) => {
        const p = payload as { id: string; u: number; v: number }
        if (!p?.id || p.id === myId) return
        if (!pos.current[p.id]) pos.current[p.id] = { u: p.u, v: p.v, walking: false, face: 1 }
        targets.current[p.id] = { u: p.u, v: p.v }
      })
      .subscribe((s) => {
        if (s === 'SUBSCRIBED') ch.track({ ...targets.current[myId] })
      })
    return () => {
      chRef.current = null
      supabase.removeChannel(ch)
    }
  }, [ownerId, myId])

  /** 내 캐릭터를 (u, v)로 걸어가게 */
  const walkTo = (u: number, v: number) => {
    targets.current[myId] = { u, v }
    const ch = chRef.current
    if (ch) {
      ch.send({ type: 'broadcast', event: 'move', payload: { id: myId, u, v } })
      ch.track({ u, v })
    }
  }

  return { here, walkers, walkTo }
}
